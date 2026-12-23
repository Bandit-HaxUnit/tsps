import { createElement, type ReactNode } from "react";
import * as Motion from "../../../../server/plugins/minigames/actionarena/Motion.ActionArena.js";
import { subscribePluginMessages } from "../../../network/serverConnection/domain/pluginMessages";
import { send } from "../../../network/serverConnection/connection/send";
import { getClientCycle } from "../../../network/serverConnection/timing";
import { canCrossTiles } from "../../movement/ContinuousMovement";
import type { OsrsClient } from "../../OsrsClient";
import type { CameraFollowContext, CameraRotation, ClientPlugin, NpcOutline } from "../ClientPluginManager";
import { ActionCamera, LOOK_HEIGHT } from "./ActionCamera";
import { ActionFoes, frameAt, partAt, type Foe, type Graphic } from "./ActionFoes";
import { ActionHud } from "./ActionHud";

const CHANNEL = "action-arena";
/** HUMAN_MYQ6_WYRD_ROLL, the roll of The Blood Moon Rises. */
const ROLL_ANIMATION = 14238;
/** HUMAN_SWORD_SLASH, HUMAN_DHSWORD_SLASH, SP_ATTACK_DRAGON_SCIMITAR and HUMAN_DHSWORD_SPIN; `peak` is the blow itself. */
const SWING_ANIMATIONS = [{ seq: 390, peak: 0.66 }, { seq: 407, peak: 0.58 }, { seq: 1872, peak: 0.52 }, { seq: 409, peak: 0.45 }];
const BOW_ANIMATION = 426, CROSSBOW_ANIMATION = 7552, CAST_ANIMATION = 9144, EAT_ANIMATION = 829, DEATH_ANIMATION = 836, FLINCH_ANIMATION = 424;
const SOUND = { swing: 2500, heavy: 2503, spin: 2540, eat: 2393, hurt: 518, dodge: 2266, arrow: 2702, blink: 200, wield: 2238 };
/** Where the arrow leaves the string and the spell leaves the staff, as a part of their animations. */
const LOOSE = 0.66, CAST = 0.5, SPIN_PEAK = 0.45;
/** A puff of smoke, where a blink starts and where it ends. */
const PUFF: Graphic = { id: 86, height: 60 };
/** Shots help the aim a little sideways (units) and are aimed this much ahead of someone walking. */
const SNAP = 45, LEAD = 0.7;
const WEAPON_KEYS: Record<string, number> = { KeyQ: Motion.FLAG.SWORD, KeyE: Motion.FLAG.BOW, KeyR: Motion.FLAG.STAFF };
const SPELL_KEYS: Record<string, number> = { Digit3: Motion.FLAG.ICE, Digit4: Motion.FLAG.FIRE, Digit5: Motion.FLAG.BLINK };
/** Locking on: how far away, and how far from the middle of the view. */
const LOCK = { range: 16, angle: 380, flick: 90, pause: 300 };
/** A swing bends this much (2048 a turn) towards an enemy who is nearly in front. */
const HELP = { angle: 130, range: 3.2 };
/** After a fight ends, keys still being mashed must not start the next one. */
const END_PAUSE_MS = 700;
const SILENCE_MS = 1000;
/** No step for this long is standing still. */
const STILL_MS = 200;
const MOVES: Record<string, [number, number]> = { KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] };
/** Keys that keep their usual job while playing. */
const PASSED = /^(F\d+|Escape|Arrow\w+|Alt\w*|Control\w*|Meta\w*|Shift\w*)$/;

type State = ReturnType<typeof Motion.start>;
type Step = [number, number, number, number, number, number];
type Look = { seqs: number[]; graphic?: number; cast?: Graphic; impact?: Graphic; sound?: number; impactSound?: number };
/** What the server says about each weapon (Weapons.ActionArena). */
export type Kit = Partial<Look> & { item: number; name: string; shield: number; lent: boolean; speed: number; range?: number; nock?: number; spell?: string; chosen?: boolean };
type Tuning = typeof Motion.TUNING & { kits?: Kit[]; spells?: { ice: Look; blood: Look; fire: Look } };
type Body = { x: number; y: number; r: number };
export type FightResult = { won: boolean; ms: number; dealt: number; taken: number };
export type ActionMode = "off" | "cursor" | "look" | "chat";

/**
 * The action arena on the client: turns held keys into 20 ms steps, shows them at once and lets the server's answers
 * put it right. Does nothing until the server says the player is in the arena.
 */
export class ActionArena implements ClientPlugin {
    private state?: State;
    private tuning: Tuning = Motion.TUNING;
    private readonly camera = new ActionCamera();
    private readonly held = new Set<string>();
    private rollPressed = false;
    private swingPressed = false;
    private swingHeld = false;
    private specialPressed = false;
    private eatPressed = false;
    /** Weapon and spell keys pressed since the last step. */
    private pressed = 0;
    private shownKit = "";
    readonly foes: ActionFoes;
    /** The fight going on or just over, as Foes.ActionArena names it. */
    fight = "";
    result?: FightResult;
    private endedAt = 0;
    private round = 0;
    private hp = 1;
    private maxHp = 1;
    private hurtAt = -Infinity;
    private downAt = 0;
    private locked = 0;
    private flick = 0;
    private switchedAt = 0;
    /** When the server last confirmed a step. */
    private answeredAt = 0;
    private steppedAt = 0;
    private frameAt = 0;
    private poseKey = "";
    private last?: State;
    /** The ground's height, as the last frame's camera knew it. */
    groundHeightAt?: (x: number, z: number) => number | undefined;
    private typing = false;
    private seq = 0;
    private pending: { seq: number; step: Step; bodies: Body[] }[] = [];
    private outbox: Step[] = [];
    private credit = 0;
    private clock = 0;
    private correction = { x: 0, y: 0 };
    private before = { x: 0, y: 0 };
    /** The largest correction the server has asked for, in tiles: 0 while both sides agree. */
    worstCorrection = 0;
    private readonly listeners = new Set<() => void>();

    constructor(private readonly client: OsrsClient) {
        this.foes = new ActionFoes(client);
        subscribePluginMessages(({ channel, data }) => { if (channel === CHANNEL) this.receive(data); });
        client.inputManager.addInputFilter((type, event) => this.state !== undefined && this.filter(type, event));
        document.addEventListener("pointerlockchange", () => this.changed());
        window.addEventListener("blur", () => this.release());
    }

    // ---------------------------------------------------------------- the server
    private receive(data: Record<string, any>): void {
        if (data.t === "tuning") { this.tuning = data.tuning; this.changed(); return; }
        if (data.t === "leave") { this.end(); return; }
        if (data.t === "enter" || data.t === "begin") {
            if (data.t === "enter") { this.tuning = data.tuning; this.typing = false; this.fight = ""; this.foes.clear(); }
            else { this.fight = data.name; this.foes.begin(data.foes); }
            this.result = undefined; this.locked = 0; this.hp = data.hp; this.maxHp = data.maxHp; this.hurtAt = -Infinity;
            this.state = Motion.unpack(data.s);
            this.round = data.r; this.seq = data.q; this.pending = []; this.outbox = [];
            this.credit = Motion.STEP_MS; this.clock = performance.now(); this.worstCorrection = 0;
            this.correction = { x: 0, y: 0 }; this.before = { x: this.state!.x, y: this.state!.y };
            this.last = undefined; this.pose("");
            // Keys held through a retry go on counting; a held button doesn't swing by itself.
            this.rollPressed = this.swingPressed = this.swingHeld = this.specialPressed = this.eatPressed = false; this.pressed = 0;
            if (data.t === "enter") this.release();
            this.camera.begin(0);
            this.client.inputManager.element?.focus();
            this.changed();
            return;
        }
        if (!this.state) return;
        if (this.foes.receive(data)) {
            if (data.t === "hit") this.impact(data.by, this.foes.foe(data.id));
            if (data.t === "hit" && data.heavy) this.camera.shake(0.07);
            if (data.t === "hit" && data.dead && this.locked === data.id) this.locked = this.best(1024)?.id ?? 0;
            return;
        }
        if (data.t === "hurt") {
            this.hp = data.hp; this.hurtAt = performance.now();
            this.foes.hurtPlayer(data.n, data.hp / this.maxHp, data.glance); this.foes.sound(SOUND.hurt);
            this.camera.shake(data.heavy ? 0.2 : 0.09);
            return;
        }
        if (data.t === "ate") { this.hp = data.hp; return; }
        if (data.t === "dodge") { this.foes.sound(SOUND.dodge); return; }
        if (data.t === "end") {
            this.result = data as FightResult; this.endedAt = performance.now(); this.locked = 0; this.changed();
            return;
        }
        if (data.r !== this.round) return;
        if (data.t !== "s") return;
        const waiting = this.pending.length;
        this.pending = this.pending.filter(({ seq }) => seq > data.q);
        if (this.pending.length < waiting) this.answeredAt = performance.now();
        let state: State = Motion.unpack(data.s);
        for (const { step, bodies } of this.pending) state = Motion.step(state, step, this.tuning, this.canCross, bodies);
        const dx = this.state.x - state.x, dy = this.state.y - state.y, off = Math.hypot(dx, dy) / 128;
        this.worstCorrection = Math.max(this.worstCorrection, off);
        // Small differences slide away; a real move (a teleport) is shown as one.
        this.correction = off > 1.5 ? { x: 0, y: 0 } : { x: this.correction.x + dx, y: this.correction.y + dy };
        this.before = { x: this.before.x - dx, y: this.before.y - dy };
        this.state = state;
    }

    private readonly canCross = (ax: number, ay: number, bx: number, by: number): boolean =>
        canCrossTiles((plane, x, y) => this.client.renderer.getCollisionFlagAt(plane, x, y), 0, ax, ay, bx, by);

    private end(): void {
        if (!this.state) return;
        this.state = undefined; this.shownKit = "";
        this.foes.clear(); this.fight = ""; this.result = undefined; this.locked = 0;
        this.pose("");
        this.release();
        const index = this.playerIndex();
        if (index !== undefined) this.client.playerEcs.clearContinuousPosition(index);
        this.client.camera.setViewPitchOverride(undefined);
        if (this.client.inputManager.isPointerLock()) document.exitPointerLock();
        this.changed();
    }

    // ---------------------------------------------------------------- time
    /**
     * Takes the 20 ms steps that real time has room for. Both the client tick and every frame call it: ticks alone come
     * in bunches when the browser is busy, which would show as stutter.
     */
    private advance(): void {
        const now = performance.now();
        this.credit = Math.min(Motion.MAX_AHEAD_MS, this.credit + now - this.clock); this.clock = now;
        // No answer for a while: what is on its way counts as lost, or the player would stand frozen for good.
        const full = this.pending.length >= Motion.MAX_AHEAD_MS / Motion.STEP_MS;
        if (full && now - this.answeredAt > SILENCE_MS) { this.pending = []; this.answeredAt = now; }
        while (this.credit >= Motion.STEP_MS && this.pending.length < Motion.MAX_AHEAD_MS / Motion.STEP_MS) {
            this.credit -= Motion.STEP_MS; this.steppedAt = now;
            this.correction.x *= 0.8; this.correction.y *= 0.8;
            const step = this.input(), rest = this.resting(step);
            this.before = { x: this.state!.x, y: this.state!.y };
            if (!rest) {
                const bodies = this.foes.bodies(step[4]);
                this.state = Motion.step(this.state!, step, this.tuning, this.canCross, bodies);
                this.pending.push({ seq: ++this.seq, step, bodies });
                this.started(step[4]);
                this.outbox.push(step);
            }
            if (this.outbox.length >= 2 || (this.outbox.length && rest)) {
                send({ type: "plugin_message", payload: { channel: CHANNEL, data: { t: "in", r: this.round, q: this.seq - this.outbox.length + 1, c: this.outbox } } });
                this.outbox = [];
            }
        }
    }
    tick(): void {
        if (!this.state) return;
        if (!this.client.isLoggedIn()) { this.end(); return; }
        this.advance();
        this.show();
    }
    /** Where the player is right now, between the last two steps. */
    private drawn(): { x: number; y: number } {
        const s = this.state!, part = Math.min(1, this.credit / Motion.STEP_MS);
        return { x: this.before.x + (s.x - this.before.x) * part + this.correction.x, y: this.before.y + (s.y - this.before.y) * part + this.correction.y };
    }

    private input(): Step {
        let right = 0, forward = 0;
        for (const key of this.held) { const move = MOVES[key]; if (move) { right += move[0]; forward += move[1]; } }
        const length = Math.hypot(right, forward);
        const [x, y] = length ? this.camera.toWorld(right / length, forward / length) : [0, 0];
        const { SPRINT, ROLL, ATTACK, SPECIAL, EAT } = Motion.FLAG;
        const flags = (this.held.has("Shift") ? SPRINT : 0) | (this.rollPressed ? ROLL : 0) | (this.swingPressed || this.swingHeld ? ATTACK : 0) |
            (this.specialPressed ? SPECIAL : 0) | (this.eatPressed ? EAT : 0) | this.pressed;
        this.rollPressed = this.swingPressed = this.specialPressed = this.eatPressed = false; this.pressed = 0;
        const { face, far } = this.aim();
        return [Math.round(x * 127), Math.round(y * 127), flags, Math.round(face) & 2047, this.foes.now(), Math.max(0, Math.min(2047, Math.round(far)))];
    }
    /**
     * Where an attack goes, and how far away what is looked at is: at the enemy locked on, else where the camera looks,
     * helped a little when that nearly fits someone.
     */
    private aim(): { face: number; far: number } {
        const s = this.state!, target = this.target(), melee = s.style === Motion.STYLE.SWORD;
        if (target) return this.towards(target);
        const [x, y] = this.camera.toWorld(0, 1), look = Motion.facing(x, y), slope = Math.tan(this.camera.pitch * Math.PI / 1024);
        // Where the view meets the ground; a spell is never aimed further than it goes.
        const ground = Math.min(Motion.CAST_RANGE, slope > 0.02 ? LOOK_HEIGHT / slope : Infinity) * 128;
        // With a sword in reach the nearest in angle counts, otherwise the first one the crosshair is on.
        let beside: Foe | undefined, least = HELP.angle, on: Foe | undefined, near = Infinity;
        for (const f of this.foes.foes) {
            const dx = f.x - s.x, dy = f.y - s.y, d = Math.hypot(dx, dy), off = Math.abs(Motion.turnTo(look, Motion.facing(dx, dy)));
            if (f.dead) continue;
            if (melee && off < least && d <= (HELP.range + f.def.radius) * 128) { least = off; beside = f; }
            if (d < near && off < 512 && Math.sin(off * Math.PI / 1024) * d < f.def.radius * 128 + SNAP) { near = d; on = f; }
        }
        const best = beside ?? on;
        if (!best) return { face: look, far: ground };
        const at = this.towards(best);
        // Looking well short of someone means the ground there, not them.
        return { face: at.face, far: at.far < ground + 256 ? at.far : ground };
    }
    /** At someone: straight for a sword, a little ahead of their feet for what has to fly. */
    private towards(f: Foe): { face: number; far: number } {
        const s = this.state!, dx = f.x - s.x, dy = f.y - s.y, far = Math.hypot(dx, dy);
        if (s.style === Motion.STYLE.SWORD) return { face: Motion.facing(dx, dy), far };
        const speed = Motion.SWINGS[s.style === Motion.STYLE.BOW ? Motion.SHOT : Motion.BOLT].shot! * 0.128, { x, y } = this.foes.drift(f), ms = far / speed * LEAD;
        return { face: Motion.facing(dx + x * ms, dy + y * ms), far };
    }
    target(): Foe | undefined { return this.locked ? this.foes.foe(this.locked) : undefined; }
    /** The enemy nearest the middle of the view, no more than `within` off it; `side` only looks to one side of the current one. */
    private best(within: number, side = 0): Foe | undefined {
        const s = this.state!, [x, y] = this.camera.toWorld(0, 1), look = Motion.facing(x, y);
        let found: Foe | undefined, least = Infinity;
        for (const f of this.foes.foes) {
            const dx = f.x - s.x, dy = f.y - s.y, far = Math.hypot(dx, dy) / 128, turn = Motion.turnTo(look, Motion.facing(dx, dy));
            if (f.dead || far > LOCK.range || Math.abs(turn) > within || (side && (f.id === this.locked || Math.sign(turn) !== side))) continue;
            const cost = Math.abs(turn) + far * 12;
            if (cost < least) { least = cost; found = f; }
        }
        return found;
    }
    private toggleLock(): void { this.locked = this.locked ? 0 : this.best(LOCK.angle)?.id ?? 0; this.flick = 0; }
    /** Begins a fight; the same one again without a name. */
    choose(name = this.fight): void {
        if (name) send({ type: "plugin_message", payload: { channel: CHANNEL, data: { t: "fight", name } } });
    }
    leave(): void { send({ type: "plugin_message", payload: { channel: CHANNEL, data: { t: "out" } } }); }
    private again(): boolean {
        if (!this.result) return false;
        if (performance.now() - this.endedAt > END_PAUSE_MS) { this.endedAt = Infinity; this.choose(); }
        return true;
    }
    private get kit(): Kit | undefined { return this.tuning.kits?.[this.state?.style ?? 0]; }
    /** The look of a spell being cast: the staff's own, or one of the action bar's. */
    private lookOf(move: number): Partial<Look> | undefined {
        const { spells } = this.tuning;
        return move === Motion.BLOOD ? spells?.blood : move === Motion.ICE ? spells?.ice : move === Motion.FIRE ? spells?.fire : this.kit;
    }
    /** What the player's own moves sound and look like, the moment they start or let something go. */
    private started(at: number): void {
        const s = this.state!, last = this.last, { foes } = this, { move } = s;
        this.last = s;
        if (!last) return;
        const magic = Motion.SWINGS[move].kind === "magic", self = this.client.controlledPlayerServerId;
        const glow = (graphic?: Graphic) => { if (graphic) this.client.renderer.registerSpotAnimation({ serverId: self, ecsIndex: this.playerIndex() ?? -1, spotId: graphic.id, height: graphic.height, startCycle: getClientCycle(), slot: 0 }); };
        if (s.swings > last.swings) {
            if (magic) { foes.sound(this.lookOf(move)?.sound); glow(this.lookOf(move)?.cast); }
            else if (move < Motion.SHOT) foes.sound(move === Motion.SPIN ? SOUND.spin : this.kit?.sound ?? (move === 2 ? SOUND.heavy : SOUND.swing));
        }
        if ((s.draw >= 0 && last.draw < 0) || (s.swings > last.swings && move === Motion.PIERCE)) glow(this.kit?.nock ? { id: this.kit.nock, height: 96 } : undefined);
        if (s.hits > last.hits && Motion.SWINGS[move].shot) {
            if (!magic) foes.sound(this.kit?.sound ?? SOUND.arrow);
            const graphic = this.lookOf(move)?.graphic;
            if (graphic && graphic > 0) foes.shoot(s.hits, graphic, at, Motion.shotOf(s, this.tuning, this.canCross));
        } else if (s.hits > last.hits && move === Motion.ICE) { const { x, y } = Motion.spotOf(s); foes.chill(x, y, Motion.SWINGS[move].area! * 128); foes.sound(this.lookOf(move)?.impactSound); }
        if (s.eaten > last.eaten) foes.sound(SOUND.eat);
        if (s.blinks > last.blinks) { foes.effect(PUFF, last); foes.effect(PUFF, s); foes.sound(SOUND.blink); }
        if (s.style !== last.style) foes.sound(SOUND.wield);
    }
    /** What a hit looks like on the one it hits. */
    private impact(by: string, on?: Foe): void {
        const look = by === "bolt" ? this.tuning.kits?.[Motion.STYLE.STAFF] : by === "blood" ? this.tuning.spells?.blood : by === "ice" ? this.tuning.spells?.ice : undefined;
        if (!look || !on) return;
        this.foes.effect(look.impact, on, by === "ice");
        if (by !== "ice") this.foes.sound(look.impactSound);
    }
    /** The weapon in hand at once: the server's own word on it comes with the next game tick. */
    private arm(index: number): void {
        const { kit } = this, app = this.client.playerEcs.getAppearance(index);
        if (!kit || !app) return;
        const shown = `${kit.item}:${kit.shield}`;
        if (this.shownKit === shown) return;
        this.shownKit = shown;
        app.equip[3] = kit.item; app.equip[5] = kit.shield;
        this.client.playerEcs.setAppearance(index, app);
    }
    /** Nothing held, nothing moving and nothing left to recover: no step is needed. */
    private resting([x, y, flags]: Step): boolean {
        const s = this.state!;
        // Enemies judge every moment, also one spent standing still.
        if (this.fight && !this.result) return false;
        return !x && !y && !(flags & Motion.FLAG.ROLL) && !s.vx && !s.vy && s.roll < 0 && !s.recover && !s.buffer && s.stamina >= 100 &&
            !(flags & ~Motion.FLAG.SPRINT) && s.atk < 0 && s.eat < 0 && !s.abuf && !s.sbuf && !s.ebuf && !s.kt && !s.weak && !s.chain &&
            s.draw < 0 && !s.swap && !s.wbuf && !s.cbuf && !s.cdIce && !s.cdFire && !s.cdBlink;
    }

    private playerIndex(): number | undefined { return this.client.playerEcs.getIndexForServerId(this.client.controlledPlayerServerId); }

    private show(): void {
        const s = this.state!, at = this.drawn(), index = this.playerIndex(), { playerEcs } = this.client;
        if (index === undefined) return;
        const a = s.face * Math.PI / 1024, moving = s.roll < 0 && performance.now() - this.steppedAt < STILL_MS && Math.hypot(s.x - this.before.x, s.y - this.before.y) > 0.06 * Motion.STEP_MS;
        playerEcs.setContinuousPosition(index, at.x, at.y, -Math.sin(a), -Math.cos(a), true, moving, Math.round(s.face) & 2047);
        this.arm(index);
        this.animate();
    }
    /** The player's own animation, at the frame that belongs to this moment. */
    private animate(): void {
        const s = this.state!, T = this.tuning, now = performance.now();
        const into = this.credit; // since the last whole step
        if (s.down) {
            if (this.poseKey !== "down") this.downAt = now;
            this.pose("down", DEATH_ANIMATION, (now - this.downAt) / 1100);
        } else if (Motion.rolling(s)) this.pose(`roll${s.rolls}`, ROLL_ANIMATION, (s.roll + into) / T.rollMs);
        else if (s.atk >= 0) {
            const swing = Motion.SWINGS[s.move], own = this.kit?.seqs, t = s.atk + into * Motion.pace(s, T);
            const casts = this.lookOf(s.move)?.seqs, mine = own?.length && s.move !== Motion.SPIN ? own[s.move % own.length] : undefined;
            const { seq, peak } = swing.kind === "ranged" ? { seq: this.bowAnimation(), peak: LOOSE } : swing.kind ? { seq: casts?.[s.style === Motion.STYLE.STAFF ? casts.length - 1 : 0] ?? CAST_ANIMATION, peak: CAST }
                : mine !== undefined && this.leavesLegs(mine) ? { seq: mine, peak: CAST } : s.move === Motion.SPIN ? { ...SWING_ANIMATIONS[s.move], peak: SPIN_PEAK } : SWING_ANIMATIONS[s.move];
            // An arrow let go goes on from the draw, in the same animation.
            this.pose(`${s.move === Motion.SHOT ? "bow" : "swing"}${s.swings}`, seq, partAt(t, swing.hit, swing.ms, peak));
        } else if (s.draw >= 0) this.pose(`bow${s.swings + 1}`, this.bowAnimation(), Math.min(1, (s.draw + into) / T.drawMs) * LOOSE * 0.95);
         else if (s.eat >= 0) this.pose(`eat${s.eaten}`, EAT_ANIMATION, (s.eat + into) / T.eatMs * 0.7);
        else if (s.kt > 0 || now - this.hurtAt < 260) this.pose(`hurt${this.hurtAt}`, FLINCH_ANIMATION, 0.1 + (now - this.hurtAt) / 400);
        else this.pose("");
    }
    /** Whether the legs can go on walking under an animation. */
    private leavesLegs(seq: number): boolean { return !!this.client.seqTypeLoader.load(seq)?.masks?.length; }
    private bowAnimation(): number {
        const own = this.kit?.seqs?.[0] ?? BOW_ANIMATION;
        return this.leavesLegs(own) ? own : CROSSBOW_ANIMATION;
    }
    private pose(key: string, seq = -1, part = 0): void {
        const id = this.client.controlledPlayerServerId, controller = this.client.playerAnimController;
        if (key !== this.poseKey) {
            this.poseKey = key;
            controller?.handleServerSequence(id, -1);
            if (key) controller?.handleServerSequence(id, seq);
        }
        if (key) controller?.setActionFrame(id, frameAt(this.client, seq, part));
    }

    // ---------------------------------------------------------------- the camera
    handleCameraFollow(context: CameraFollowContext): boolean {
        if (!this.state) return false;
        this.advance();
        const at = this.drawn(), index = this.playerIndex();
        if (index !== undefined) { this.client.playerEcs.setFramePosition(index, at.x, at.y); this.animate(); }
        this.foes.show();
        const now = performance.now(), dt = Math.min(0.1, (now - this.frameAt) / 1000), target = this.target();
        this.frameAt = now; this.groundHeightAt = context.groundHeightAt;
        if (target) this.camera.face(target.x - at.x, target.y - at.y, dt);
        this.flick *= Math.exp(-dt * 4);
        const playerX = at.x / 128, playerZ = at.y / 128;
        // The ground under the player's middle: against a wall their footprint also touches the wall's own, higher ground.
        this.camera.follow({ ...context, playerX, playerZ, playerY: context.groundHeightAt?.(playerX, playerZ) ?? context.playerY });
        return true;
    }
    /** The enemy locked on stands out, and so do frozen ones. */
    npcOutlines(): NpcOutline[] {
        const target = this.state && this.target();
        const line = (f: Foe, color: number, width: number) => ({ ecsId: f.ecs, serverId: this.client.npcEcs.getServerId(f.ecs), color, alpha: 210, width });
        return [...this.foes.foes.filter((f) => f.iced && f.ecs && !f.dead && f !== target).map((f) => line(f, 0x8fdcff, 3)), ...(target?.ecs ? [line(target, target.iced ? 0x8fdcff : 0xffd35a, 2)] : [])];
    }
    /** The arrow keys turn it as well. */
    transformCameraRotation(rotation: CameraRotation): void {
        if (!this.state) return;
        this.camera.rotate(rotation.keyYaw, rotation.keyPitch);
        rotation.keyYaw = rotation.keyPitch = rotation.dragYaw = rotation.dragPitch = 0;
    }

    // ---------------------------------------------------------------- keys and mouse
    private filter(type: string, event: MouseEvent | KeyboardEvent): boolean {
        const input = this.client.inputManager;
        if (type === "keyPressed" || type === "keyReleased") return this.key(type === "keyPressed", event as KeyboardEvent);
        if (!input.isPointerLock()) return false;
        input.noteActivity();
        const { movementX, movementY, button } = event as MouseEvent;
        if (type === "mouseMoved") {
            // Locked on, a flick to one side goes to the next enemy there.
            if (!this.locked) this.camera.turn(movementX, movementY);
            else {
                this.camera.turn(0, movementY);
                const now = performance.now();
                // One flick, one enemy: the rest of the same movement doesn't count.
                if (now - this.switchedAt < LOCK.pause) this.flick = 0;
                else if (Math.abs(movementX) < 400 && Math.abs(this.flick += movementX) > LOCK.flick) { this.switchedAt = now; this.locked = this.best(1024, Math.sign(this.flick))?.id ?? this.locked; this.flick = 0; }
            }
        }
        else if (type === "mousePressed") {
            event.preventDefault();
            if (button === 1) this.toggleLock();
            else if (button === 0 && !this.again()) this.swingPressed = this.swingHeld = true;
        }
        else if (type === "mouseReleased") { event.preventDefault(); if (button === 0) this.swingHeld = false; }
        else if (type === "mouseWheelMoved") this.camera.zoom((event as WheelEvent).deltaY);
        else event.preventDefault();
        return true;
    }
    private key(down: boolean, event: KeyboardEvent): boolean {
        const name = event.key === "Shift" ? "Shift" : event.code;
        if (!down) { this.held.delete(name); return !this.typing && !PASSED.test(event.code); }
        if (this.client.isWidgetTextInputActive()) return false;
        if (this.typing) {
            if (event.key === "Enter" || event.key === "Escape") { this.typing = false; this.changed(); }
            return false;
        }
        if (name === "Shift") this.held.add(name);
        if (PASSED.test(event.code) || event.ctrlKey || event.metaKey || event.altKey) return false;
        event.preventDefault();
        this.client.inputManager.noteActivity();
        if (event.code in MOVES) this.held.add(name);
        else if (event.repeat) return true;
        else if (event.code === "Space") { if (!this.again()) this.rollPressed = true; }
        else if (event.code === "Digit1") this.specialPressed = true;
        else if (event.code === "Digit2") this.eatPressed = true;
        else if (event.code in WEAPON_KEYS) this.pressed |= WEAPON_KEYS[event.code];
        else if (event.code in SPELL_KEYS) this.pressed |= SPELL_KEYS[event.code];
        else if (event.code === "KeyC") this.look(!this.client.inputManager.isPointerLock());
        else if (event.key === "Enter") { this.release(); this.typing = true; this.changed(); }
        return true;
    }
    private release(): void { this.held.clear(); this.pressed = 0; this.rollPressed = this.swingPressed = this.swingHeld = false; }
    /** The mouse looks around, or is a cursor again. */
    look(on = true): void {
        if (!on) { document.exitPointerLock(); return; }
        this.client.inputManager.element?.focus();
        this.client.inputManager.requestPointerLock();
    }

    // ---------------------------------------------------------------- the HUD
    renderHud(): ReactNode { return createElement(ActionHud, { arena: this }); }
    readonly subscribe = (listener: () => void): (() => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
    readonly mode = (): ActionMode => !this.state ? "off" : this.typing ? "chat" : this.client.inputManager.isPointerLock() ? "look" : "cursor";
    /** What the HUD draws, read every frame. */
    view() {
        const s = this.state;
        return { stamina: s?.stamina ?? 100, refused: s?.refused ?? 0, winded: !!s?.winded, hp: this.hp, maxHp: this.maxHp, energy: s?.energy ?? 100,
            food: s?.food ?? 0, weak: (s?.weak ?? 0) / this.tuning.weakMs, eating: (s?.eat ?? -1) / this.tuning.eatMs, style: s?.style ?? 0, draw: (s?.draw ?? -1) / this.tuning.drawMs,
            cooldowns: [(s?.cdIce ?? 0), (s?.cdFire ?? 0), (s?.cdBlink ?? 0)], coolest: [this.tuning.iceCool, this.tuning.fireCool, this.tuning.blinkCool], hurt: performance.now() - this.hurtAt };
    }
    /** The three weapons, for the HUD. */
    readonly weapons = (): Kit[] | undefined => this.tuning.kits;
    get game(): OsrsClient { return this.client; }
    private changed(): void { for (const listener of this.listeners) listener(); }
}

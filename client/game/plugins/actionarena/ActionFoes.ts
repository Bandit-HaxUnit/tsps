import { vec4 } from "gl-matrix";
import * as Motion from "../../../../server/plugins/minigames/actionarena/Motion.ActionArena.js";
import { FOES } from "../../../../server/plugins/minigames/actionarena/Foes.ActionArena.js";
import { getClientCycle } from "../../../network/serverConnection/timing";
import type { OsrsClient } from "../../OsrsClient";

/** Enemies are shown this long ago, so that there is always a next position to move to. */
const DELAY_MS = 100;
/** Server indices no real NPC uses. */
const FIRST_INDEX = 61000;
const HITSPLAT = { mine: 16, glance: 17, block: 12 };
const ARROW_GRAPHIC = 15, ARROW_HEIGHT = 120, BAR_WIDTH = 30;
/** Flames of Zamorak, a tongue of fire from the ground. */
const FLAMES: Graphic = { id: 78, height: 0 };

type Attack = { name: string; at: number; ms: number; anim: number; peak: number; until?: number; circle?: number; ahead?: number; rush?: number; reach?: number };
type FoeType = { npc: number; name: string; hp: number; radius: number; endless?: boolean; attacks: Attack[];
    anims?: { idle: number; walk: number; hurt: number; death: number; deathMs: number }; sounds: { attack?: number; death?: number; hit?: number } };
type Snap = { t: number; x: number; y: number; face: number; walking: boolean; act: number; since: number; hurt: number; iced?: boolean };
export type Foe = { id: number; type: string; def: FoeType; hp: number; past: Snap[]; ecs: number; dead: number; shown: string; x: number; y: number; face: number; heard: number; iced?: boolean; ice?: number };
type Arrow = { id: number; at: number; x: number; y: number; vx: number; vy: number; ms: number; flying?: number; graphic?: number };
/** A graphic of the game's: its id and how high it plays. */
export type Graphic = { id: number; height: number };
/** Ground that burns, or where ice just struck, until then (this clock). */
type Fire = { x: number; y: number; r: number; until: number; next: number; cold?: boolean };
/** Ground where a blow is about to land: a circle or a lane, and how close it is (0 to 1). */
export type Warning = { x: number; y: number; r: number; part: number; lane?: { face: number; length: number }; mine?: "fire" | "ice" };

/** The frame of an animation at a fraction of its length. */
export function frameAt(client: OsrsClient, seq: number, part: number): number {
    const lengths: number[] = (client.seqTypeLoader.load(seq) as any)?.frameLengths ?? [1];
    // A last frame held for ages (a body lying there) is not part of the movement.
    const real = lengths.filter((l) => l < 200), total = real.reduce((a, b) => a + b, 0);
    let left = Math.max(0, Math.min(0.999, part)) * total;
    for (let i = 0; i < real.length; i++) { left -= real[i]; if (left < 0) return i; }
    return lengths.length - 1;
}
/** Plays so that `peak` falls on the moment `at` of `ms`. */
export const partAt = (t: number, at: number, ms: number, peak: number): number => t < at ? t / at * peak : peak + (t - at) / Math.max(1, ms - at) * (1 - peak);

/** The arena's enemies on this client: where they are at the moment shown, how they look, and what hits them. */
export class ActionFoes {
    readonly foes: Foe[] = [];
    private arrows: Arrow[] = [];
    private fires: Fire[] = [];
    /** How far this clock is ahead of the server's, at best: the least delayed message tells. */
    private offset = Infinity;
    private latest = 0;
    private view = 0;
    /** What the training dummy took lately. */
    private readonly damage: { t: number; n: number }[] = [];

    constructor(private readonly client: OsrsClient) {}

    begin(foes: { id: number; type: string; hp: number; x: number; y: number; face: number }[]): void {
        this.clear();
        const { npcEcs } = this.client;
        for (const f of foes) {
            const def = (FOES as unknown as Record<string, FoeType>)[f.type], npc: any = this.client.npcTypeLoader.load(def.npc);
            const mapX = f.x >> 13, mapY = f.y >> 13, x = f.x - (mapX << 13), y = f.y - (mapY << 13);
            const ecs = npcEcs.createNpc(mapX, mapY, def.npc, Math.max(1, npc?.size | 0), x, y, 0, f.face, x >> 7, y >> 7, 0);
            npcEcs.setServerMapping(ecs, FIRST_INDEX + f.id);
            npcEcs.setFreePosition(ecs, f.x, f.y, f.face, false);
            this.foes.push({ ...f, def, ecs, dead: 0, shown: "", heard: -1, past: [{ t: 0, x: f.x, y: f.y, face: f.face, walking: false, act: -1, since: 0, hurt: -1 }] });
        }
    }
    clear(): void {
        for (const f of this.foes) this.remove(f);
        (this.client.renderer as any)?.clearPlayerHealthBars?.(this.client.controlledPlayerServerId);
        this.foes.length = 0; this.arrows = []; this.fires = []; this.damage.length = 0;
        this.offset = Infinity; this.latest = this.view = 0;
    }
    private remove(f: Foe): void {
        if (!f.ecs) return;
        (this.client.renderer as any).clearNpcHealthBars?.(FIRST_INDEX + f.id);
        this.client.npcEcs.destroyNpc(f.ecs); f.ecs = 0;
    }

    // ---------------------------------------------------------------- the server
    /** Returns true when it was a message about the enemies. */
    receive(data: Record<string, any>): boolean {
        if (data.t === "w") {
            const behind = performance.now() - data.n;
            // The clocks drift and routes change: a better moment is believed at once, a worse one slowly.
            this.offset = behind < this.offset ? behind : this.offset + Math.min(1, (behind - this.offset) * 0.02);
            this.latest = data.n;
            for (const [id, x, y, face, walking, act, since, hurt, iced] of data.e) {
                const f = this.foe(id);
                if (!f) continue;
                f.past.push({ t: data.n, x, y, face, walking: !!walking, act, since, hurt, iced: !!iced });
                if (f.iced && !iced) this.thaw(f);
                f.iced = !!iced;
                while (f.past.length > 2 && f.past[1].t < data.n - 1500) f.past.shift();
            }
        } else if (data.t === "hit") {
            const f = this.foe(data.id);
            if (!f) return true;
            f.hp = data.hp;
            this.damage.push({ t: performance.now(), n: data.n });
            this.client.renderer.registerHitsplat({ targetType: "npc", targetId: FIRST_INDEX + f.id, damage: data.n, style: data.glance ? HITSPLAT.glance : HITSPLAT.mine });
            this.bar("registerNpcHealthBarUpdate", FIRST_INDEX + f.id, data.hp / f.def.hp);
            this.sound(data.dead ? f.def.sounds.death : f.def.sounds.hit);
            if (data.dead) { f.dead = performance.now(); this.thaw(f); }
            if (data.shot) this.land(-data.shot);
        } else if (data.t === "arrow") this.arrows.push(data as unknown as Arrow);
        else if (data.t === "arrowhit") this.land(data.id);
        else if (data.t === "fire") this.fires.push({ x: data.x, y: data.y, r: data.r, until: performance.now() + data.ms, next: 0 });
        else return false;
        return true;
    }
    /** Takes something out of the air. */
    private land(id: number): void {
        const arrow = this.arrows.find((a) => a.id === id);
        if (arrow?.flying !== undefined) (this.client.renderer.getProjectileManager() as any)?.removeProjectile?.(arrow.flying);
        this.arrows = this.arrows.filter((a) => a !== arrow);
    }
    /** The player's own shot, shown the moment it is let go. The server counts them the same way. */
    shoot(shot: number, graphic: number, at: number, path: { x: number; y: number; vx: number; vy: number; ms: number }): void {
        const { x, y, vx, vy, ms } = path;
        this.arrows.push({ id: -shot, at, x, y, vx, vy, ms, graphic });
    }
    /** Where ice struck, for a moment. */
    chill(x: number, y: number, r: number): void { this.fires.push({ x, y, r, until: performance.now() + 450, next: 0, cold: true }); }
    /** A graphic on an enemy, or on the ground. `ice` stays beside others until they thaw. */
    effect(graphic: Graphic | undefined, on: Foe | { x: number; y: number }, ice = false): void {
        if (!graphic) return;
        const startCycle = getClientCycle(), { renderer } = this.client, foe = "ecs" in on ? on : undefined;
        // WebGL only attaches graphics to enemies that belong to a map square; there they play on the enemy's tile.
        if (foe && !("gfxManager" in renderer)) { renderer.registerNpcSpotAnimation({ npcServerId: FIRST_INDEX + foe.id, spotId: graphic.id, height: graphic.height, startCycle, slot: ice ? 1 : 0 }); return; }
        const id = renderer.registerWorldSpotAnimation({ spotId: graphic.id, tile: { x: Math.floor(on.x / 128), y: Math.floor(on.y / 128), level: 0 }, height: graphic.height, startCycle });
        if (foe && ice) foe.ice = id;
    }
    /** The ice goes when they can move again. */
    private thaw(f: Foe): void {
        const { renderer } = this.client;
        renderer.clearNpcSpotAnimations(FIRST_INDEX + f.id);
        if (f.ice !== undefined) { renderer.killWorldSpotAnimation(f.ice); f.ice = undefined; }
    }

    hurtPlayer(damage: number, part: number, glance: boolean): void {
        const id = this.client.controlledPlayerServerId;
        this.client.renderer.registerHitsplat({ targetType: "player", targetId: id, damage, style: glance ? HITSPLAT.glance : HITSPLAT.mine });
        this.bar("registerPlayerHealthBarUpdate", id, part);
    }
    private bar(call: string, serverId: number, part: number): void {
        const health = part > 0 ? Math.max(1, Math.round(part * BAR_WIDTH)) : 0;
        (this.client.renderer as any)[call]?.({ serverId, bar: { id: 0, cycle: getClientCycle(), health, health2: health, cycleOffset: 0 } });
    }
    sound(id?: number): void { if (id !== undefined) this.client.soundEffectSystem?.playSoundEffect(id, { loops: 0, delayMs: 0 }); }

    // ---------------------------------------------------------------- the moment shown
    get active(): boolean { return this.foes.length > 0; }
    foe(id: number): Foe | undefined { return this.foes.find((f) => f.id === id); }
    /** The server's time on this screen now: whole ms, never going back. */
    now(): number {
        // Without a fight only the player's own shots need a clock.
        if (!this.active) return Math.floor(performance.now());
        if (this.offset === Infinity) return 0;
        return this.view = Math.max(this.view, Math.floor(Math.min(this.latest, performance.now() - this.offset - DELAY_MS)));
    }
    private at(f: Foe, t: number): Snap {
        let i = f.past.length - 1;
        while (i > 0 && f.past[i].t > t) i--;
        const a = f.past[i], b = f.past[i + 1];
        if (!b || t <= a.t) return a;
        const part = (t - a.t) / (b.t - a.t);
        return { ...a, x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part, face: a.face + Motion.turnTo(a.face, b.face) * part };
    }
    /** How an enemy is moving, in units per ms. */
    drift(f: Foe): { x: number; y: number } {
        const b = f.past[f.past.length - 1], a = f.past[Math.max(0, f.past.length - 5)], ms = b.t - a.t;
        return ms > 0 && b.walking ? { x: (b.x - a.x) / ms, y: (b.y - a.y) / ms } : { x: 0, y: 0 };
    }
    /** What the player can't walk through at that moment, worked out as the server does. */
    bodies(t: number): { x: number; y: number; r: number }[] {
        return this.foes.filter((f) => !f.dead).map((f) => { const { x, y } = this.at(f, t); return { x, y, r: f.def.radius * 128 }; });
    }

    /** Puts everyone where they are in the frame about to be drawn. */
    show(): void {
        const t = this.now(), { npcEcs } = this.client;
        for (const f of this.foes) {
            if (!f.ecs || !npcEcs.isActive(f.ecs)) continue;
            const s = this.at(f, t), newest = f.past[f.past.length - 1], anims = f.def.anims;
            f.x = s.x; f.y = s.y; f.face = s.face;
            const attack = s.act >= 0 ? s : newest.act >= 0 && newest.since <= t ? newest : undefined;
            const move = attack && f.def.attacks[attack.act], into = attack ? t - attack.since : 0;
            const rushing = !!move?.rush && into >= move.at && into < (move.until ?? 0);
            npcEcs.setFreePosition(f.ecs, s.x, s.y, s.face, (s.walking || rushing) && !f.dead);
            if (!anims) continue;
            if (f.dead) {
                const gone = performance.now() - f.dead;
                if (gone > anims.deathMs) { this.remove(f); continue; }
                this.pose(f, anims.death, "dead", gone / anims.deathMs * 1.15);
            } else if (move && into < move.ms && !rushing) {
                if (f.heard !== attack!.since && into > move.at - 120) { f.heard = attack!.since; this.sound(f.def.sounds.attack); }
                this.pose(f, move.rush ? anims.hurt : move.anim, `act${attack!.since}`, move.rush ? Math.min(0.55, into / move.at) : partAt(into, move.at, move.ms, move.peak));
            } else if (s.hurt >= 0 && t - s.hurt < 420) this.pose(f, anims.hurt, `hurt${s.hurt}`, (t - s.hurt) / 420);
            else if (f.shown) { f.shown = ""; npcEcs.clearSeq(f.ecs); }
        }
        this.fly(t);
        this.burn();
    }
    private pose(f: Foe, seq: number, key: string, part: number): void {
        const { npcEcs } = this.client;
        if (f.shown !== key) { f.shown = key; npcEcs.clearSeq(f.ecs); npcEcs.handleServerSequence(f.ecs, seq); }
        else if (npcEcs.getSeqId(f.ecs) !== seq) npcEcs.setSequenceId(f.ecs, seq);
        npcEcs.setFrameIndex(f.ecs, frameAt(this.client, seq, part)); npcEcs.setAnimTick(f.ecs, 0); npcEcs.setLoopCount(f.ecs, 0);
    }
    private burn(): void {
        const now = performance.now();
        this.fires = this.fires.filter((z) => {
            if (!z.cold && now >= z.next) {
                z.next = now + 170;
                const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * z.r;
                this.effect(FLAMES, { x: z.x + Math.cos(a) * d, y: z.y + Math.sin(a) * d });
            }
            return now < z.until;
        });
    }
    private fly(t: number): void {
        const manager = this.client.renderer.getProjectileManager() as any;
        this.arrows = this.arrows.filter((a) => {
            if (t < a.at) return true;
            if (a.flying === undefined && manager) {
                const x = a.x + a.vx * a.ms, y = a.y + a.vy * a.ms, tile = (v: number) => Math.floor(v / 128);
                a.flying = manager.launch({ projectileId: a.graphic ?? ARROW_GRAPHIC, source: { tileX: tile(a.x), tileY: tile(a.y), plane: 0 }, target: { tileX: tile(x), tileY: tile(y), plane: 0 },
                    sourceHeight: ARROW_HEIGHT, endHeight: ARROW_HEIGHT, slope: 0, startPos: 0, startCycleOffset: 0, endCycleOffset: Math.max(2, Math.round((a.ms - (t - a.at)) / 20)) }) as number;
                // Projectiles go from tile to tile; this one goes exactly along the line that hits.
                const p = manager.projectiles.get(a.flying);
                if (p) { const { z } = p.getSource(); p.setSource(a.x, a.y, z); p.setTarget(x, y, z + ARROW_HEIGHT, true); }
            }
            return t < a.at + a.ms;
        });
    }

    /** Where heavy blows are about to land. */
    warnings(): Warning[] {
        const t = this.view, out: Warning[] = this.fires.map((z) => ({ x: z.x, y: z.y, r: z.r, part: 1, mine: z.cold ? "ice" : "fire" }));
        for (const f of this.foes) {
            const s = this.at(f, t), a = s.act >= 0 && !f.dead ? f.def.attacks[s.act] : undefined, into = t - s.since;
            if (!a || into > (a.until ?? a.at)) continue;
            const angle = s.face * Math.PI / 1024, ahead = (a.ahead ?? 0) * 128, part = Math.min(1, into / a.at);
            if (a.circle) out.push({ x: s.x - Math.sin(angle) * ahead, y: s.y - Math.cos(angle) * ahead, r: a.circle * 128, part });
            else if (a.rush) out.push({ x: s.x, y: s.y, r: (a.reach ?? 1) * 128, part, lane: { face: s.face, length: a.rush * 128 * ((a.until ?? a.at) - Math.max(a.at, into)) / 1000 } });
        }
        return out;
    }
    /** Damage per second over the last five seconds, for the training dummy. */
    rate(): number {
        const now = performance.now();
        while (this.damage.length && this.damage[0].t < now - 5000) this.damage.shift();
        return this.damage.reduce((sum, d) => sum + d.n, 0) / 5;
    }
}

/** A point in the world (tiles, height down) as CSS pixels on the canvas, or undefined behind the camera. */
export function toScreen(client: OsrsClient, x: number, height: number, y: number): { x: number; y: number } | undefined {
    const camera: any = client.camera, canvas = client.renderer?.canvas;
    if (!canvas) return undefined;
    const p = vec4.fromValues(x, height, y, 1);
    vec4.transformMat4(p, p, camera.viewMatrix); vec4.transformMat4(p, p, camera.projectionMatrix);
    if (!(p[3] > 0.1)) return undefined;
    return { x: (p[0] / p[3] + 1) / 2 * canvas.clientWidth, y: (1 - p[1] / p[3]) / 2 * canvas.clientHeight };
}

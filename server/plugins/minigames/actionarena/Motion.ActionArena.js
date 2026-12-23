// What a player does in the action arena: running, dodge rolls, swings, shots, spells and eating, one 20 ms step at a time. The server and
// the client run this same code on the same inputs, so the client can show a step at once and the server agrees with it.
// Positions are in 128 units per tile, times in ms, facings in 2048 a turn (0 south, 512 west, 1024 north).
const { moveContinuous } = require("../../world/ContinuousMotion.FreeMovement.js");

const STEP_MS = 20;
/** Unanswered time the client may run ahead, and the most the server lets through at once. */
const MAX_AHEAD_MS = 600;
/** What the feel is made of. `::action set <name> <value>` changes one while playing. */
const TUNING = {
    run: 3.7, sprint: 5.4,          // tiles per second
    accel: 34, brake: 44,           // tiles per second, per second
    turn: 2.6,                      // turns per second
    rollTiles: 3, rollMs: 460, rollRecover: 90,
    rollEase: 0.45,                 // how much faster a roll starts than it ends, 0 to 1
    safeFrom: 20, safeTo: 320,      // the part of a roll attacks pass through
    rollBuffer: 200,                // Space pressed this long too early still counts
    rollCost: 25, sprintCost: 14,   // stamina of 100; sprinting is per second
    regen: 30, regenDelay: 650,
    swingSpeed: 1,                  // how fast every swing goes
    comboWindow: 420,               // this long after a swing the next one still continues the combo
    swingBuffer: 240,               // a click this long too early still counts
    power: 1.3,                     // damage, on top of what OSRS's formulas say
    eatMs: 700, eatMove: 0.5, weakMs: 3000,
    swapMs: 220,                    // taking another weapon in hand
    drawMs: 640, drawMove: 0.5,     // a full draw of a bow as fast as a shortbow, and walking meanwhile
    blinkTiles: 4, blinkCool: 8000, iceCool: 9000, fireCool: 7000,
};
const FLAG = { SPRINT: 1, ROLL: 2, ATTACK: 4, SPECIAL: 8, EAT: 16, ICE: 32, FIRE: 64, BLINK: 128, SWORD: 256, BOW: 512, STAFF: 1024 };
/** What is in hand: decides what the attack button and the special do. */
const STYLE = { SWORD: 0, BOW: 1, STAFF: 2 };

/**
 * Every move. `ms` long, landing at `hit`; reach in tiles, arc in degrees; `share` of a full OSRS hit; `move` is
 * how fast the player walks meanwhile and `lunge` how far it carries them; `push` is how far it knocks a small enemy.
 * `shot` flies: tiles per second and its radius in units. `area` goes off around a spot, in tiles; `burn` stays there.
 */
const SWINGS = [
    { name: "slash", ms: 460, hit: 210, reach: 1.75, arc: 110, share: 0.2, move: 0.6, lunge: 0.1, push: 0.2 },
    { name: "backhand", ms: 480, hit: 220, reach: 1.75, arc: 140, share: 0.22, move: 0.6, lunge: 0.1, push: 0.2 },
    { name: "finisher", ms: 780, hit: 380, reach: 2.1, arc: 110, share: 0.5, move: 0.3, lunge: 0.7, push: 0.9, heavy: true },
    { name: "spin", ms: 760, hit: 280, reach: 2.4, arc: 360, share: 1.1, move: 0.5, lunge: 0, push: 1.3, heavy: true },
    { name: "shot", kind: "ranged", ms: 300, hit: 20, share: 0.42, move: 0.6, push: 0.25, shot: 26, size: 12 },
    { name: "pierce", kind: "ranged", ms: 900, hit: 560, share: 1.05, move: 0.35, push: 0.9, shot: 30, size: 22, pierce: true, heavy: true },
    { name: "bolt", kind: "magic", ms: 740, hit: 320, share: 0.32, move: 0.65, push: 0.2, shot: 15, size: 20 },
    { name: "blood", kind: "magic", ms: 900, hit: 460, share: 1.1, move: 0.4, push: 0.5, shot: 11, size: 30, leech: 0.4, heavy: true },
    { name: "ice", kind: "magic", ms: 860, hit: 430, share: 0.5, move: 0.35, push: 0, area: 1.9, freeze: 2300, heavy: true },
    { name: "fire", kind: "magic", ms: 800, hit: 380, share: 0.13, move: 0.35, push: 0, area: 1.8, burn: 4000 },
];
const SPIN = 3, SHOT = 4, PIERCE = 5, BOLT = 6, BLOOD = 7, ICE = 8, FIRE = 9;
/** What the special does with each weapon, all for the same energy. */
const SPECIALS = [SPIN, PIERCE, BLOOD], SPIN_COST = 50, FOOD = 3;
/** The shortest draw, how far a full one shoots without the weapon saying so, and how far away a spell can be aimed (tiles). */
const LEAST_DRAW = 120, RANGE = 14, CAST_RANGE = 9;
/** A weapon key counts for this long, so it can be pressed during the longest move. */
const SWAP_BUFFER = 950;
/** A player's own size, in units, and how fast they are moved out of someone they stand in. */
const BODY = 34, SQUEEZE = 12, SQUEEZE_SMALL = 5, SMALL = 64;
/** How much of a run into an enemy goes on around them. */
const SLIDE = 0.8;

/** @param {number} x @param {number} y */
function start(x, y, face = 1024) {
    return { x, y, vx: 0, vy: 0, face, roll: -1, rx: 0, ry: 0, recover: 0, buffer: 0, stamina: 100, rest: 0, winded: 0, rolls: 0, refused: 0,
        atk: -1, move: 0, chain: 0, abuf: 0, sbuf: 0, aim: face, swings: 0, hits: 0, energy: 100,
        eat: -1, ebuf: 0, food: FOOD, eaten: 0, weak: 0, kx: 0, ky: 0, kt: 0, down: 0,
        style: 0, want: 0, wbuf: 0, swap: 0, draw: -1, power: 0, cast: 0, cbuf: 0, far: 0, cdIce: 0, cdFire: 0, cdBlink: 0, blinks: 0 };
}
const KEYS = Object.keys(start(0, 0));
/** A state as an array for the wire, and back. Exact: rounded, the two sides would now and then disagree on a roll. */
function pack(s) { return KEYS.map((k) => s[k]); }
/** @param {number[]} a @returns {ReturnType<typeof start>} */
function unpack(a) { const s = start(0, 0); KEYS.forEach((k, i) => { s[k] = a[i]; }); return s; }

function facing(dx, dy) { return (Math.atan2(-dx, -dy) * 1024 / Math.PI + 2048) % 2048; }
function rolling(s) { return s.roll >= 0; }
/** Whether attacks pass through. */
function safe(s, T) { return s.roll >= T.safeFrom && s.roll < T.safeTo; }

/** What the weapon in hand says about itself (Session.ActionArena measures it), and how fast it makes the move going on. */
function kitOf(s, T) { return T.kits?.[s.style] ?? {}; }
function pace(s, T) { return T.swingSpeed * (s.move < ICE ? kitOf(s, T).speed ?? 1 : 1); }

/** The turn from one facing to another, -1024 to 1024. */
function turnTo(from, to) { return (to - from + 3072) % 2048 - 1024; }

/**
 * One step. `c` is [mx, my, flags, aim, view, far]: a world direction (-127 to 127 east and north), what is held or
 * pressed, the facing attacks go in, and how far away the spot looked at is. `bodies` are the enemies at that moment, { x, y, r } in units. Returns a new state.
 */
function step(state, c, T, canCross, bodies) {
    const s = { ...state };
    const length = Math.hypot(c[0], c[1]), held = length > 0 && !s.down;
    const ix = held ? c[0] / length : 0, iy = held ? c[1] / length : 0;
    if (!s.down) {
        if (c[2] & FLAG.ROLL) s.buffer = T.rollBuffer + STEP_MS;
        if (c[2] & FLAG.ATTACK) s.abuf = T.swingBuffer + STEP_MS;
        if (c[2] & FLAG.SPECIAL) s.sbuf = T.swingBuffer + STEP_MS;
        if (c[2] & FLAG.EAT) s.ebuf = T.swingBuffer + STEP_MS;
        if (c[2] & (FLAG.ICE | FLAG.FIRE)) { s.cast = c[2] & FLAG.ICE ? ICE : FIRE; s.cbuf = T.swingBuffer + STEP_MS; }
        if (c[2] & (FLAG.SWORD | FLAG.BOW | FLAG.STAFF)) { s.want = c[2] & FLAG.SWORD ? STYLE.SWORD : c[2] & FLAG.BOW ? STYLE.BOW : STYLE.STAFF; s.wbuf = SWAP_BUFFER; }
    }
    s.cdIce = Math.max(0, s.cdIce - STEP_MS); s.cdFire = Math.max(0, s.cdFire - STEP_MS); s.cdBlink = Math.max(0, s.cdBlink - STEP_MS);
    s.swap = Math.max(0, s.swap - STEP_MS);
    s.recover = Math.max(0, s.recover - STEP_MS);
    s.weak = Math.max(0, s.weak - STEP_MS);

    // Knocked off their feet: nothing else happens until that ends.
    if (s.kt > 0) {
        s.kt -= STEP_MS; s.roll = s.atk = s.eat = s.draw = -1;
        s.vx = s.kx; s.vy = s.ky;
        if (s.kt <= 0) { s.kt = 0; s.vx = s.vy = 0; }
        return travel(s, canCross, bodies);
    }

    // A roll breaks off a swing or a bite at any moment.
    if (s.buffer > 0 && s.roll < 0 && s.recover === 0) {
        s.buffer = 0;
        if (s.stamina >= T.rollCost) {
            const a = s.face * Math.PI / 1024;
            s.rx = held ? ix : -Math.sin(a); s.ry = held ? iy : -Math.cos(a);
            s.face = facing(s.rx, s.ry); s.roll = 0; s.rolls++; s.atk = s.eat = s.draw = -1; s.chain = 0;
            s.stamina -= T.rollCost; s.rest = 0;
        } else s.refused++;
    }
    // So does a blink: gone here, there at once, as far as the walls allow.
    if (c[2] & FLAG.BLINK && !s.down) {
        if (s.cdBlink > 0) s.refused++;
        else {
            const a = s.face * Math.PI / 1024, dx = held ? ix : -Math.sin(a), dy = held ? iy : -Math.cos(a);
            const to = moveContinuous(s, dx, dy, T.blinkTiles * 128, canCross);
            s.x = to.x; s.y = to.y; s.face = facing(dx, dy); s.roll = s.atk = s.eat = s.draw = -1; s.chain = 0; s.cdBlink = T.blinkCool; s.blinks++;
        }
    }
    // Everything but another attack may interrupt a draw.
    const free = s.roll < 0 && s.atk < 0 && s.eat < 0 && !s.swap && !s.down;
    if (free && s.wbuf > 0 && s.want !== s.style) {
        s.wbuf = 0; s.style = s.want; s.swap = T.swapMs; s.draw = -1; s.chain = 0; s.abuf = s.sbuf = 0;
    } else if (free && s.sbuf > 0) {
        s.sbuf = 0;
        if (s.energy >= SPIN_COST) { s.energy -= SPIN_COST; s.move = SPECIALS[s.style]; s.atk = 0; s.draw = -1; s.chain = 0; s.swings++; } else s.refused++;
    } else if (free && s.cbuf > 0) {
        s.cbuf = 0;
        if ((s.cast === ICE ? s.cdIce : s.cdFire) > 0) s.refused++; else { s.move = s.cast; s.atk = 0; s.draw = -1; s.chain = 0; s.swings++; }
    } else if (free && s.ebuf > 0) {
        s.ebuf = 0;
        if (s.food > 0) { s.eat = 0; s.draw = -1; } else s.refused++;
    } else if (s.draw >= 0) {
        // Held, it is drawn further; let go, it flies.
        if (!(c[2] & FLAG.ATTACK) && s.draw >= LEAST_DRAW) { s.power = s.draw / T.drawMs; s.draw = -1; s.move = SHOT; s.atk = 0; s.abuf = 0; s.swings++; }
    } else if (free && s.abuf > 0 && s.style !== STYLE.SWORD) {
        s.abuf = 0; s.chain = 0;
        if (s.style === STYLE.BOW) s.draw = 0; else { s.move = BOLT; s.atk = 0; s.swings++; }
    } else if (free && s.abuf > 0) {
        s.abuf = 0; s.move = s.chain > 0 && s.move < 2 ? s.move + 1 : 0; s.atk = 0; s.chain = 0; s.swings++;
    }
    s.buffer = Math.max(0, s.buffer - STEP_MS); s.abuf = Math.max(0, s.abuf - STEP_MS);
    s.sbuf = Math.max(0, s.sbuf - STEP_MS); s.ebuf = Math.max(0, s.ebuf - STEP_MS);
    s.cbuf = Math.max(0, s.cbuf - STEP_MS); s.wbuf = Math.max(0, s.wbuf - STEP_MS);
    s.chain = Math.max(0, s.chain - STEP_MS);

    if (s.roll >= 0) {
        const t = Math.min(1, (s.roll + STEP_MS / 2) / T.rollMs);
        const speed = T.rollTiles * 128 / T.rollMs * (1 + T.rollEase * (1 - 2 * t));
        s.vx = s.rx * speed; s.vy = s.ry * speed;
        s.roll += STEP_MS;
        if (s.roll >= T.rollMs) { s.roll = -1; s.recover = T.rollRecover; }
    } else {
        const swing = s.atk >= 0 ? SWINGS[s.move] : null, drawing = s.draw >= 0, fast = pace(s, T);
        const sprinting = held && !swing && !drawing && s.eat < 0 && !!(c[2] & FLAG.SPRINT) && !s.winded;
        if (sprinting) {
            s.stamina = Math.max(0, s.stamina - T.sprintCost * STEP_MS / 1000); s.rest = 0;
            if (s.stamina === 0) s.winded = 1;
        }
        let speed = (sprinting ? T.sprint : T.run) * 0.128, wantX, wantY;
        if (swing) speed *= swing.move; else if (drawing) speed *= T.drawMove; else if (s.eat >= 0) speed *= T.eatMove;
        wantX = ix * speed; wantY = iy * speed;
        if (drawing) s.aim = c[3] ?? s.face;
        if (swing) {
            // It turns with the aim until it lands, and carries the player along just before that.
            if (s.atk < swing.hit) s.aim = c[3] ?? s.face;
            if (swing.lunge && s.atk >= swing.hit - 160 && s.atk < swing.hit) {
                const a = s.aim * Math.PI / 1024, push = swing.lunge * 128 / 160 * fast;
                wantX -= Math.sin(a) * push; wantY -= Math.cos(a) * push;
            }
        }
        const ax = wantX - s.vx, ay = wantY - s.vy, gap = Math.hypot(ax, ay);
        const change = (held || swing || drawing ? T.accel : T.brake) * 0.128 * STEP_MS / 1000;
        if (gap <= change) { s.vx += ax; s.vy += ay; } else { s.vx += ax / gap * change; s.vy += ay / gap * change; }
        if (held || swing || drawing) {
            const aimed = swing || drawing, turn = turnTo(s.face, aimed ? s.aim : facing(ix, iy)), most = T.turn * (aimed ? 2 : 1) * 2048 * STEP_MS / 1000;
            s.face = (s.face + Math.max(-most, Math.min(most, turn)) + 2048) % 2048;
        }
        if (swing) {
            const at = s.atk; s.atk += STEP_MS * fast;
            if (at < swing.hit && s.atk >= swing.hit) {
                s.hits++; s.far = Math.min(CAST_RANGE * 128, c[5] ?? 0);
                if (s.move === ICE) s.cdIce = T.iceCool; else if (s.move === FIRE) s.cdFire = T.fireCool;
            }
            if (s.atk >= swing.ms) { s.atk = -1; s.chain = swing.kind ? 0 : T.comboWindow; }
        } else if (drawing) s.draw = Math.min(T.drawMs, s.draw + STEP_MS * fast); else if (s.eat >= 0) {
            s.eat += STEP_MS;
            if (s.eat >= T.eatMs) { s.eat = -1; s.food--; s.eaten++; s.weak = T.weakMs; }
        }
    }
    if (s.rest >= T.regenDelay) s.stamina = Math.min(100, s.stamina + T.regen * STEP_MS / 1000);
    s.rest = Math.min(T.regenDelay, s.rest + STEP_MS);
    if (s.winded && s.stamina >= T.rollCost) s.winded = 0;
    return travel(s, canCross, bodies);
}

function travel(s, canCross, bodies) {
    const distance = Math.hypot(s.vx, s.vy) * STEP_MS;
    if (distance > 0.01) {
        const to = moveContinuous(s, s.vx, s.vy, distance, canCross);
        // Against a wall, only what is left of the speed goes on.
        if (Math.abs(to.x - s.x - s.vx * STEP_MS) > 0.01) s.vx = (to.x - s.x) / STEP_MS;
        if (Math.abs(to.y - s.y - s.vy * STEP_MS) > 0.01) s.vy = (to.y - s.y) / STEP_MS;
        s.x = to.x; s.y = to.y;
    } else s.vx = s.vy = 0;
    // Enemies are solid, except to a roll. Someone inside one is moved out gently.
    if (bodies && s.roll < 0) for (const b of bodies) {
        const dx = s.x - b.x, dy = s.y - b.y, d = Math.hypot(dx, dy), into = b.r + BODY - d;
        if (into <= 0.01) continue;
        const nx = d > 0.01 ? dx / d : 1, ny = d > 0.01 ? dy / d : 0;
        // Small ones give way a little, so a pack can't shut anyone in.
        const out = Math.min(b.r < SMALL ? SQUEEZE_SMALL : SQUEEZE, into), to = moveContinuous(s, nx, ny, out, canCross);
        s.x = to.x; s.y = to.y;
        // Running into one leads around it, on the nearest side.
        const against = -(s.vx * nx + s.vy * ny) * STEP_MS;
        if (against > 0) {
            const side = s.vx * -ny + s.vy * nx < 0 ? -1 : 1, round = moveContinuous(s, -ny * side, nx * side, Math.min(out, against) * SLIDE, canCross);
            s.x = round.x; s.y = round.y;
        }
    }
    return s;
}

/** The shot a move just let go: where it starts, its speed in units per ms and how long it flies before a wall or its range ends it. */
function shotOf(s, T, canCross) {
    const move = SWINGS[s.move], bow = move.kind === "ranged", power = s.move === SHOT ? s.power : 1, a = s.aim * Math.PI / 1024, dx = -Math.sin(a), dy = -Math.cos(a);
    const speed = move.shot * (s.move === SHOT ? 0.55 + 0.45 * power : 1) * 0.128;
    const range = ((bow && s.style === STYLE.BOW && kitOf(s, T).range) || RANGE) * (0.45 + 0.55 * power) * 128;
    return { x: s.x, y: s.y, vx: dx * speed, vy: dy * speed, power, ms: Math.round(flight(s, dx, dy, range, canCross) / speed) };
}
/** How far something flies from `from` before it no longer goes straight on. `dx`, `dy` is a direction of length 1. */
function flight(from, dx, dy, range, canCross) {
    const off = (d) => { const p = moveContinuous(from, dx, dy, d, canCross); return Math.hypot(p.x - from.x - dx * d, p.y - from.y - dy * d); };
    if (off(range) < 4) return range;
    let low = 0, high = range;
    for (let i = 0; i < 9; i++) { const mid = (low + high) / 2; if (off(mid) < 4) low = mid; else high = mid; }
    return low;
}
/** Where a spell cast at a spot goes off. */
function spotOf(s) { const a = s.aim * Math.PI / 1024; return { x: s.x - Math.sin(a) * s.far, y: s.y - Math.cos(a) * s.far }; }

/** Whether a blow at `from` going in `face` reaches a body of radius `r` at `to`. Reach in tiles, arc in degrees. */
function reaches(from, face, reach, arc, to, r) {
    const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy);
    if (d - r > reach * 128) return false;
    if (arc >= 360 || d <= r + 20) return true;
    const width = Math.asin(Math.min(1, r / d)) * 1024 / Math.PI;
    return Math.abs(turnTo(face, facing(dx, dy))) <= arc / 360 * 1024 + width;
}

module.exports = { STEP_MS, MAX_AHEAD_MS, TUNING, FLAG, STYLE, SWINGS, SPIN, SHOT, PIERCE, BOLT, BLOOD, ICE, FIRE, SPIN_COST, FOOD, BODY, CAST_RANGE, start, kitOf, pace, shotOf, flight, spotOf, pack, unpack, facing, turnTo, rolling, safe, step, travel, reaches };

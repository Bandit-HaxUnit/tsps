"use strict";

/**
 * What can hurt somebody who only walks here. A snare or a row of stakes can be seen, and can be disarmed; whoever steps on one hears it
 * click, and has two ticks to step off again. Archers sit where nobody can climb, over the passes in the peaks and in the outskirts: first
 * there is a glint, then a red line to where you were, and only then the shot. The first one in a while is only a word of warning.
 */
const S = require("./Shared.Faelwyn");
const E = require("./Effects.Faelwyn");
const Respect = require("./Respect.Faelwyn");
const Truce = require("./Truce.Faelwyn");
const { traps: TRAPS } = S.PLACE, RESET = 60, EVERY = [16, 26], GLINT = 3, RANGE = 9, SAFE = 50;
const SNARE = [4, 9], STAKES = [9, 16], SHOT = [9, 16];
const minds = new WeakMap(), mind = (p) => { if (!minds.has(p)) minds.set(p, { off: new Map(), next: 0, warned: false }); return minds.get(p); }; let clock = 0;
function step(player, at) {
  const m = mind(player), trap = TRAPS.find(([, x, y]) => x === at[0] && y === at[1]); if (!trap || (m.off.get(trap) ?? 0) > clock) return; m.off.set(trap, clock + RESET);
  const [kind] = trap, here = S.at(at[0], at[1]); player.sendMessage("Click. (Get off it!)"); E.graphic([player], "mark", here); E.sound([player], 2388);
  E.later(2, () => { if (!E.alive(player) || !S.isHere(player)) return; if (E.apart(player.getLocation(), here) > 0) { player.sendMessage(kind === "snare" ? "Behind you a loop of wire jumps up, and closes on nothing." : "Behind you a row of stakes comes up through the leaves."); return; }
    E.graphic([player], "thorns", here); E.hurt(player, E.roll(kind === "snare" ? SNARE : STAKES)); if (kind === "snare") { player.getMovementQueue().reset(); player.sendMessage("The wire has you by the ankle. It takes you a moment to get out of it."); } else player.sendMessage("Stakes. They have been sharpened very recently."); });
}
function disarm(event) {
  const kind = ["snare", "spikes"].find((k) => S.ours(event, k)); if (!kind) return false; const { player } = event, l = S.local(event.object?.getLocation?.() ?? event.location ?? player.getLocation()), trap = TRAPS.find(([, x, y]) => x === l?.[0] && y === l?.[1]); if (!trap) return true; const m = mind(player);
  if ((m.off.get(trap) ?? 0) > clock) { player.sendMessage("It has been sprung already. Somebody will be along to set it again."); return true; } m.off.set(trap, clock + RESET * 3); player.performAnimation(new (S.core().Animation)(827)); player.sendMessage("You put a stick through it. It bites the stick."); disarmed(player); return true;
}
let disarmed = () => {}; const onDisarm = (listener) => { disarmed = listener; };
/** Where an archer could sit: high, near, and out of reach. */
function perch(at) { const { RegionManager } = S.core(); for (let k = 0; k < 24; k++) { const t = E.beside(at, S.random(-RANGE, RANGE), S.random(3, RANGE) * S.pick([-1, 1])), l = S.local(t); if (l && RegionManager.blocked(t, null)) return t; } return null; }
const wild = ([x, y]) => y > 133 || y < 48 && (x < 84 || x > 108);
function snipe(player, at) {
  const m = mind(player); if (clock < m.next) return; m.next = clock + S.random(...EVERY); if (Truce.active() && !Respect.hunted(player) || player.getCombat().getAttacker()) return; if (Math.max(...Object.keys(S.SIDES).map((side) => Respect.level(player, side))) >= SAFE && !Respect.hunted(player)) return;
  const from = perch(player.getLocation()); if (!from) return; const near = E.around(player.getLocation(), 14), to = S.at(...at), first = !m.warned; m.warned = true;
  E.graphic(near, "glint", from, { height: 60 }); const dx = to.getX() - from.getX(), dy = to.getY() - from.getY(), d = Math.max(Math.abs(dx), Math.abs(dy)); for (let k = 1; k < d; k++) E.graphic(near, "aim", E.beside(from, Math.round(dx * k / d), Math.round(dy * k / d))); E.graphic(near, "mark", to);
  player.sendMessage(first ? "Something glints, up there. Somebody has an arrow on you. (Move, now!)" : "A glint, up there. (Move!)");
  E.later(GLINT, () => { E.graphic(near, "arrows", to); if (!E.alive(player) || !S.isHere(player)) return; if (E.apart(player.getLocation(), to) > 0) { if (first) player.sendMessage("The arrow stands in the ground exactly where you were. You have the feeling that it was meant politely."); return; } E.hurt(player, first ? 3 : E.roll(SHOT)); });
}
function tick() {
  clock++; for (const p of S.everybody()) { if (S.watching(p) || !E.alive(p) || p.getLocation().getZ() !== 0) continue; const at = S.local(p.getLocation()); step(p, at); if (wild(at)) snipe(p, at); }
}
function register(api) { for (const label of ["Snare", "Spring stakes"]) api.onObjectInteraction(label, { Disarm: disarm }); }
module.exports = { TRAPS, GLINT, wild, step, disarm, onDisarm, snipe, tick, register };

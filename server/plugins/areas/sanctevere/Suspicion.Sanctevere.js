"use strict";

/**
 * What the city thinks of somebody, from 0 to 100, kept with the player.
 *   it rises   when they ask what nobody asks, or are seen where they shouldn't be. Seen: by a Keeper or a knight who has them in
 *              view. The first time in a place is only a word in their ear
 *   from 20    whoever sees them turns to look; from 45 a knight walks after them; from 80 knights run, and don't stop until it is
 *              under 60 again. Caught, they wake in a cell, with everything they had
 *   it falls   by itself, by unburdening at a listening box, and faster in a Keeper's hood and mantle, in which nobody but a knight
 *              close by looks twice
 * It is only ever about somebody who is in Sanctevere itself, and it starts at nothing: whoever only walks through never sees it.
 */
const S = require("./Shared.Sanctevere");
const E = require("./Effects.Sanctevere");
const Banner = require("./Banner.Sanctevere");
const Story = require("./Story.Sanctevere");

const KEY = "sanctevere.suspicion", WATCHED = 20, FOLLOWED = 45, HUNTED = 80, LET_GO = 60, FULL = 100, AFTER_CELL = 25;
const SIGHT = 9, CLOSE = 2, WARNING = 10, SEEN = 4, QUIET = 40, FALLS = 8, UNBURDENED = 40, AGAIN = 500, REST = 5000, CATCH = 2, HOOD = 50740, MANTLE = 50741;
/** Where nobody but the clergy goes: what it is called, and its tiles. */
const PLACES = {
  barracks: ["the knights' barracks", [[48, 84, 57, 98]]], garden: ["the Hierarch's garden", [[138, 108, 145, 146]]], palace: ["the Hierarch's house", [[107, 97, 118, 109], [110, 129, 118, 141]]],
  sacristy: ["the sacristy", [[80, 130, 87, 138]]], choir: ["the choir, beyond the rail", [[88, 129, 104, 139]]],
};
const memory = new WeakMap(), mind = (player) => { if (!memory.has(player)) memory.set(player, { warned: {}, seen: 0, last: -QUIET, hunted: false, touch: 0, heard: -AGAIN, why: "" }); return memory.get(player); };
let clock = 0;
/** Everybody who looks: { npc, kind: "knight" or "keeper", home: [x, y], after: the player they are walking after }. */
const eyes = [];
const inside = ([x, y], [x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const CITY = [46, 48, 146, 152];
/** The key of the forbidden place a tile of the map is in, or null. */
const placeAt = (tile) => (tile ? Object.keys(PLACES).find((key) => PLACES[key][1].some((r) => inside(tile, r))) ?? null : null);
const wears = (player, slot, id) => player.getEquipment?.()?.getItems?.()?.[slot]?.getId?.() === id;
const worn = (player, id) => (player.getEquipment?.()?.getItems?.() ?? []).some((item) => item?.getId?.() === id);
const disguised = (player) => wears(player, 0, HOOD) && wears(player, 1, MANTLE);
/** Whoever has shown the city the truth, or sits at the head of it, isn't suspected of anything. */
const exempt = (player) => ["expose", "seat"].includes(Story.of(player).last);
/** How much it is now. What was left when somebody went away has been wearing off since. */
function level(player) { const had = player.getAttribute(KEY); return had?.level ?? 0; }
function set(player, value) { const now = Math.max(0, Math.min(FULL, value)), m = mind(player); player.setAttribute(KEY, { level: now, at: Date.now() }); if (now >= HUNTED) { if (!m.hunted) starts(player); m.hunted = true; } else if (now < LET_GO) m.hunted = false; return now; }
const counts = (player) => S.isOutdoors(player) && !S.watching(player) && !exempt(player);
/** Raises it, and says why. Nothing happens outside Sanctevere, or to somebody who has nothing more to fear. */
function add(player, amount, why) {
  if (amount <= 0 || !counts(player)) return level(player); const m = mind(player), was = stage(player), by = disguised(player) ? Math.ceil(amount / 2) : amount; m.last = clock; m.why = why;
  const now = set(player, level(player) + by); if (stage(player) !== was) tells(player); return now;
}
const lower = (player, amount) => set(player, level(player) - amount);
const stage = (player) => { const n = level(player); return mind(player).hunted ? "hunted" : n >= FOLLOWED ? "followed" : n >= WATCHED ? "watched" : "calm"; };
const WORDS = { calm: "Nobody minds you", watched: "They are watching you", followed: "You are being followed", hunted: "RUN" };
const TELLS = { watched: "Heads turn as you go by, and turn back a little too late.", followed: "Behind you there is the sound of somebody in armour, trying to walk quietly.", hunted: "'You there! In the name of the Ring, stand still!' (Get out of their sight, or out of the city. If they catch you, you will lose nothing but your way.)" };
const tells = (player) => { const said = TELLS[stage(player)]; if (said) Story.tell(player, said); };
const starts = (player) => { mind(player).touch = 0; mind(player).lost = 0; };

// ---------------------------------------------------------------- who sees what
const apart = (npc, player) => E.apart(npc.getLocation(), player.getLocation());
const sees = (eye, player) => eye.npc?.isRegistered?.() !== false && apart(eye.npc, player) <= SIGHT && S.core().RegionManager.canProjectileAttack(eye.npc, eye.npc.getLocation(), player.getLocation());
/** Who can see somebody, nearest first. In a Keeper's clothes only a knight right beside them looks twice. */
function witnesses(player) { const hidden = disguised(player); return eyes.filter((eye) => sees(eye, player) && (!hidden || (eye.kind === "knight" && apart(eye.npc, player) <= CLOSE))).sort((a, b) => apart(a.npc, player) - apart(b.npc, player)); }
const POLITE = ["This part isn't open, I'm afraid.", "Are you lost? The way out is behind you.", "Not in here, friend."];
function trespass(player, key, seen) {
  const m = mind(player); m.seen++; const [name] = PLACES[key];
  if (!m.warned[key]) { m.warned[key] = true; m.grace = clock + WARNING; seen[0].npc.setPositionToFace(player.getLocation()); seen[0].npc.forceChat(S.pick(POLITE)); player.sendMessage(`You have been seen in ${name}. Nobody minds, the first time, if you leave now.`); return; }
  if (clock < (m.grace ?? 0)) return; if (clock % 2 === 0) add(player, SEEN, `You have been seen in ${name}`);
}

// ---------------------------------------------------------------- the knights
const walk = (npc, x, y) => { const { PathFinder } = S.core(); PathFinder.calculateWalkRoute(npc, x, y, true); };
function call(player, amount) {
  const mine = eyes.filter((eye) => eye.after === player); while (mine.length > amount) dismiss(mine.pop());
  if (mine.length < amount) for (const eye of eyes.filter((e) => e.kind === "knight" && !e.after && !e.post && e.npc.isRegistered?.() !== false && apart(e.npc, player) <= 60).sort((a, b) => apart(a.npc, player) - apart(b.npc, player)).slice(0, amount - mine.length)) { eye.after = player; eye.npc.setScriptedMovement(true); mine.push(eye); }
  return mine;
}
/** A knight who has lost interest walks back to where they stood. */
function dismiss(eye) { eye.after = null; eye.home && (eye.returning = clock + 70); const run = eye.npc.getMovementQueue(); run.setScriptedRun(false); run.reset(); eye.npc.setPositionToFace(null); }
function goHome(eye) {
  const l = S.local(eye.npc.getLocation()), [x, y] = eye.home; if (l && Math.max(Math.abs(l[0] - x), Math.abs(l[1] - y)) <= 1) { eye.returning = 0; eye.npc.setScriptedMovement(false); return; }
  if (clock > eye.returning) { eye.npc.moveTo(S.at(x, y)); return; } if (clock % 5 === 0 || eye.npc.getMovementQueue().size?.() === 0) { const to = S.at(x, y); walk(eye.npc, to.getX(), to.getY()); }
}
const SHOUTS = ["Stand still!", "There!", "Round the other side!", "In the name of the Ring!"];
function pursue(player, eye, k, hunted) {
  const { npc } = eye, at = player.getLocation(), gap = apart(npc, player), queue = npc.getMovementQueue(); queue.setScriptedRun(hunted && clock % 4 !== 3);
  if (!hunted) { if (gap <= 3) { queue.reset(); npc.setPositionToFace(at); } else if (clock % 2 === 0) walk(npc, at.getX(), at.getY()); return false; }
  if (gap <= 1) { npc.setPositionToFace(at); return true; } if (clock % 2 === k % 2 || gap <= 3) walk(npc, at.getX(), at.getY()); if (clock % 9 === k * 3) npc.forceChat(S.pick(SHOUTS)); return false;
}
let jail = () => {};
const setJail = (action) => { jail = action; };
function caught(player) { for (const eye of eyes) if (eye.after === player) dismiss(eye); const m = mind(player); m.hunted = false; m.touch = 0; m.warned = {}; m.last = clock; set(player, AFTER_CELL); jail(player); }

// ---------------------------------------------------------------- what is shown, and what goes on all the time
const BARS = 25, COLOUR = { calm: "9fd8a0", watched: "ffe27a", followed: "ffab4a", hunted: "ff5a4a" };
function lines(player, key, seen) {
  const n = Math.round(level(player)), now = stage(player), full = Math.round(BARS * n / FULL); if (!n && !key) return null;
  const why = key ? disguised(player) ? `In ${PLACES[key][0]}, dressed for it. Keep away from knights.` : seen.length ? `Seen in ${PLACES[key][0]}. Leave!` : `In ${PLACES[key][0]}. Nobody can see you.` : now === "hunted" ? "Get out of their sight, or out of the city." : clock - mind(player).last < QUIET && mind(player).why ? mind(player).why : "It wears off; a listening box helps.";
  return [`Suspicion  <col=${COLOUR[now]}>${"|".repeat(full)}</col><col=6a6a6a>${"|".repeat(BARS - full)}</col>`, key ? why : `<col=${COLOUR[now]}>${WORDS[now]}.</col> ${why}`];
}
function watch(player) {
  const m = mind(player), tile = S.local(player.getLocation()), key = placeAt(tile), seen = level(player) > 0 || key ? witnesses(player) : [], safe = key && disguised(player) && !seen.length;
  if (key && seen.length && !safe) trespass(player, key, seen); else if (level(player) > 0 && clock - m.last > QUIET && clock % (disguised(player) ? FALLS / 2 : FALLS) === 0 && !(m.hunted && seen.length)) lower(player, 1);
  const now = stage(player), outside = !inside(tile, CITY);
  if (now !== "calm" && clock % 3 === 0) for (const eye of seen.slice(0, 4)) if (!eye.after) eye.npc.setPositionToFace(player.getLocation());
  if (now === "hunted" && !outside) {
    const after = call(player, 3), near = after.map((eye, k) => pursue(player, eye, k, true)).some(Boolean); m.touch = near ? m.touch + 1 : 0; if (m.touch >= CATCH) { caught(player); return; }
    m.lost = after.some((eye) => sees(eye, player)) ? 0 : (m.lost ?? 0) + 1; if (m.lost > 12 && clock % 2 === 0) { m.last = -QUIET; lower(player, 1); }
  } else { const after = call(player, now === "followed" && !outside && !disguised(player) ? 1 : 0); after.forEach((eye, k) => pursue(player, eye, k, false)); if (outside && m.hunted && clock % 2 === 0) lower(player, 1); }
  Banner.show(player, lines(player, key, seen));
}
function tick() {
  clock++;
  for (const eye of eyes) if (eye.after && (eye.after.isRegistered?.() === false || !counts(eye.after))) dismiss(eye); else if (!eye.after && eye.returning) goHome(eye);
  for (const player of S.present()) { if (counts(player)) watch(player); else if (memory.has(player)) Banner.show(player, null); }
}
/** At a listening box. Whoever is behind the curtain only listens; but they do that very well. */
function unburden(player) {
  const m = mind(player), n = level(player); if (m.hunted) return "hunted"; if (!n) return "nothing"; if (clock - m.heard < AGAIN) return "again";
  m.heard = clock; m.why = ""; m.last = -QUIET; lower(player, UNBURDENED); return "heard";
}
/** What was left when somebody logged out has worn off by itself since, a point every five seconds. */
function back({ player }) { const had = player.getAttribute(KEY); if (had?.level) set(player, had.level - Math.floor(Math.max(0, Date.now() - (had.at ?? 0)) / REST)); }
function register(api) {
  api.persistAttribute(KEY, null); api.registerCustomInterface(Banner.definition()); api.onPlayerLogin(back);
  api.registerCommand("suspicion", ({ player, parts }) => { const n = Number(parts?.[1]); if (parts?.[1] !== undefined && Number.isFinite(n) && player.getRights() !== S.core().PlayerRights.NONE) { mind(player).last = clock; set(player, n); } player.sendMessage(`Suspicion in Sanctevere: ${Math.round(level(player))} of 100. ${WORDS[stage(player)]}.`); return true; }, api.core.PlayerRights.NONE, "How much Sanctevere suspects you");
}
module.exports = { worn, KEY, WATCHED, FOLLOWED, HUNTED, LET_GO, AGAIN, QUIET, PLACES, HOOD, MANTLE, eyes, placeAt, disguised, exempt, level, set, add, lower, stage, witnesses, unburden, caught, setJail, lines, watch, tick, back, register, mind, clock: () => clock };

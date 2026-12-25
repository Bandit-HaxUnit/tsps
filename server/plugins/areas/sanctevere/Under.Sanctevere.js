"use strict";

/**
 * Under the cathedral: five rooms, each with a door that wants something, and a cell.
 *   crypts       light the seven tombs in the order in which they reigned. A wrong one puts all of them out
 *   bones        the Listeners are blind. Walk, keep off the bones and two steps away from them, and bring the key out of the dish
 *   cells        turnkeys go round with lanterns. Keep out of the light, or in a nook, and take the keys off the hook
 *   works        three valves, one gauge, and a red line at seven
 *   laboratory   four jars into the alembic, in the order somebody wrote down in three places
 * What is solved stays solved, and then the listening box on the left goes straight down to the last door. Doors open from their
 * far side, the way up is always open, nothing in the rooms can kill, and whoever is caught wakes in a cell with a loose wall.
 */
const S = require("./Shared.Sanctevere");
const E = require("./Effects.Sanctevere");
const Story = require("./Story.Sanctevere");
const Suspicion = require("./Suspicion.Sanctevere");

const { rooms: ROOMS, doors: DOORS, tombs: TOMBS, strewn: STREWN, listeners: LISTENERS, dish: DISH, turnkeys: TURNKEYS, nooks: NOOKS, valves: VALVES, jars: JARS } = S.PLACE.under;
const WAY = { in: [33, 6], out: [82, 135], box: [82, 119], landing: [57, 24], cell: [27, 57], jetty: [36, 71], cells: [20, 30], bones: [11, 23] };
const at = (x, y) => S.inside("under", x, y), here = (player) => S.within(player.getLocation(), S.ROOMS.under);
const inBox = ([x, y], [x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1, near = ([x, y], [a, b], r = 1) => Math.abs(x - a) <= r && Math.abs(y - b) <= r;
const roomOf = (player) => { const l = here(player); return l ? Object.keys(ROOMS).find((name) => inBox(l, ROOMS[name])) ?? null : null; };
const people = (name) => S.present((p) => E.alive(p) && !p.getPrivateArea?.() && roomOf(p) === name);
const memory = new WeakMap();                                  // what is only remembered while somebody is about
const mind = (player) => { if (!memory.has(player)) memory.set(player, { gauge: 0, poured: [], jar: null, stone: S.random(0, 3) }); return memory.get(player); };
const box = (player, ...texts) => S.say(player, texts.map((text) => ["box", text])), note = (player, text) => Story.tell(player, text);
function go(player, location, said) { player.getCombat().reset(); player.getMovementQueue().reset(); player.moveTo(location); if (said) player.sendMessage(said); }
const reach = (player) => player.performAnimation(new (S.core().Animation)(832)), close = (player) => player.getPacketSender().sendInterfaceRemoval();
const place = (event) => { const l = event.object?.getLocation?.() ?? event.location; return l ? S.within(l, S.ROOMS.under) : null; };
/** A trap hurts, but it leaves somebody on their feet. */
const sting = (player, damage) => E.hurt(player, Math.min(E.roll(damage), Math.max(0, player.getHitpoints() - 8)));
function solve(player, room, said) { if (!Story.open(player, room)) return; E.graphic([player], "mend", player.getLocation()); note(player, said); }
const shown = new Map();
/** Shows a piece in place of another: for everybody, since the room is everybody's. */
function stand(name, x, y, rot = 0) {
  const key = `${x},${y}`, { GameObject, ObjectManager } = S.core(), was = shown.get(key); if (was?.name === name || (!was && name === "tomb")) return;
  const next = new GameObject(S.LOC[name], at(x, y), 10, rot, null), old = was?.object ?? ObjectManager.findStaticObject?.(at(x, y), S.LOC.tomb);
  if (old) ObjectManager.replaceInPlace(old, next); else ObjectManager.register(next, true); shown.set(key, { name, object: next });
}

// ---------------------------------------------------------------- the doors
const HINTS = {
  crypts: "Seven small flames are cut into the door, one after another, and under them: 'AS THEY FOLLOWED, SO LET THEM SHINE.' Each of the seven tombs has a pair of lamps.",
  bones: "There is a keyhole under the carved bone. It would take a thin, white, knobbly sort of key.",
  cells: "Iron, and locked. The turnkeys must hang their keys up somewhere while they eat.",
  works: "Two brass wheels, one in another, and something pushing at them from the other side. A pipe runs from the door to the great gauge. A red line has been drawn on its glass, at seven.",
  laboratory: "The gold ring on the door is hollow, and dry. A glass pipe goes from it to the alembic.",
};
let clock = 0;
function door(event) {
  const t = place(event); if (!t) return false;
  const name = Object.keys(DOORS).find((key) => { const [piece, x, y] = DOORS[key]; return S.ours(event, piece) && Math.abs(t[0] - x) <= 2 && Math.abs(t[1] - y) <= 2; }); if (!name) return false;
  const { player } = event, [, , , , before, beyond] = DOORS[name], l = here(player); if (!l) return false;
  if (name === "chapel") { module.exports.chapel(player); return true; }
  if (Math.hypot(l[0] - beyond[0], l[1] - beyond[1]) < Math.hypot(l[0] - before[0], l[1] - before[1])) { go(player, at(...before)); return true; }
  if (Story.opened(player, name)) go(player, at(...beyond)); else box(player, HINTS[name]); return true;
}

// ---------------------------------------------------------------- one: the crypts
const NAMES = [["ANSELIN", "the First", "He laid the first stone."], ["MERRIN", "second of the line", "She raised the wall."], ["CORVIN", "third of the line", "He dug the wells."], ["ISOLDE", "fourth of the line", "She turned back the northern kings with a loaf of bread."], ["BERENGAR", "fifth of the line", "He hung the bells."], ["YSMAY", "sixth of the line", "She opened the House of Rest."], ["ALARIC", "seventh of the line", "He built the roof, and asked for no windows below."]];
const HINT = ["Whoever laid the first stone went first.", "The wall came before the wells, and the wells before the bread.", "The bells came after the bread. Rest came after the bells, and the roof last of all."];
const lit = [], flames = () => TOMBS.forEach(([x, y, k]) => stand(lit.includes(k) ? "tomb_lit" : "tomb", x, y));
const tombAt = (event) => { const t = (S.ours(event, "tomb") || S.ours(event, "tomb_lit")) && place(event); return t ? TOMBS.find(([x, y]) => near(t, [x, y])) ?? null : null; };
function readTomb(event) { const tomb = tombAt(event); if (!tomb) return false; const [name, , did] = NAMES[tomb[2]]; box(event.player, `'${name}. ${did} Asleep in the light.' ${S.pick(HINT)}`); return true; }
function searchTomb(event) {
  if (!tombAt(event)) return false; const { player } = event;
  S.say(player, [["box", "You put your shoulder to the lid. It doesn't move. You feel along the edge for the join, all the way round, and there isn't one."], ["box", "It isn't a lid. It is one block of stone, carved to look like a box. There has never been anybody in it."]], () => Story.learn(player, "tombs")); return true;
}
function lightTomb(event) {
  const tomb = tombAt(event); if (!tomb) return false; const { player } = event, all = people("crypts"), [x, y, k] = tomb; if (lit.includes(k)) { player.sendMessage("Its lamps are burning."); return true; }
  reach(player); if (k !== lit.length) { lit.length = 0; flames(); for (const p of all) { E.graphic([p], "shadow", at(x, y)); p.sendMessage("The lamps catch, and a cold breath goes along the floor. All of the lamps in the room go out."); } return true; }
  lit.push(k); flames(); E.graphic(all, "flare", at(x, y)); if (lit.length < TOMBS.length) { for (const p of all) p.sendMessage(`The lamps burn up tall and still. ${lit.length} of seven.`); return true; }
  for (const p of all) solve(p, "crypts", "The seventh pair of lamps burns up. In the western wall seven small flames answer them, and the door comes open."); return true;
}
const quietCrypts = () => { if (lit.length && !people("crypts").length) { lit.length = 0; flames(); } };

// ---------------------------------------------------------------- two: the bones, and who listens there
const BONES = new Set(STREWN.map(String)), walkers = [];
const walk = (npc, [x, y]) => { const to = at(x, y); S.core().PathFinder.calculateWalkRoute(npc, to.getX(), to.getY(), true); };
/** Somebody who goes round and round: the way they are looking is the way to the next corner. */
function round(key, loop, kind) {
  const w = { key, loop, kind, next: 1, npc: null, due: 0, ahead: [0, 0] };
  w.wake = () => { const l = at(...loop[0]); w.next = 1; w.npc = S.api().spawnNpc({ id: S.NPC[`sv_${key}`], x: l.getX(), y: l.getY(), z: 0, wanderRadius: 0 }); if (w.npc) { w.npc.__skipDefaultRespawn = true; w.npc.setScriptedMovement(true); } }; w.wake(); walkers.push(w);
}
const lives = (npc) => Boolean(npc) && npc.isRegistered?.() !== false && npc.getHitpoints() > 0;
function rounds() {
  for (const w of walkers) {
    if (!lives(w.npc)) { w.due ||= clock + 60; if (clock >= w.due) { w.due = 0; w.wake(); } continue; }
    const fighting = Boolean(w.npc.getCombat().getTarget()); w.npc.setScriptedMovement(!fighting); if (fighting) continue;
    const l = S.within(w.npc.getLocation(), S.ROOMS.under); if (!l) continue; if (near(l, w.loop[w.next], 0)) w.next = (w.next + 1) % w.loop.length;
    const to = w.loop[w.next]; w.ahead = [Math.sign(to[0] - l[0]), Math.sign(to[1] - l[1])]; if (w.kind === "listener" ? clock % 2 === 0 : clock % 3 !== 0) walk(w.npc, [l[0] + w.ahead[0], l[1] + w.ahead[1]]);
  }
}
function bones() {
  for (const p of people("bones")) {
    const m = mind(p), l = here(p), moved = m.at ? Math.max(Math.abs(m.at[0] - l[0]), Math.abs(m.at[1] - l[1])) : 0; m.at = l; if (!m.told) { m.told = true; note(p, "Tall grey shapes are walking up and down between the bones. They have no eyes. One of them stops, and turns its head, and listens. (Walk, don't run; keep off the bones, and more than a step away from them)"); }
    if (moved > 3 || (m.deaf ?? 0) > clock) continue; const close_ = walkers.filter((w) => w.kind === "listener" && lives(w.npc) && !w.npc.getCombat().getTarget()).map((w) => [w, E.apart(w.npc.getLocation(), p.getLocation())]).sort((a, b) => a[1] - b[1])[0]; if (!close_) continue;
    const loud = moved === 2 ? "Your running feet" : moved && BONES.has(String(l)) ? "A bone goes under your heel like a dry stick" : null, [w, gap] = close_; if (!(gap <= 1 || (loud && gap <= 9))) continue;
    m.deaf = clock + 6; w.npc.setPositionToFace(p.getLocation()); w.npc.forceChat("...there."); E.pose(w.npc, "listener", "slam"); E.graphic([p], "shadow", p.getLocation()); sting(p, [6, 11]); go(p, at(20, 10), loud ? `${loud}. It is beside you before you have heard it move, and it puts you back where you came in, quite gently.` : "It has heard you breathe. It picks you up, and puts you back where you came in, quite gently."); m.at = null;
  }
}
function dish(event) {
  if (!S.ours(event, "singlebowl") || !place(event)) return false; const { player } = event; if (Story.opened(player, "bones")) { player.sendMessage("The dish is empty. You have the key."); return true; }
  reach(player); solve(player, "bones", "You lift the bone out of the dish without a sound. One end of it has been cut into a key. (The bone door is in the north wall)"); return true;
}

// ---------------------------------------------------------------- three: the cells
/** The tiles a turnkey's lantern falls on: one before them, then three across, twice. */
function light(w) { const l = S.within(w.npc.getLocation(), S.ROOMS.under), [dx, dy] = w.ahead; if (!l || (!dx && !dy)) return []; const out = [[l[0], l[1]], [l[0] + dx, l[1] + dy]]; for (const k of [2, 3]) for (const s of [-1, 0, 1]) out.push([l[0] + dx * k + (dx ? 0 : s), l[1] + dy * k + (dx ? s : 0)]); return out.filter((t) => inBox(t, ROOMS.cells) && !S.core().RegionManager.blocked(at(...t), null)); }
function cells() {
  const all = people("cells"); if (!all.length) return;
  for (const w of walkers) {
    if (w.kind !== "turnkey" || !lives(w.npc)) continue; const tiles = light(w); if (clock % 2 === 0) for (const t of tiles) E.graphic(all, "seen", at(...t));
    for (const p of all) {
      const l = here(p), m = mind(p); if (!m.cells) { m.cells = true; note(p, "Two turnkeys go up and down between the cells, each behind the light of a lantern. (Keep out of the light. In the nooks in the walls it doesn't reach you)"); }
      if (Story.of(p).last || NOOKS.some((n) => near(l, n, 0)) || !tiles.some((t) => near(l, t, 0))) continue; w.npc.setPositionToFace(p.getLocation()); w.npc.forceChat("You're out of bed!"); jail(p); break;
    }
  }
}
function hook(event) {
  if (!S.ours(event, "keyhook")) return false; const { player } = event; if (Story.opened(player, "cells")) { player.sendMessage("The turnkeys haven't noticed yet that they're one key short."); return true; }
  reach(player); solve(player, "cells", "You take one key off the ring, and hold the rest so that they don't ring. (The iron door is in the east wall)"); return true;
}
const TOBIAS = () => ({ id: S.NPC.sv_tobias, name: "Tobias" });
function tobias(player) {
  const s = Story.of(player); if (s.last || !s.gone.includes("tobias")) return false;
  if (Story.knows(player, "cells")) { S.say(player, [[TOBIAS(), "Still here! Go ON. And tell Wren it's forty-two. She was right. Tell her that."]]); return true; }
  S.say(player, [[TOBIAS(), "You! I know you, you sat on my... How long's it been? They told me I'd be home for supper."], ["player", "Everybody says that you never existed."], [TOBIAS(), "...Everybody? Jessamy? *He sits down.* Well. That's what I'd have said too, isn't it? I did say it. There was a lady with a red shawl."], [TOBIAS(), "They come once a week, with a list. You go through the iron door on your own two feet, and they're ever so kind to you. Nobody's come back."],
    ["player", "I'll get you out."], [TOBIAS(), "Not now! They count us, every bell. If there's one short, they'll take the rest straight down. You go and find whoever's at the bottom of it. Then come back for ALL of us."], [TOBIAS(), "And mind Hob, up in the tower. I told them he isn't deaf. I didn't mean to. They're very easy to talk to."]], () => { Story.learn(player, "cells"); Story.vanish(player, "hob"); }); return true;
}
function look(event) {
  if (!S.ours(event, "barsdoor")) return false; const { player } = event, t = place(event); if (t && t[0] < 10 && t[1] < 42 && tobias(player)) return true;
  box(player, Story.of(player).last === "expose" ? "The door is open, and so is the one next to it, and the straw has been swept out." : S.pick(["Somebody is lying with their face to the wall. 'I'm not tired,' they say. 'I'm not tired. I'm not tired.'", "An old man is folding his blanket. He has folded it very small. 'It's my turn on Friday,' he says. 'They've promised that it doesn't hurt.'", "Nobody. The straw is still warm."])); return true;
}
const bars = (event) => { if (!S.ours(event, "barsdoor")) return false; box(event.player, "Locked, and there's a bell on it. If you open this one now, all of them will pay for it. It has to be finished at the other end."); return true; };
function captive({ player, npcId, npc }) { const id = npcId ?? npc?.getId(); if (id === S.NPC.sv_prisoner) box(player, S.pick(["'Is it Friday?'", "'I only asked where my brother was.'", "'They have been very kind,' she says, and she goes on saying it."])); else return false; return true; }

// ---------------------------------------------------------------- four: the works
const GIVES = [5, 3, -4], LINE = 7, FULL = 12;
function valve(event, read = false) {
  if (!S.ours(event, "valve")) return false; const t = place(event), k = t ? VALVES.findIndex((v) => near(t, v)) : -1; if (k < 0) return false; const { player } = event, m = mind(player), gives = GIVES[k];
  if (read) { box(player, gives > 0 ? `There is a small brass '${gives}' on the wheel, and an arrow, pointing at the gauge.` : `There is a small brass '${-gives}' on the wheel, and an arrow, pointing away from the gauge.`); return true; }
  if (Story.opened(player, "works")) { player.sendMessage("The door is open. Best to leave it as it is."); return true; } if ((m.rest ?? 0) > clock) return true; m.rest = clock + 2; reach(player);
  if (m.gauge + gives < 0) { player.sendMessage("The pipe gurgles. There isn't enough in the glass to let out."); return true; } m.gauge += gives;
  if (m.gauge > FULL) { m.gauge = 0; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) E.graphic([player], "steam", E.beside(player.getLocation(), dx, dy)); sting(player, [8, 14]); player.sendMessage("The needle hits the top, and the whole room shrieks. Steam comes out of every joint. The gauge falls back to nothing."); return true; }
  if (m.gauge === LINE) solve(player, "works", "The needle stops on the red line, and trembles there. In the east wall the two brass wheels begin to turn."); else player.sendMessage(`The needle goes to ${m.gauge}. The red line is at ${LINE}.`); return true;
}
const gauge = (event) => { if (!S.ours(event, "gauge")) return false; const { player } = event; box(player, `The needle stands at ${Story.opened(player, "works") ? LINE : mind(player).gauge}. The red line is at ${LINE}. Above ${FULL} somebody has written: 'NO.'`); return true; };
const empty = (event) => { if (!S.ours(event, "gauge")) return false; if (!Story.opened(event.player, "works")) mind(event.player).gauge = 0; event.player.sendMessage("You open the tap. The needle sinks to nothing."); return true; };
const WORKS = {
  shoes: ["Pairs of shoes, tied by the laces, sorted by size. A card says: 'FOR THE POOR. BY FRIDAY.' You think of the Almoner. You think of a pilgrim, saying that they were just the right size."],
  clothes: ["Folded shirts. On top is a red shawl, washed and pressed. The slip on it says 'TEACHER, 31. NINE DAYS.'"],
  vat: ["It is pale, and it goes round. It gives off a light, and a warmth, the way that somebody does who is asleep beside you. A pipe leads out of it, and down.", "Nobody is hurt here. There isn't a drop of blood. They lie down, and what was in them goes into the glass, and then nobody gets up."],
  frame: ["Padded, and at just the right height to sit down on. The pillow has a gold ring sewn on it. By the head somebody has fixed a little mirror, so that whoever lies here can see the painted ceiling."],
};
const seeWorks = (name) => (event) => { if (!S.ours(event, name) || !place(event)) return false; const { player } = event; S.say(player, WORKS[name].map((text) => ["box", text]), name === "vat" || name === "frame" || name === "clothes" ? () => Story.learn(player, "works") : null); return true; };

// ---------------------------------------------------------------- five: the laboratory
const ORDER = ["salt", "ash", "oil", "silver"], JAR = { salt: "the white salt", ash: "the grey ash", oil: "the gold oil", silver: "the quicksilver" };
const NOTES = { "57,32": "A page in a beautiful old hand. 'First what was wept. It opens them. Nothing takes without it.'", "48,28": "A page. 'What has burned goes in before what burns. I have lost a ceiling to that.'", "51,47": "The lectern. 'The living silver last, always last, when the oil has gone quiet.'", "57,47": "The lectern. 'Four hundred years on the same receipt. Wept, burned, shining, living. It is almost a hymn. Ansgar would like it. A pity.'" };
function jar(event) {
  const kind = Object.keys(JARS).find((k) => S.ours(event, `jar_${k}`)); if (!kind) return false; const { player } = event, m = mind(player); if (Story.opened(player, "laboratory")) { player.sendMessage("There is no need of that any more."); return true; }
  reach(player); m.jar = kind; player.sendMessage(`You take a measure of ${JAR[kind]} in a glass.`); return true;
}
function alembic(event) {
  if (!S.ours(event, "alembic")) return false; const { player } = event, m = mind(player); if (Story.opened(player, "laboratory")) { player.sendMessage("It is humming quietly to itself."); return true; }
  if (!m.jar) { box(player, `${m.poured.length ? `${m.poured.length} of four things are in it.` : "It is empty."} There are four jars along the walls, and it wants all of them. Somebody will have written down in what order.`); return true; }
  reach(player); const kind = m.jar; m.jar = null;
  if (kind !== ORDER[m.poured.length]) { m.poured = []; E.graphic([player], "steam", player.getLocation()); sting(player, [7, 12]); player.sendMessage(`You pour in ${JAR[kind]}. It thinks about it, and then it throws all of it back at you. The glass is empty again.`); return true; }
  m.poured.push(kind); E.graphic([player], "flare", player.getLocation()); if (m.poured.length < ORDER.length) player.sendMessage(`You pour in ${JAR[kind]}. The flame under it turns a little bluer. (${m.poured.length} of four)`);
  else solve(player, "laboratory", "It goes clear, and then it goes gold, and it runs away down the pipe and fills the ring on the last door. (From here there is a stair up to the listening box on the left of the cathedral, and it opens for you now)"); return true;
}
const emptyGlass = (event) => { if (!S.ours(event, "alembic")) return false; const m = mind(event.player); m.poured = []; m.jar = null; event.player.sendMessage("You tip it out."); return true; };
function deep(event, name) {
  const t = place(event); if (!t) return false; const { player } = event;
  if (name === "books") box(player, "'On the Keeping of Faces.' 'On the Weight of a Year.' 'On Bread.' The last is by far the most read."); else if (name === "highaltar") return false;
  else box(player, NOTES[Object.keys(NOTES).find((k) => near(t, k.split(",").map(Number), 2))] ?? "The turnkeys' book. 'Fed. Counted. Fed. Counted. Sang a bit, the candle one. Told him not to. He's got a nice voice.'"); return true;
}
const masks = (event) => { if (!S.ours(event, "maskstand")) return false; const { player } = event; S.say(player, [["box", "A face, in wax. High brow, long nose, very small smile. The one next to it is the same, a little older. And the next one. There is a beard on a hook."], ["box", "On the back of each is a name. OSMUND. IRMELIN. THEODRIC. The last stand has a card on it: 'ANSGAR'S. When he is tired.'"]], () => Story.learn(player, "masks")); return true; };
const column = (event) => { if (!S.ours(event, "column")) return false; box(event.player, "Light, in a glass, as tall as you. When you put your hand on it a hand comes up on the other side. It is only a reflection. You hope."); return true; };
function ledger(event) {
  if (!S.ours(event, "ledger")) return false; const { player } = event;
  S.say(player, [["box", "Two thousand years of names, in one hand. It never changes, that hand. 'Aldric, shepherd. Sixteen days. Aldric's wife. Eleven.'"], ["box", "On the facing page, in the same ink: 'Northern war, averted. Plague, averted. Harvest: good. Nobody hungry this year.' And under it, every year for two thousand years: 'Worth it.'"], ["box", "This year's page has the same list. Under it the hand has written 'Worth it', and then a very small question mark, and then scratched the question mark out."]], () => Story.learn(player, "ledger")); return true;
}

// ---------------------------------------------------------------- the cell
const STONES = ["the first course, by the floor", "the second course", "the third course", "the fourth course"], SCRATCHED = ["'Nearest the floor, friend.'", "'Not the bottom one. The one above it.'", "'Count three from the floor.'", "'As high as your heart. One, two, three, FOUR.'"];
/** Whoever is caught, above or below, wakes here with everything they had. */
function jail(player) { const m = mind(player); m.at = null; go(player, at(...WAY.cell), "You wake up on clean straw. Nobody has taken anything from you. Nobody has told you anything, either. (Somebody has scratched something on the wall)"); m.stone = S.random(0, 3); }
const marks = (event) => { if (!S.ours(event, "cellmarks")) return false; box(event.player, `Names, and rows of days. The longest row is nine. Near the bottom is a different hand: 'THE EAST WALL IS LOOSE. ${SCRATCHED[mind(event.player).stone].slice(1)}`); return true; };
const straw = (event) => { if (!S.ours(event, "strawbed")) return false; const { player } = event; box(player, roomOf(player) === "cell" ? "Under the straw there is a crust, wrapped in a leaf, for whoever comes next." : "It has been slept in."); return true; };
function wall(event) {
  if (!S.ours(event, "loosewall")) return false; const { player } = event, m = mind(player);
  const leave = () => { const out = () => { close(player); go(player, S.at(...WAY.jetty), "You crawl along a drain for a good long while, towards the sound of water, and come out under the western jetty. The gate is round to the south."); };
    if (!Story.opened(player, "bones")) { out(); return; } S.choose(player, ["Follow the drain, towards the water.", out], ["Go the other way, back to the cells.", () => { close(player); go(player, at(...WAY.cells), "You come out behind a loose board, at the end of the cells."); }]); };
  S.choose(player, ...STONES.map((name, k) => [`Push ${name}.`, () => { if (k === m.stone) { leave(); return; } close(player); player.sendMessage("It doesn't give. Outside somebody says 'Hush', kindly."); }])); return true;
}

// ---------------------------------------------------------------- in and out
function crypt(event) {
  if (!S.ours(event, "cryptdoor")) return false; const { player } = event, s = Story.of(player);
  if (!s.key && !s.last) { box(player, "There is a grille across the stair, and a lock on it as big as a loaf. The air that comes up is warm. Somebody has dropped a white petal on the first step."); return true; }
  go(player, at(...WAY.in), "You go down, round and round, until the singing upstairs is only a hum in the wall. It is very clean."); return true;
}
function up(event) {
  if (!S.ours(event, "upstairs")) return false; const { player } = event, t = place(event); if (!t) return module.exports.leave(event);
  if (t[0] > 45) go(player, S.at(...WAY.box), "A panel slides, and you are kneeling in a listening box, with your hands folded. Nobody has noticed."); else go(player, S.at(...WAY.out), "You come up into the sacristy, and into the light."); return true;
}
/** The back of the listening box, from the city. */
function shortcut(player) { if (!Story.opened(player, "laboratory") && !Story.of(player).last) return false; go(player, at(...WAY.landing), "The back of the box slides away. You go down a stair no wider than your shoulders, straight down, to the last door."); return true; }

function spawn() {
  for (const loop of LISTENERS) round("listener", loop, "listener"); for (const loop of TURNKEYS) round("keeper", loop, "turnkey");
  const put = (key, [x, y], sees) => { const l = at(x, y), npc = S.api().spawnNpc({ id: S.NPC[`sv_${key}`], x: l.getX(), y: l.getY(), z: 0, wanderRadius: 0 }); if (npc && sees) npc.setObserverFilter(sees); return npc; };
  const held = (p) => { const s = Story.of(p); return !s.last && s.gone.includes("tobias"); }; put("tobias", [3, 40], held); for (const t of [[3, 46], [21, 39], [21, 44]]) put("prisoner", t, (p) => Story.of(p).last !== "expose");
}
function tick() { clock++; rounds(); bones(); cells(); quietCrypts(); for (const p of S.present()) if (memory.has(p) && !here(p)) memory.delete(p); }
function register(api) {
  Suspicion.setJail(jail); const on = (label, options) => api.onObjectInteraction(label, options);
  for (const label of ["Door of seven flames", "Bone door", "Iron door", "Brass door", "The last door"]) on(label, { Open: (event) => door(event) || module.exports.leave(event) });
  on("Hierarch's tomb", { Read: readTomb, Light: lightTomb, Search: searchTomb }); on("Alms dish", { Take: dish }); on("Key hook", { "Take-key": hook }); on("Cell door", { "Look-through": look, Open: bars });
  on("Valve", { Turn: (event) => valve(event), Read: (event) => valve(event, true) }); on("Great gauge", { Read: gauge, Empty: empty }); on("Shoes", { Search: seeWorks("shoes") }); on("Folded clothes", { Search: seeWorks("clothes") }); on("Vat", { "Look-into": seeWorks("vat") }); on("Padded table", { Search: seeWorks("frame") });
  for (const label of ["Jar of white salt", "Jar of quicksilver", "Jar of gold oil", "Jar of grey ash"]) on(label, { Take: jar }); on("Alembic", { Use: alembic, Empty: emptyGlass }); on("Wax face", { Study: masks }); on("Glass column", { "Look-into": column }); on("Great ledger", { Read: ledger });
  on("Scratched wall", { Read: marks }); on("Straw bed", { Search: straw }); on("Loose stones", { Push: wall }); on("Crypt stair", { "Climb-down": crypt }); on("Way up", { "Climb-up": up });
  api.onNpcInteraction("Prisoner", { "Talk-to": captive });
}
/** Who may go in to Ansgar, and how to leave the rooms of the fights: set by the plugin. */
module.exports = { WAY, ROOMS, DOORS, TOMBS, VALVES, ORDER, GIVES, LINE, walkers, light, at, here, roomOf, people, mind, go, box, jail, tobias, deep, shortcut, spawn, tick, register, clock: () => clock, chapel: () => {}, leave: () => false };

"use strict";

/**
 * ::saltmourntour, a film of the town (areas/tour). The narrator tells it the way the town does, until the end. The upper town
 * is filmed as it is; from the stairs down it plays in a scene of the player's own, where the tide does what the story needs and
 * no real fight is disturbed.
 */
const path = require("path");
const S = require("./Shared.Saltmourn");
const E = require("./Effects.Saltmourn");
const Osric = require("./Osric.Saltmourn");
const PLAN = require("./tide.json");
const Tide = require("./Tide.Saltmourn");
const { createTour } = require("../tour/Tour");
const { NPC } = S;

const ROOMS = [256, 64];                                      // the rooms under the town, in the town's own tiles
const room = (x, y, ...rest) => [ROOMS[0] + x, ROOMS[1] + y, ...rest];
/** The shots, as areas/tour/Tour.js reads them. */
const SHOTS = [
  { name: "harbour", ticks: 11, caption: "Saltmourn. A town of honest people, and one terrible storm.", stand: [56, 88], from: [78, 60, 900], to: [66, 66, 620], look: [58, 92, 250], lookTo: [57, 94, 200], level: true },
  { name: "ferry", ticks: 9, caption: "The ferryman counts everybody twice. It is only a habit.", stand: [56, 89], from: [60, 97, 520], to: [51, 95, 430], look: [55, 83, 150], level: true },
  { name: "wife", ticks: 10, caption: "A hundred and twelve were lost, eleven years ago. The wind, they say, was dreadful.", stand: [88, 121], around: [87, 124], from: [81, 117, 420], to: [95, 117, 340], look: [87, 124, 330], level: true },
  { name: "chapel", ticks: 9, caption: "When the sea took the church, they turned a boat over, and prayed in that.", stand: [75, 129], from: [86, 118, 620], to: [70, 116, 480], look: [74, 134, 260], level: true },
  { name: "light", ticks: 10, caption: "Maren Holt keeps the light. She has not slept since that night. She says it is the gulls.", stand: [141, 91], from: [130, 101, 420], to: [139, 103, 760], look: [143, 84, 560], lookTo: [143, 84, 900], level: true },
  { name: "graves", ticks: 9, caption: "The stones say strangers drowned here. The names say something else.", stand: [48, 130], from: [57, 122, 420], to: [47, 121, 330], look: [47, 131, 60], level: true },
  { name: "camp", ticks: 9, caption: "There are no wreckers on this coast. Ask anyone. Ask who fills the lamp.", stand: [42, 146], from: [50, 138, 520], to: [44, 139, 420], look: [39, 149, 200], level: true },
  { name: "stairs", ticks: 10, caption: "Every day the sea goes out, and the old streets come back.", stand: [80, 91], before: below, from: [66, 97, 620], to: [76, 95, 520], look: [84, 88, 60], lookTo: [98, 86, 60], level: true },
  { name: "crew", ticks: 9, caption: "The crew still keep their watch. Nobody has told them it is over.", stand: [98, 88], before: below, play: crew, from: [104, 97, 420], to: [97, 98, 330], look: [97, 88, 100], level: true },
  { name: "bride", ticks: 9, caption: "She was to be married the morning the ship came in.", stand: [111, 66], before: below, play: bride, from: [116, 59, 330], to: [109, 59, 300], look: [111, 68, 160], lookTo: [111, 70, 260], level: true },
  { name: "wrecks", ticks: 10, caption: "Something in the wrecks is still dragging its anchor home.", stand: [116, 56], before: below, play: wrecks, from: [106, 61, 420], to: [112, 66, 360], look: [118, 55, 130], level: true },
  { name: "rock", ticks: 10, caption: "And out on the rock, somebody has learned the song of the bell.", stand: [97, 52], before: below, play: siren, around: [100, 48], from: [92, 57, 380], to: [104, 58, 300], look: [100, 48, 200], level: true },
  { name: "caves", ticks: 9, caption: "There are caves under the lighthouse. Nobody will tell you what they were for.", stand: room(47, 41), before: below, play: caves, from: room(51, 36, 420), to: room(47, 35, 360), look: room(45, 43, 100), level: true },
  { name: "tide", ticks: 11, caption: "When it rings, climb. The sea is not angry. It is looking for somebody.", stand: [101, 88], before: below, play: jellies, from: [101, 116, 420], to: [96, 112, 300], look: [103, 86, 40], lookTo: [104, 80, 60], level: true },
  { name: "osric", ticks: 25, caption: "He rang them in. He knew their voices, and he could not stop his hands.", stand: room(16, 27), before: below, play: osric, waits: 9, from: room(16, 16, 560), to: room(12, 20, 330), look: room(16, 38, 180), lookTo: room(16, 36, 300), level: true },
  { name: "truth", ticks: 11, caption: "I told you there was a storm. There was no wind that night. And I had room for six.", stand: [56, 89], before: (player, state, { scenes }) => { scenes.end(player, false, { release: false }); state.scene = null; state.wet = false; }, from: [55, 91, 330], to: [55, 95, 420], look: [55, 80, 160], lookTo: [56, 60, 200], level: true },
];

/** From here on the streets are the player's own: dry, whatever the sea outside does. */
function below(player, state, tour) {
  if (state.scene) return;
  const a = S.world(32, 32), b = S.world(159, 159), c = S.world(...room(0, 0)), d = S.world(...room(63, 63));
  state.scene = tour.scenes.open(player, "Saltmourn tour", [[a.x, b.x, a.y, b.y, 0], [c.x, d.x, c.y, d.y, 0]]);
  for (const ticks of [0, 1]) dryOut(player, state, ticks);
}
/** The client may still be showing the real sea: take it away, now and once the new place has loaded. */
function dryOut(player, state, ticks) { const clear = () => { if (!state.wet) for (const sheet of Tide.sheets()) player.getPacketSender().sendObjectRemoval(sheet); }; if (ticks) E.later(ticks, clear); else clear(); }
/** Somebody in the scene, on [x, y], looking at [x, y]. */
function put({ scenes }, state, key, [x, y], [u, v], wanderRadius = 0) {
  const at = S.world(x, y), to = S.world(u, v), npc = scenes.actor(state.scene, NPC[key], [at.x, at.y, 0], [to.x, to.y], { wanderRadius });
  if (npc) for (const flag of ["combat:no-retaliate", "interaction:keep"]) npc.setFlag(flag);
  return npc;
}
const move = (npc, build, name) => { if (npc) E.pose(npc, build, name); };
function crew(player, state, tour) { for (const [at, to] of [[[95, 90], [98, 95]], [[98, 87], [100, 95]], [[101, 91], [99, 97]], [[93, 86], [90, 80]]]) put(tour, state, "drowned_sailor", at, to, 2); put(tour, state, "cannon_crab", [102, 86], [100, 95], 2); }
function bride(player, state, tour) { const npc = put(tour, state, "drowned_bride", [111, 67], [111, 60]); tour.step(player, state, 5, () => move(npc, "gaunt", "cast")); }
function wrecks(player, state, tour) { const npc = put(tour, state, "anchor_brute", [115, 57], [112, 64]); put(tour, state, "lady_crab", [111, 58], [110, 63], 2); tour.step(player, state, 5, () => move(npc, "anchorbrute", "slam")); tour.step(player, state, 7, () => tour.shake(player, 3)); tour.step(player, state, 9, () => tour.shake(player, 0)); }
function siren(player, state, tour) { const npc = put(tour, state, "siren", [99, 48], [98, 56]); for (const t of [3, 8]) tour.step(player, state, t, () => { move(npc, "siren", "invoke"); npc?.forceChat("~ come in, come in ~"); }); }
function caves(player, state, tour) {
  put(tour, state, "lantern_eel", room(46, 42), room(47, 36), 1); put(tour, state, "lantern_eel", room(43, 44), room(47, 36), 1); put(tour, state, "bilge_rat", room(48, 43), room(47, 36), 2);
}
/** While we were under the ground, the sea came back. */
function water({ scenes }, state, name) { state.wet = true; for (const [sheet, x, y] of PLAN.sheets) { const at = S.world(x, y); scenes.loc(state.scene, { id: S.LOC[`${sheet}_${name}`], x: at.x, y: at.y }); } }
function jellies(player, state, tour) { water(tour, state, "high"); for (const [key, at] of [["street_jelly", [101, 90]], ["rose_jelly", [97, 86]], ["street_jelly", [106, 84]], ["rose_jelly", [103, 78]]]) put(tour, state, key, at, [100, 100]); }
/** He comes up through the floor and rings once. Nobody is hurt. */
function osric(player, state, tour, wait) {
  const at = (ticks, run) => tour.step(player, state, wait + ticks, run), [x, y] = Osric.START, [cx, cy] = [x + 1, y - 3], show = (name, u, v) => E.graphic([player], name, S.under(u, v)); let npc = null;
  at(4, () => { show("surge", cx, cy); tour.shake(player, 4); E.sound([player], 1959); });
  at(6, () => { tour.shake(player, 0); npc = put(tour, state, "osric", room(x, y - 4), room(x + 1, 10)); npc?.setScriptedMovement(true); move(npc, "osric", "invoke"); });
  at(9, () => { npc?.forceChat("Is that the choir?"); tour.clear(player); });
  at(13, () => { npc?.forceChat("Come in. Come in. COME IN."); move(npc, "osric", "slam"); E.sound([player], 1959); });
  for (let k = 0; k < 9; k++) at(16 + k, () => { if (!k) { show("peal", cx, cy); tour.shake(player, 5); E.sound([player], 1959); } if (k === 3) tour.shake(player, 0); for (const [u, v] of Osric.TILES) { const d = Math.hypot(u - cx, v - cy); if (d > 1.5 + k && d <= 2.5 + k) show("wave", u, v); } });
}

module.exports = createTour({
  command: "saltmourntour", help: "Watch a film of Saltmourn (again to stop)", name: "Saltmourn", area: S, shots: SHOTS, returnTo: "saltmourn.tour-return", voice: path.join(__dirname, "voice"),
  title: { title: "Saltmourn", under: "A harbour town, and the bell under it" }, credits: { title: "Saltmourn", under: "Mind the gap. One, two. One, two." },
});

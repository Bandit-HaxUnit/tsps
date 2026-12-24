"use strict";

/**
 * ::yuletour, a film of the village (areas/tour). The narrator tells it the way the village does, until the end. All of it plays
 * in a village of the player's own, so that it is evening when the story needs an evening, and midnight when it needs midnight.
 */
const path = require("path");
const S = require("./Shared.Yulemourne");
const E = require("./Effects.Yulemourne");
const Midnight = require("./Midnight.Yulemourne");
const Mood = require("./Mood.Yulemourne");
const People = require("./People.Yulemourne");
const SPOKEN = require("./spoken.json");
const Voice = require("../tour/Voice.Tour");
const { createTour } = require("../tour/Tour");
const { NPC } = S;

const ROOMS = [0, 512];                                       // the rooms, in the village's own tiles
const room = (x, y, ...rest) => [ROOMS[0] + x, ROOMS[1] + y, ...rest];
const set = (...plays) => (player, state, tour, wait) => { for (const play of plays) play(player, state, tour, wait); };
/** The shots, as areas/tour/Tour.js reads them. mood: the light of it, "eve" without one. */
const SHOTS = [
  { name: "eve", ticks: 11, caption: "Yulemourne. High in the snow, where it has been Christmas Eve for forty years.", stand: [92, 66], before: evening, from: [92, 44, 1500], to: [92, 58, 900], look: [92, 88, 300], lookTo: [92, 90, 420], level: true },
  { name: "tree", ticks: 10, caption: "Every window is lit. Every table is full. Nobody has gone hungry here in a very long time.", stand: [92, 82], before: evening, around: [92, 88], from: [78, 80, 800], to: [104, 78, 800], look: [92, 88, 520], level: true },
  { name: "carols", ticks: 9, caption: "They sing all night. If you listen closely, the words are only names.", stand: [92, 76], before: evening, play: sings, from: [89, 76, 330], to: [95, 76, 330], look: [92, 80, 110], level: true },
  { name: "workshop", ticks: 11, caption: "Tobias Wick mends the toys. There is one of them that he says good night to.", stand: [110, 105], before: evening, play: toys, from: [106, 104, 330], to: [114, 104, 280], look: [110, 109, 130], level: true },
  { name: "places", ticks: 9, caption: "Edda Linde lays two places. Her husband is only away for Christmas.", stand: [70, 72], before: evening, from: [73, 70, 430], to: [72, 71, 340], look: [69, 74, 60], level: true },
  { name: "stones", ticks: 10, caption: "In forty winters, nobody has been buried here. It is not polite to ask why.", stand: [47, 99], before: evening, from: [54, 95, 380], to: [48, 95, 300], look: [45, 106, 160], level: true },
  { name: "ice", ticks: 10, caption: "The ice will hold, if you keep moving. Something underneath it is looking at the lights.", stand: [130, 80], before: evening, play: swims, from: [120, 72, 620], to: [124, 76, 420], look: [138, 82, 20], level: true },
  { name: "snowmen", ticks: 11, caption: "Nobody builds the snowmen. Don't look away.", stand: [134, 46], before: evening, mood: "forest", play: creeps, from: [134, 38, 300], to: [134, 39, 240], look: [134, 47, 160], level: true },
  { name: "bargain", ticks: 11, caption: "In the hungry winter an old man came down with bread. He asked for so little. One name, every night.", stand: [91, 93], before: evening, from: [85, 91, 330], to: [87, 92, 300], look: [92, 96, 350], level: true },
  { name: "bell", ticks: 12, caption: "So every night the bell rings, and for a little while, the village takes off its face.", stand: [92, 74], before: evening, play: midnight, from: [92, 66, 560], to: [92, 70, 420], look: [92, 88, 420], level: true },
  { name: "faceless", ticks: 9, caption: "It is not the carollers who sing then.", stand: [92, 75], before: midnightNow, mood: "night", play: callers, from: [88, 74, 260], to: [94, 74, 240], look: [92, 80, 200], level: true },
  { name: "path", ticks: 10, caption: "There is a way up. It goes from fire to fire. People have climbed it, to ask for somebody back.", stand: [100, 124], before: evening, mood: "mountain", play: storm, from: [101, 117, 760], to: [102, 120, 520], look: [102, 127, 100], level: true },
  { name: "yule", ticks: 21, caption: "They will tell you that he writes the list. He has never written a word of it.", stand: room(18, 24), before: evening, mood: "hall", play: yule, waits: 8, from: room(18, 15, 420), to: room(18, 23, 300), look: room(18, 34, 330), level: true },
  { name: "pip", ticks: 11, caption: "Tonight, for the first time, nobody wrote a name. So the smallest one of us did it. It says: Pip.", stand: [71, 83], before: evening, from: [73, 82, 250], to: [72, 83, 190], look: [71, 87, 110], level: true },
  { name: "book", ticks: 10, caption: "And that is all there is to tell, dear. Now, what did you say your name was? It is only for the book.", stand: [111, 86], before: evening, from: [112, 84, 270], to: [111, 85, 220], look: [111, 88, 170], level: true },
];

/** The first shot opens a village of the player's own; every shot says what hour it is in it. */
function village(player, state, tour) {
  if (state.scene) return;
  const a = S.world(32, 32), b = S.world(159, 159), c = S.world(...room(0, 0)), d = S.world(...room(63, 63));
  state.scene = tour.scenes.open(player, "Yulemourne tour", [[a.x, b.x, a.y, b.y, 0], [c.x, d.x, c.y, d.y, 0]]); state.dark = false;
  for (const twin of Midnight.TWINS) if (twin.dark) lay(tour, state, twin, false);
  for (const [key, [, , tile]] of Object.entries(People.FOLK)) if (key !== "child") put(tour, state, `yf_${key}`, tile, [tile[0], tile[1] - 5]);
  put(tour, state, "yf_child", [71, 86], [72, 80]);
}
function lay({ scenes }, state, twin, dark) { const at = S.world(twin.x, twin.y); scenes.loc(state.scene, { id: S.LOC[dark ? `${twin.name}_dark` : twin.name], x: at.x, y: at.y, z: twin.z, type: twin.shape, face: twin.face }); }
function hour(player, state, tour, dark) {
  village(player, state, tour); if (state.dark === dark) return;
  state.dark = dark; for (const twin of Midnight.TWINS) lay(tour, state, twin, dark);
}
function evening(player, state, tour) { state.mood = this.mood ?? "eve"; hour(player, state, tour, false); }
function midnightNow(player, state, tour) { state.mood = this.mood; hour(player, state, tour, true); }

/** Somebody in the scene, on [x, y], looking at [x, y]. */
function put({ scenes }, state, key, [x, y], [u, v], wanderRadius = 0) {
  const at = S.world(x, y), to = S.world(u, v), npc = scenes.actor(state.scene, NPC[key], [at.x, at.y, 0], [to.x, to.y], { wanderRadius });
  if (npc) for (const flag of ["combat:no-retaliate", "interaction:keep"]) npc.setFlag(flag);
  return npc;
}
const move = (npc, build, name) => { if (npc) E.pose(npc, build, name); };
const show = (player, name, x, y) => E.graphic([player], name, S.at(x, y));
function sings(player, state, tour) { const folk = Object.entries(People.CAROLLERS).map(([key, tile]) => put(tour, state, `yf_${key}`, tile, [92, 70])); state.singers = folk; [2, 6].forEach((t, k) => tour.step(player, state, t, () => folk[k]?.forceChat(People.SONG[2 + 2 * k]))); }
function toys(player, state, tour) { const doll = put(tour, state, "y_toy_doll", [111, 108], [110, 104]), bear = put(tour, state, "y_toy_bear", [108, 107], [110, 104]); for (const npc of [doll, bear]) move(npc, "losttoy", "rear"); tour.step(player, state, 7, () => { move(doll, "losttoy", "peck"); doll?.forceChat("Is it morning?"); }); }
function swims(player, state, tour) { for (const [t, x, y] of [[2, 134, 80], [5, 131, 82], [8, 136, 78]]) tour.step(player, state, t, () => show(player, "shadow", x, y)); }
/** While the screen shows them, they stand; each time it blinks they are closer. */
function creeps(player, state, tour) {
  const at = [[130, 53], [134, 55], [138, 53]], men = at.map((t) => put(tour, state, "y_snowman", t, [134, 38]));
  [5, 8].forEach((t, k) => { tour.step(player, state, t, () => tour.scenes.fade(player, true, 4)); tour.step(player, state, t + 1, () => { men.forEach((npc, i) => npc?.moveTo(S.at(134 + (at[i][0] - 134) * (k ? .5 : .8), at[i][1] - (k ? 9 : 5)))); tour.scenes.fade(player, false, 4); }); });
}
function midnight(player, state, tour) {
  for (const t of [2, 5]) tour.step(player, state, t, () => E.sound([player], 1959));
  tour.step(player, state, 7, () => { state.mood = "night"; E.sound([player], 2453); hour(player, state, tour, true); });
}
function callers(player, state, tour) { for (const npc of state.singers ?? []) npc && S.api().removeNpc(npc); const them = [[90, 79], [92, 79], [94, 79]].map((t) => put(tour, state, "y_caller", t, [92, 72])); for (const t of [3, 7]) tour.step(player, state, t, () => { them.forEach((npc) => move(npc, "gaunt", "cast")); them[1]?.forceChat(`~ ${player.getUsername()}, ${player.getUsername()} ~`); }); }
function storm(player, state, tour) { for (let t = 0; t < 26; t++) tour.step(player, state, t, () => { for (let k = 0; k < 3; k++) show(player, "flurry", 102 + S.random(-7, 6), 125 + S.random(-2, 6)); }); }
/** He turns round from his list, and says the only thing he has to say. */
function yule(player, state, tour, wait) {
  Voice.load(player, ["ybread"]); const npc = put(tour, state, "y_yule", room(17, 33), room(18, 20)); npc?.setScriptedMovement(true);
  tour.step(player, state, wait + 8, () => { tour.clear(player); move(npc, "yule", "shoot"); });
  tour.step(player, state, wait + 11, () => { npc?.forceChat(SPOKEN.ybread); Voice.play(player, "ybread"); });
  tour.step(player, state, wait + 17, () => { move(npc, "yule", "ram"); tour.shake(player, 3); });
  tour.step(player, state, wait + 19, () => tour.shake(player, 0));
}

const tour = createTour({
  command: "yuletour", help: "Watch a film of Yulemourne (again to stop)", name: "Yulemourne", area: S, shots: SHOTS, returnTo: "yulemourne.tour-return", voice: path.join(__dirname, "voice"),
  title: { title: "Yulemourne", under: "A village in the snow, and the one who feeds it" }, credits: { title: "Yulemourne", under: "Keep your light lit. Sing if you are asked to." },
});
Mood.setScene((player) => tour.stateOf(player)?.mood ?? null);
module.exports = tour;

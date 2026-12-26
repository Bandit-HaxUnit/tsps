"use strict";

/**
 * ::startour, a film of the village (areas/tour), and the two short ones that end a player's story: the star sent home, or kept.
 * All of it is played in an Asterfell of the player's own, so that the star cries when the narrator says so.
 */
const path = require("path");
const S = require("./Shared.Asterfell");
const E = require("./Effects.Asterfell");
const Mood = require("./Mood.Asterfell");
const SPOKEN = require("./spoken.json");
const Voice = require("../tour/Voice.Tour");
const { createTour } = require("../tour/Tour");
const { NPC } = S;

/** The rooms, in the village's own tiles. */
const room = (name) => (x, y, ...rest) => [S.ROOMS[name].x - S.BASE.x + x, S.ROOMS[name].y - S.BASE.y + y, ...rest], hollow = room("hollow"), vigil = room("vigil"), cradle = room("cradle");
const CRATER = { x: 95, y: 95 };
const SHOTS = [
  { name: "avalley", ticks: 12, caption: "Asterfell. So high in the mountains that the stars are out at noon. They are so very glad that you came.", stand: [96, 60], before: village, from: [96, 46, 760], to: [96, 58, 560], look: [96, 74, 160], lookTo: [96, 84, 120], level: true },
  { name: "ainn", ticks: 10, caption: "Rosa will take your coat, and feed you. She keeps the boots of everybody who has ever stayed.", stand: [84, 62], before: village, from: [84, 64, 250], to: [84, 62, 220], look: [81, 60, 120], level: true },
  { name: "ashrine", ticks: 10, caption: "Brother Tam sweeps the shrine. He has something wonderful to tell you.", stand: [97, 72], before: village, play: faithful, from: [99, 83, 380], to: [98, 81, 290], look: [97, 75, 120], level: true },
  { name: "astar", ticks: 13, caption: "Eleven winters ago, something fell out of the sky. They call it a god. It has never told them otherwise.", stand: [97, 86], before: village, around: [97, 97], from: [90, 84, 560], to: [104, 84, 520], look: [97, 97, 90], level: true },
  { name: "ablood", ticks: 14, caption: "Now and then, it cries. Then every prayer is paid for in blood. And they thank it.", stand: [97, 84], before: village, play: cries, waits: 5, from: [97, 79, 470], to: [97, 81, 400], look: [97, 95, 130], level: true },
  { name: "awhite", ticks: 13, caption: "Sometimes the sky goes white. You may stand beneath a veil. Or you may stand in the light, and be very brave.", stand: [97, 64], before: village, play: whitens, from: [92, 64, 340], to: [95, 64, 280], look: [98, 72, 110], level: true },
  { name: "asheep", ticks: 11, caption: "The sheep lie down beside it at night. A ewe will do that, when there is a little one crying.", stand: [104, 110], before: village, play: flock, from: [106, 113, 360], to: [103, 111, 280], look: [98, 104, 30], level: true },
  { name: "aglass", ticks: 11, caption: "There is somebody on the mountain who has measured their god. She has locked the door.", stand: [140, 138], before: village, from: [142, 142, 300], to: [142, 141, 245], look: [139, 139, 130], level: true },
  { name: "achild", ticks: 9, caption: "And there is a child, who gave it a face.", stand: [107, 85], before: village, from: [109, 84, 230], to: [107, 86, 160], look: [106, 88, 80], level: true },
  { name: "acleft", ticks: 11, caption: "At the bottom of the crater there is a crack in the rock. Somebody has hung a cloth over it. It says: not yet.", stand: hollow(31, 6), before: village, mood: "hollow", play: hollowed, from: hollow(35, 6, 330), to: hollow(33, 7, 250), look: hollow(28, 11, 100), level: true },
  { name: "aelder", ticks: 20, caption: "Elder Oriel sits up with it every night. The elder is old, and kind, and knows precisely what it is.", stand: vigil(32, 22), before: village, mood: "vigil", play: elder, waits: 6, from: vigil(32, 20, 400), to: vigil(32, 27, 260), look: vigil(32, 34, 190), level: true },
  { name: "anewborn", ticks: 15, caption: "And this is their god.", stand: cradle(32, 17), before: village, mood: "cradle", play: newborn, from: cradle(32, 14, 520), to: cradle(32, 20, 420), look: cradle(32, 31, 330), level: true },
  { name: "asong", ticks: 13, caption: "Everybody here remembers one line of some old song. Perhaps, if you asked them very nicely, they would sing it for you.", stand: [97, 84], before: village, play: singers, around: [97, 97], from: [97, 77, 470], to: [92, 78, 620], look: [97, 90, 120], level: true },
];
const HOME = [
  { name: "ahomea", ticks: 12, caption: "The catch was at the back, just where he said. He always puts a catch in.", stand: cradle(32, 18), before: village, mood: "cradle_calm", play: freed, from: cradle(28, 17, 420), to: cradle(31, 18, 360), look: cradle(32, 31, 280), level: true },
  { name: "ahomeb", ticks: 14, caption: "It went up slowly, turning over and over. Like something that has just been given back a hand to hold.", stand: [97, 86], before: gone, play: rises, from: [98, 82, 300], to: [98, 79, 420], look: [98, 98, 100], lookTo: [98, 98, 900], level: true },
  { name: "ahomec", ticks: 13, caption: "And in Asterfell, for the first time in eleven years, nobody said thank you. They stood in the road, and listened to how quiet it was.", stand: [97, 64], before: gone, play: listeners, from: [92, 63, 330], to: [98, 62, 420], look: [97, 71, 120], level: true },
];
const KEEP = [
  { name: "akeepa", ticks: 11, caption: "You asked it to stay. It looked at you for a while. And then it nodded, because you had been kind.", stand: cradle(32, 18), before: village, mood: "cradle_calm", play: stays, from: cradle(28, 17, 420), to: cradle(31, 18, 360), look: cradle(32, 31, 280), level: true },
  { name: "akeepb", ticks: 11, caption: "There is dancing in the village. It hardly hurts at all now. They have never been so sure.", stand: [97, 68], before: village, play: dancers, from: [92, 66, 360], to: [101, 66, 330], look: [97, 73, 110], level: true },
  { name: "akeepc", ticks: 13, caption: "And every night, at a quarter past two, somebody a very long way off begins the song again. From the beginning. In case it is listening now.", stand: [140, 138], before: village, mood: "silence", play: calling, from: [142, 141, 260], to: [141, 143, 330], look: [139, 138, 150], lookTo: [139, 138, 215], level: true },
];

/** Who turns to where their own shot is taken from; the others look down the road. */
const FACES = { pim: [97, 97], corin: [97, 97], rosa: [84, 64], tam: [99, 83], hesper: [142, 142] };
const PEOPLE = { tam: [97, 76], rosa: [81, 60], corin: [101, 108], hesper: [139, 140], pim: [106, 88], v2: [90, 66], v3: [104, 66] };
/** The first shot opens a village of the player's own. */
function open(player, state, tour) {
  if (state.scene) return; const a = S.world(32, 32), b = S.world(159, 159), box = ({ x, y }) => [x, x + 63, y, y + 63, 0];
  state.scene = tour.scenes.open(player, "Asterfell tour", [[a.x, b.x, a.y, b.y, 0], ...Object.values(S.ROOMS).map(box)]); state.people = {};
  for (const [key, tile] of Object.entries(PEOPLE)) state.people[key] = put(tour, state, `st_${key}`, tile, FACES[key] ?? [tile[0], tile[1] - 5]);
}
function star(player, state, tour, away) {
  if (Boolean(state.away) === away) return; state.away = away; const at = S.world(CRATER.x, CRATER.y), { GameObject } = S.core();
  player.getPacketSender().sendObjectRemoval(new GameObject(S.LOC[away ? "fallenstar" : "fallenstar_gone"], S.at(CRATER.x, CRATER.y), 10, 0, null));   // the map's own stays under a scene's loc otherwise
  tour.scenes.loc(state.scene, { id: S.LOC[away ? "fallenstar_gone" : "fallenstar"], x: at.x, y: at.y, z: 0, type: 10, face: 0 }); }
function village(player, state, tour) { state.mood = this.mood ?? "calm"; open(player, state, tour); star(player, state, tour, false); }
/** The empty place is laid once they have arrived: sent any earlier, the client puts the star back on top of it. */
function gone(player, state, tour) { state.mood = "silence"; open(player, state, tour); tour.step(player, state, 1, () => star(player, state, tour, true)); }
/** Somebody in the scene, on [x, y], looking at [x, y]. */
function put({ scenes }, state, key, [x, y], [u, v]) {
  const at = S.world(x, y), to = S.world(u, v), npc = scenes.actor(state.scene, NPC[key], [at.x, at.y, 0], [to.x, to.y], { wanderRadius: 0 });
  if (npc) { for (const flag of ["combat:no-retaliate", "interaction:keep"]) npc.setFlag(flag); npc.setScriptedMovement?.(true); } return npc;
}
const move = (npc, build, name) => { if (npc) E.pose(npc, build, name); }, show = (player, name, [x, y], options) => E.graphic([player], name, S.at(x, y), options), says = (npc, text) => npc?.forceChat(text);
const crowd = (tour, state, list, to) => list.map(([key, x, y]) => put(tour, state, `st_${key}`, [x, y], to));
function faithful(player, state, tour) { state.faithful = crowd(tour, state, [["v4", 94, 75], ["v5", 100, 75], ["v1", 95, 78]], [97, 76]); tour.step(player, state, 6, () => says(state.people.tam, "You came!")); }
const ROUND = [["v0", 93, 90], ["v1", 95, 89], ["v4", 99, 89], ["v5", 101, 90]];
function cries(player, state, tour, wait) {
  Voice.load(player, ["starcry", "starblood"]); const all = crowd(tour, state, ROUND, [97, 97]);
  tour.step(player, state, 3, () => { state.mood = "cry"; Voice.play(player, "starcry"); E.shake([player], 2); }); tour.step(player, state, wait + 5, () => { state.mood = "blood"; });
  all.forEach((npc, k) => tour.step(player, state, wait + 7 + k, () => { show(player, "blood", [ROUND[k][1], ROUND[k][2]]); says(npc, S.pick(["Thank you!", "Thank you, thank you.", "Yes. Take it."])); }));
}
function whitens(player, state, tour) { const at = [[96, 70], [99, 71], [102, 69]], all = crowd(tour, state, [["v3", ...at[0]], ["v5", ...at[1]], ["v4", ...at[2]]], [97, 60]); tour.step(player, state, 4, () => { state.mood = "light"; }); for (const t of [6, 9, 12]) tour.step(player, state, t, () => at.forEach((tile) => show(player, "burn", tile))); tour.step(player, state, 8, () => says(all[1], "It's warm! It's only warm!")); }
function flock(player, state, tour) { [[96, 106], [100, 106], [102, 104], [98, 108]].forEach((t) => put(tour, state, "st_ewe", t, [97, 97])); tour.step(player, state, 7, () => says(state.people.corin, "Eleven. Hush, now.")); }
function hollowed(player, state, tour) { put(tour, state, "st_husk", hollow(28, 10), hollow(31, 6)); tour.step(player, state, 4, () => show(player, "gloom", hollow(31, 10))); }
function elder(player, state, tour, wait) { Voice.load(player, ["owake"]); const them = put(tour, state, "st_oriel", vigil(32, 34), vigil(32, 42)); tour.step(player, state, wait + 6, () => { tour.clear(player); them?.setPositionToFace(S.at(...vigil(32, 22))); }); tour.step(player, state, wait + 8, () => { says(them, SPOKEN.owake); Voice.play(player, "owake"); }); tour.step(player, state, wait + 15, () => move(them, "oriel", "invoke")); }
function newborn(player, state, tour) { Voice.load(player, ["starcry"]); const it = put(tour, state, "st_newborn", cradle(30, 28), cradle(32, 14)); tour.step(player, state, 8, () => { tour.clear(player); move(it, "starchild", "invoke"); Voice.play(player, "starcry"); E.shake([player], 3); }); tour.step(player, state, 12, () => move(it, "starchild", "block")); }
function singers(player, state, tour) { state.mood = "calm"; const all = crowd(tour, state, [["corin", 92, 87], ["wenna", 95, 86], ["pim", 99, 86], ["hesper", 102, 87]], [97, 97]); [3, 5, 7, 9].forEach((t, k) => tour.step(player, state, t, () => { show(player, "note", [[92, 87], [95, 86], [99, 86], [102, 87]][k], { height: 180 }); if (all[k]) says(all[k], "..."); })); }
const calmed = (tour, state) => (state.child ??= put(tour, state, "st_newborn_calm", cradle(30, 28), cradle(32, 14)));
function freed(player, state, tour) { calmed(tour, state); Voice.load(player, ["starcalm"]); tour.step(player, state, 5, () => { for (const t of [cradle(29, 25), cradle(35, 25)]) show(player, "mend", t); Voice.play(player, "starcalm"); }); tour.step(player, state, 8, () => show(player, "hush", cradle(32, 30))); }
/** Up it goes: the light over the empty place, higher every tick. */
function rises(player, state, tour) { tour.step(player, state, 2, () => { show(player, "homeward", [98, 98]); show(player, "hush", [98, 98]); }); }
function listeners(player, state, tour) { const all = crowd(tour, state, [["v0", 95, 71], ["v1", 99, 72], ["v4", 96, 73], ["aldith", 101, 69], ["wenna", 92, 72]], [97, 90]); tour.step(player, state, 6, () => says(all[1], "...")); tour.step(player, state, 10, () => says(all[2], "Is that a bird?")); }
function stays(player, state, tour) { const it = calmed(tour, state); tour.step(player, state, 6, () => { move(it, "starchild", "cast"); show(player, "mend", cradle(32, 26)); }); }
function dancers(player, state, tour) { const all = crowd(tour, state, [["v0", 95, 71], ["v1", 98, 71], ["v5", 95, 74], ["v3", 99, 74], ["aldith", 101, 71]], [97, 72]); [3, 6, 9].forEach((t, k) => tour.step(player, state, t, () => { show(player, "mend", [96 + k, 71]); says(all[k], ["Thank you!", "It knows my name!", "You'll stay, won't you?"][k]); })); }
function calling(player, state, tour) { for (const t of [3, 6, 9, 12]) tour.step(player, state, t, () => show(player, "note", [138, 138], { height: 420 })); }

const common = { help: "Watch a film of Asterfell (again to stop)", area: S, returnTo: "asterfell.tour-return" };
const tour = createTour({ ...common, command: "startour", name: "Asterfell", shots: SHOTS, voice: path.join(__dirname, "voice"), title: { title: "Asterfell", under: "Come and be weighed" }, credits: { title: "Asterfell", under: "You'll stay, won't you?" } });
let seen = () => {};
const onEnd = (listener) => { seen = listener; };
const endings = {
  home: createTour({ ...common, name: "Asterfell, starless", shots: HOME, title: { title: "Little Light", under: "You send it home" }, credits: { title: "Three hundred and five", under: "Somebody up there has stopped singing, and is laughing." }, after: (player) => seen(player, "home") }),
  keep: createTour({ ...common, name: "Asterfell, blessed", shots: KEEP, title: { title: "Little Light", under: "You ask it to stay" }, credits: { title: "It is very happy here", under: "Everybody says so." }, after: (player) => seen(player, "keep") }),
};
const all = [tour, ...Object.values(endings)];
Mood.setScene((player) => { for (const film of all) { const state = film.stateOf(player); if (state) return state.mood ?? null; } return null; });
module.exports = { CRATER, tour, endings, onEnd, isTouring: (player) => all.some((film) => film.isTouring(player)), register: (api) => { for (const film of all) film.register(api); } };

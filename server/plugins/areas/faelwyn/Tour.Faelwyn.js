"use strict";

/** ::faeltour, a film of the forest (areas/tour), and the three short ones that end a player's story. All of it is played in a Faelwyn of the player's own. */
const path = require("path");
const S = require("./Shared.Faelwyn");
const E = require("./Effects.Faelwyn");
const Mood = require("./Mood.Faelwyn");
const { createTour } = require("../tour/Tour");
const { NPC, LOC } = S;
const { x: CX, y: CY } = S.PLACE.crown;

const SHOTS = [
  { name: "fwroad", ticks: 13, caption: "This is Faelwyn. Two bands of elves live here. They have been at war with each other for a thousand years.", stand: [96, 48], before: wood, from: [96, 34, 420], to: [96, 44, 560], look: [96, 66, 220], lookTo: [96, 84, 420], level: true },
  { name: "fwwar", ticks: 14, caption: "To them that is a few generations. There are fighters here whose mothers taught them who to hate, and why, and their mothers before them.", stand: [70, 97], before: wood, play: battle, from: [64, 91, 420], to: [68, 91, 330], look: [71, 97, 100], level: true },
  { name: "fwsilver", ticks: 12, caption: "The Silverbough live in the west, in Argenlas. They like a sharp blade, and an open field, and a joke.", stand: [50, 98], before: wood, mood: "silver", play: drill, from: [52, 101, 420], to: [50, 103, 330], look: [44, 107, 110], level: true },
  { name: "fwdusk", ticks: 12, caption: "The Duskbloom live in the east, in Nocthalas. They would rather you never saw them at all.", stand: [140, 98], before: wood, mood: "dusk", play: chant, from: [133, 94, 520], to: [137, 97, 420], look: [145, 104, 140], level: true },
  { name: "fwtrees", ticks: 14, caption: "Look up. They have fought in the branches for so long that there are roads up there. If something glints, do not stop to admire it.", stand: [74, 94, 1], before: wood, play: archers, from: [76, 93, 340], to: [75, 92, 270], look: [74, 84, 60], level: true },
  { name: "fwhill", ticks: 14, caption: "In the middle stands the White Citadel. It has been taken eleven thousand times. Nobody has ever been able to keep it.", stand: [96, 86], before: wood, from: [96, 72, 500], to: [90, 78, 900], look: [96, 100, 700], lookTo: [96, 102, 1000], level: true },
  { name: "fwpeaks", ticks: 11, caption: "In the north are the peaks. Something was buried there, once. And something was dug up.", stand: [90, 150], before: wood, mood: "peaks", from: [93, 148, 420], to: [91, 151, 260], look: [89, 156, 40], level: true },
  { name: "fwhorn", ticks: 13, caption: "And once a day, a horn sounds. And all of them, both sides, put down what they are holding.", stand: [96, 74], before: wood, mood: "truce", play: horn, from: [102, 72, 420], to: [99, 73, 330], look: [95, 77, 130], level: true },
  { name: "fwdead", ticks: 15, caption: "They carry their dead home together. No one is hurt. No one says why. If you ask, they will tell you that nobody remembers.", stand: [90, 70], before: wood, mood: "truce", play: carried, from: [93, 63, 300], to: [91, 65, 220], look: [86, 70, 70], level: true },
  { name: "fwseren", ticks: 13, caption: "This is Seren. She does not take sides, and she does not stop it. She weeps. It is very hard to say for whom.", stand: [96, 65], before: wood, mood: "rain", play: weeps, from: [101, 57, 480], to: [99, 59, 440], look: [96, 69, 470], level: true },
  { name: "fwcrown", ticks: 15, caption: "And on the very top, two old friends are trying to kill each other. They both know who started it. One of them must be wrong.", stand: [96, 98, 1], before: wood, mood: "storm", play: friends, from: [88, 97, 380], to: [91, 97, 300], look: [96, 103, 130], level: true },
];
const SILVER = [
  { name: "fwsila", ticks: 14, caption: "Maevara did not say anything. She looked at the white glove on Ithrenn's hand. And then she looked, for some reason, at her own.", stand: [96, 98, 1], before: wood, mood: "storm", play: overHer, from: [90, 98, 340], to: [92, 99, 270], look: [97, 103, 120], level: true },
  { name: "fwsilb", ticks: 12, caption: "They carried her home. The whole of the Silverbough walked behind her, and not one of them sang.", stand: [101, 66], before: wood, mood: "rain", play: homeHer, from: [99, 61, 300], to: [100, 63, 230], look: [105, 67, 70], level: true },
  { name: "fwsilc", ticks: 13, caption: "So the Silverbough had won. And in the evenings, Ithrenn came down from the hill, and sat by the water, and there was nobody left to be angry with.", stand: [94, 64], before: wood, mood: "silver", play: aloneI, from: [88, 62, 330], to: [89, 63, 290], look: [93, 68, 190], level: true },
];
const DUSK = [
  { name: "fwdusa", ticks: 14, caption: "Ithrenn only said: mind the edge, it is wet up here. And Maevara closed her eyes, because that is what they had always said.", stand: [96, 98, 1], before: wood, mood: "storm", play: overThem, from: [101, 98, 340], to: [100, 99, 270], look: [95, 103, 120], level: true },
  { name: "fwdusb", ticks: 12, caption: "They carried Ithrenn home by moonlight. The Duskbloom had lit every lamp that they owned. Nobody had asked them to.", stand: [90, 66], before: wood, mood: "dusk", play: homeThem, from: [82, 72, 340], to: [83, 71, 290], look: [88, 67, 130], level: true },
  { name: "fwdusc", ticks: 13, caption: "So the Duskbloom had won. They wrote it in the book. And under it, in very small letters, Maevara wrote: it rained.", stand: [94, 65], before: wood, mood: "rain", play: aloneM, from: [88, 75, 330], to: [89, 74, 290], look: [93, 70, 190], level: true },
];
const TRUTH = [
  { name: "fwtrua", ticks: 15, caption: "You read them the letter. It isn't long. When you had finished, nobody moved. And then Maevara asked, very quietly: which cloak?", stand: [96, 98, 1], before: wood, mood: "crown", play: letter, from: [94, 97, 340], to: [95, 98, 260], look: [96, 103, 120], level: true },
  { name: "fwtrub", ticks: 15, caption: "They walked down the hill together. All through the forest people stopped, and stared. Somebody dropped a sword. It was the loudest thing anybody had ever heard.", stand: [96, 80], before: wood, mood: "truce", play: walkDown, from: [91, 72, 420], to: [93, 72, 390], look: [96, 80, 190], level: true },
  { name: "fwtruc", ticks: 16, caption: "They found the stone, under the water. They said the words that should have been said a thousand years ago. It took both of them. They had each forgotten a different half.", stand: [96, 65], before: wood, mood: "truce", play: words, from: [97, 59, 400], to: [96, 60, 320], look: [96, 68, 190], level: true },
  { name: "fwtrud", ticks: 13, caption: "It is not much of a peace. There are a great many swords around it. But that night, for the first time, Seren's hands were dry.", stand: [96, 65], before: wood, mood: "wood", play: dry, from: [98, 63, 210], to: [97, 60, 420], look: [96, 69, 190], lookTo: [96, 69, 260], level: true },
];

/** The first shot opens a forest of the player's own, with nobody in it yet. */
function open(player, state, tour) { if (state.scene) return; const a = S.world(0, 0), b = S.world(191, 191); state.scene = tour.scenes.open(player, "Faelwyn tour", [0, 1].map((z) => [a.x, b.x, a.y, b.y, z])); state.cast = []; }
function wood(player, state, tour) { state.mood = this.mood ?? "wood"; open(player, state, tour); for (const npc of state.cast) S.api().removeNpc(npc); state.cast = []; }
function put({ scenes }, state, key, [x, y, z = 0], [u, v]) {
  const at = S.world(x, y), to = S.world(u, v), npc = scenes.actor(state.scene, NPC[`fw_${key}`], [at.x, at.y, z], [to.x, to.y], { wanderRadius: 0 }); if (!npc) return null; for (const flag of ["combat:no-retaliate", "interaction:keep"]) npc.setFlag(flag); npc.setScriptedMovement?.(true); state.cast.push(npc); return npc;
}
const crowd = (tour, state, list, to) => list.map(([key, ...tile]) => put(tour, state, key, tile, to));
const move = (npc, name, build = "elf") => { if (npc) E.pose(npc, build, name); }, show = (player, name, [x, y, z = 0], options) => E.graphic([player], name, S.at(x, y, z), options), says = (npc, text) => npc?.forceChat(text), at = (player, state, tour, ticks, run) => { for (const t of [].concat(ticks)) tour.step(player, state, t, () => run(t)); };
/** One of the fallen, on the ground, in this scene only. */
function body(state, side, [x, y]) { const { ObjectManager, GameObject } = S.core(); ObjectManager.register(new GameObject(LOC[`fallen_${side}`], S.at(x, y), 10, 0, state.scene.area ?? state.scene), true); }
function battle(player, state, tour) {
  const pairs = [[["blade", 69, 96], ["mage", 72, 96]], [["dancer", 70, 100], ["night", 73, 100]], [["blade", 72, 93], ["mage", 75, 93]]].map(([a, b]) => [put(tour, state, a[0], a.slice(1), b.slice(1)), put(tour, state, b[0], b.slice(1), a.slice(1)), a, b]);
  at(player, state, tour, [2, 4, 6, 8, 10, 12, 14, 16], (t) => pairs.forEach(([a, b, from, to], k) => { if ((t / 2 + k) % 2) { move(a, k === 1 ? "slam" : "swing"); show(player, "slash", to.slice(1)); move(b, "block"); } else { move(b, k === 1 ? "shoot" : "cast"); show(player, k === 1 ? "arrows" : "moonbeam", from.slice(1)); move(a, "block"); } })); at(player, state, tour, 6, () => says(pairs[0][0], "Mind the ferns!"));
}
function drill(player, state, tour) { const all = crowd(tour, state, [["blade", 45, 104], ["blade", 45, 107], ["dancer", 45, 110]], [40, 107]); put(tour, state, "restbow", [50, 104], [45, 107]); at(player, state, tour, [3, 6, 9, 12], () => all.forEach((n, k) => move(n, k === 2 ? "slam" : "swing"))); at(player, state, tour, 7, () => says(all[1], "Your OTHER left!")); }
function chant(player, state, tour) { const all = crowd(tour, state, [["mage", 143, 104], ["weaver", 145, 106], ["mage", 147, 104]], [145, 100]); at(player, state, tour, [3, 8, 13], () => { all.forEach((n) => move(n, "invoke")); for (const t of [[143, 101], [145, 100], [147, 101]]) show(player, "moonbeam", t); }); }
function archers(player, state, tour) { const a = put(tour, state, "bow", [73, 89, 1], [74, 80]), b = put(tour, state, "night", [75, 83, 1], [73, 90]); at(player, state, tour, [4, 10], () => { show(player, "glint", [75, 83, 1], { height: 60 }); move(b, "shoot"); }); at(player, state, tour, [7, 13], () => { show(player, "arrows", [74, 88, 1]); move(a, "shoot"); }); }
function horn(player, state, tour) { put(tour, state, "aspen", [94, 76], [96, 77]); const all = crowd(tour, state, [["blade", 92, 79], ["mage", 98, 80], ["bow", 90, 76], ["night", 101, 78]], [96, 74]); at(player, state, tour, [4, 9], () => { E.sound([player], 3813); show(player, "horn", [96, 77], { height: 80 }); }); at(player, state, tour, 7, () => all.forEach((n) => move(n, "dance"))); }
function carried(player, state, tour) { const all = [put(tour, state, "blade", [85, 69], [86, 70]), put(tour, state, "mage", [88, 71], [86, 70]), put(tour, state, "night", [88, 68], [86, 67]), put(tour, state, "restsilver", [85, 72], [86, 73])]; at(player, state, tour, 3, () => all.forEach((n) => move(n, "dance"))); at(player, state, tour, [3, 11], () => { show(player, "petals", [86, 70]); show(player, "petals", [87, 67]); }); }
function weeps(player, state, tour) { at(player, state, tour, [2, 5, 8, 11, 14], () => { for (const t of [[95, 67], [97, 67], [96, 66]]) show(player, "rain", t); }); }
function friends(player, state, tour) { const i = put(tour, state, "ithrenn_free", [94, 103, 1], [98, 103]), m = put(tour, state, "maevara_free", [98, 103, 1], [94, 103]); at(player, state, tour, [2, 6, 10, 14], () => { move(i, "swing", "elflord"); show(player, "slash", [97, 103, 1]); }); at(player, state, tour, [4, 8, 12, 16], () => { move(m, "cast", "elflord"); show(player, "moonbeam", [95, 103, 1]); }); at(player, state, tour, 9, () => says(i, "Your left foot!")); }
const pair = (tour, state, [a, b], [c, d]) => [put(tour, state, "ithrenn_free", a, b), put(tour, state, "maevara_free", c, d)], kneels = (player, state, tour, npc, build, ticks = [1, 15]) => at(player, state, tour, ticks, () => move(npc, "dance", build));
function overHer(player, state, tour) { const [i, m] = pair(tour, state, [[95, 103, 1], [98, 103]], [[98, 103, 1], [95, 103]]); kneels(player, state, tour, m, "elflord"); at(player, state, tour, 12, () => { move(i, "swing", "elflord"); show(player, "leaves", [97, 103, 1]); }); }
function overThem(player, state, tour) { const [i, m] = pair(tour, state, [[94, 103, 1], [97, 103]], [[97, 103, 1], [94, 103]]); kneels(player, state, tour, i, "elflord"); at(player, state, tour, 12, () => { move(m, "cast", "elflord"); show(player, "moonbeam", [94, 103, 1]); }); }
const mourners = (player, state, tour, x, keys, bier) => { const all = keys.map((key, k) => put(tour, state, key, [x + [0, 1, 0, 1, 2][k], 65 + k], bier)); at(player, state, tour, 2, () => all.forEach((n) => move(n, "dance"))); at(player, state, tour, [2, 8, 14], () => show(player, "petals", bier)); };
function homeHer(player, state, tour) { put(tour, state, "ithrenn_free", [104, 66], [106, 67]); mourners(player, state, tour, 101, ["blade", "bow", "dancer", "restsilver", "aspen"], [105, 67]); }
function homeThem(player, state, tour) { put(tour, state, "maevara_free", [88, 66], [86, 67]); mourners(player, state, tour, 89, ["mage", "night", "weaver", "restdusk", "aspen"], [86, 67]); }
function aloneI(player, state, tour) { const i = put(tour, state, "ithrenn_free", [92, 67], [96, 69]); at(player, state, tour, 8, () => says(i, "...Left foot.")); }
function aloneM(player, state, tour) { put(tour, state, "maevara_free", [92, 70], [96, 69]); weeps(player, state, tour); }
function letter(player, state, tour) { const [i, m] = pair(tour, state, [[95, 103, 1], [96, 99]], [[97, 103, 1], [96, 99]]); at(player, state, tour, 0, () => { move(i, "dance", "elflord"); move(m, "dance", "elflord"); }); at(player, state, tour, 14, () => { m?.setPositionToFace(S.at(95, 103, 1)); says(m, "Which cloak?"); }); at(player, state, tour, 17, () => { i?.setPositionToFace(S.at(97, 103, 1)); says(i, "Mine. The one you gave me."); }); }
function walkDown(player, state, tour) { const both = pair(tour, state, [[95, 85], [95, 78]], [[97, 85], [97, 78]]), all = crowd(tour, state, [["blade", 91, 82], ["bow", 91, 79], ["mage", 101, 82], ["night", 101, 79]], [96, 82]); at(player, state, tour, [2, 4, 6, 8, 10, 12], () => both.forEach((n) => n?.getMovementQueue().walkStep(0, -1))); at(player, state, tour, 9, () => { all.forEach((n) => move(n, "dance")); says(all[0], "Is that... are they TALKING?"); }); }
function words(player, state, tour) { const both = pair(tour, state, [[94, 66], [96, 68]], [[98, 66], [96, 68]]); at(player, state, tour, 2, () => both.forEach((n) => move(n, "dance", "elflord"))); at(player, state, tour, [2, 8, 14], () => show(player, "petals", [96, 67])); }
function dry(player, state, tour) { pair(tour, state, [[93, 66], [96, 69]], [[94, 65], [96, 69]]); const s = put(tour, state, "sael", [98, 66], [94, 66]); at(player, state, tour, 3, () => show(player, "petals", [98, 66])); at(player, state, tour, 10, () => { show(player, "petals", [98, 66]); if (s) S.api().removeNpc(s); }); }

const common = { help: "Watch a film of Faelwyn (again to stop)", area: S, returnTo: "faelwyn.tour-return" };
const tour = createTour({ ...common, command: "faeltour", name: "Faelwyn", shots: SHOTS, voice: path.join(__dirname, "voice"), title: { title: "Faelwyn", under: "Whoever falls first, the other carries home" }, credits: { title: "Faelwyn", under: "Somebody ought to ask them." } });
let seen = () => {}; const onEnd = (listener) => { seen = listener; };
const film = (key, shots, title, credits) => createTour({ ...common, name: `Faelwyn, ${key}`, shots, title, credits, after: (player) => seen(player, key) });
const endings = { silver: film("silver", SILVER, { title: "The White Citadel", under: "The Silverbough win" }, { title: "Won", under: "It is very quiet on the hill." }), dusk: film("dusk", DUSK, { title: "The White Citadel", under: "The Duskbloom win" }, { title: "Won", under: "It rained." }), truth: film("truth", TRUTH, { title: "Sael", under: "You tell them the truth" }, { title: "A small peace", under: "With a great many swords round it." }) };
const all = [tour, ...Object.values(endings)];
Mood.setVoice((player) => { for (const one of all) { const state = one.stateOf(player); if (state) return state.mood ?? null; } return null; });
module.exports = { tour, endings, onEnd, SCENES: { silver: SILVER, dusk: DUSK, truth: TRUTH }, SHOTS, isTouring: (player) => all.some((one) => one.isTouring(player)), register: (api) => { for (const one of all) one.register(api); } };

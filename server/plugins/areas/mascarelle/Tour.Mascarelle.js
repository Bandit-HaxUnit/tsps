"use strict";

/**
 * ::masktour, a film of the city (areas/tour), and the two short ones that end a player's story: the music stopped, or left to
 * play. All of it is played in a city of the player's own, so that the music stops when the narrator says so.
 */
const path = require("path");
const S = require("./Shared.Mascarelle");
const E = require("./Effects.Mascarelle");
const Freeze = require("./Freeze.Mascarelle");
const Mood = require("./Mood.Mascarelle");
const People = require("./People.Mascarelle");
const SPOKEN = require("./spoken.json");
const Voice = require("../tour/Voice.Tour");
const { createTour } = require("../tour/Tour");
const { NPC } = S;

/** The rooms, in the city's own tiles. */
const low = (x, y, ...rest) => [S.BELOW.x - S.BASE.x + x, S.BELOW.y - S.BASE.y + y, ...rest], ball = (x, y, ...rest) => [S.BALLROOM.x - S.BASE.x + x, S.BALLROOM.y - S.BASE.y + y, ...rest];
const SHOTS = [
  { name: "mcity", ticks: 11, caption: "Mascarelle. It has been the same evening here for a hundred years.", stand: [96, 78], before: evening, play: waltzes, from: [90, 61, 620], to: [95, 73, 420], look: [96, 90, 20], lookTo: [96, 101, 120], level: true },
  { name: "mperla", ticks: 9, caption: "Nonna Perla rows people over. She has never rowed one back.", stand: [96, 44], before: evening, from: [99, 42, 330], to: [98, 43, 250], look: [96, 47, 130], level: true },
  { name: "msquare", ticks: 12, caption: "Every window is lit, and everybody has been invited. Listen. One, two, three. One, two, three.", stand: [96, 96], before: evening, play: waltzes, around: [96, 101], from: [84, 92, 700], to: [108, 92, 640], look: [96, 102, 200], level: true },
  { name: "mmasks", ticks: 10, caption: "Ginevra Morosin makes the masks. She will tell you that yours is nearly ready.", stand: [48, 93], before: evening, from: [51, 93, 330], to: [49, 93, 260], look: [47, 97, 130], level: true },
  { name: "mportrait", ticks: 10, caption: "In the opera hangs the portrait of a guest whom nobody can quite remember.", stand: [52, 118], before: evening, from: [51, 117, 300], to: [53, 119, 220], look: [54, 122, 150], level: true },
  { name: "mgarden", ticks: 9, caption: "Some of the masks have lost whoever used to wear them.", stand: [50, 48], before: evening, play: loose, from: [50, 44, 420], to: [50, 47, 330], look: [50, 53, 150], level: true },
  { name: "mbeds", ticks: 10, caption: "Nobody dies in Mascarelle. You should ask them how they like it.", stand: [148, 85], before: evening, from: [144, 86, 420], to: [146, 85, 300], look: [149, 82, 60], level: true },
  { name: "mgate", ticks: 11, caption: "When the sickness came they locked this gate, and asked the orchestra to play a little louder.", stand: [144, 92], before: evening, from: [140, 88, 520], to: [143, 91, 330], look: [144, 98, 260], level: true },
  { name: "mlow", ticks: 10, caption: "Below, it has stayed quiet. So many beds, and one doctor.", stand: low(30, 20), before: evening, mood: "low", from: low(31, 22, 330), to: low(28, 21, 260), look: low(23, 16, 30), level: true },
  { name: "mdoctor", ticks: 16, caption: "He only ever wanted to help.", stand: low(50, 25), before: evening, mood: "low", play: doctor, waits: 5, from: low(50, 22, 330), to: low(50, 26, 260), look: low(50, 31, 200), level: true },
  { name: "mstill", ticks: 14, caption: "And every so often the music stops. Don't run, dear. They like it when you run.", stand: [96, 94], before: evening, play: stops, from: [95, 82, 300], to: [95, 85, 215], look: [95, 92, 140], level: true },
  { name: "mcount", ticks: 22, caption: "This is your host. He asked the last guest for a dance. He has not let go since.", stand: ball(32, 26), before: evening, mood: "ballroom", play: count, waits: 6, from: ball(32, 20, 430), to: ball(32, 30, 280), look: ball(32, 38, 200), level: true },
  { name: "mfour", ticks: 12, caption: "One of these four is Death. They came for one evening. They would so like to go home.", stand: ball(32, 22), before: evening, mood: "ballroom", play: four, from: ball(28, 23, 250), to: ball(36, 23, 250), look: ball(32, 28, 140), level: true },
  { name: "mend", ticks: 12, caption: "You may stop the music, or you may let it play. Only tell us, before you go. Who is that you are wearing?", stand: ball(31, 38), before: evening, mood: "ballroom", play: alone, from: ball(31, 34, 500), to: ball(31, 38, 380), look: ball(31, 45, 260), level: true },
];
const STOP = [
  { name: "mstopa", ticks: 11, caption: "You lay your hand on the great wheel. And for the first time in a hundred years, it lets itself be stopped.", stand: ball(31, 38), before: evening, mood: "ballroom_still", play: bows, from: ball(28, 35, 330), to: ball(30, 37, 260), look: ball(32, 42, 150), level: true },
  { name: "mstopb", ticks: 11, caption: "Death goes down to the Low Quarter first. There are so many of them, and they have waited so politely.", stand: low(30, 20), before: evening, mood: "low", play: rounds, from: low(26, 18, 330), to: low(30, 20, 260), look: low(31, 26, 90), level: true },
  { name: "mstopc", ticks: 12, caption: "And in the morning, there is a morning. The masks lie where they fell. Nobody is wearing them.", stand: [96, 94], before: quiet, mood: "silence", play: leaves, from: [90, 90, 300], to: [96, 92, 700], look: [96, 101, 100], level: true },
];
const PLAY = [
  { name: "mplaya", ticks: 11, caption: "You take your hand away. The wheel turns. Somebody laughs, much too loudly, and then they all do.", stand: ball(32, 22), before: evening, mood: "ballroom", play: together, from: ball(27, 23, 330), to: ball(36, 23, 300), look: ball(32, 28, 140), level: true },
  { name: "mplayb", ticks: 12, caption: "They dance on. They thank you, every one of them, by your name. You never told them your name.", stand: [96, 94], before: evening, play: thanks, from: [92, 92, 300], to: [99, 92, 260], look: [96, 98, 130], level: true },
  { name: "mplayc", ticks: 10, caption: "And underneath the floor, a doctor begins again at one.", stand: low(50, 25), before: evening, mood: "low", play: counts, from: low(47, 23, 300), to: low(49, 25, 240), look: low(50, 30, 170), level: true },
];

/** The first shot opens a city of the player's own; every shot says whether it is gold or grey in it. */
function city(player, state, tour) {
  if (state.scene) return;
  const a = S.world(32, 32), b = S.world(159, 159), box = ({ x, y }) => [x, x + 63, y, y + 63, 0];
  state.scene = tour.scenes.open(player, "Mascarelle tour", [[a.x, b.x, a.y, b.y, 0], box(S.BELOW), box(S.BALLROOM)]); state.grey = false;
  for (const twin of Freeze.TWINS) lay(tour, state, twin, false);
  for (const [key, [, , tile]] of Object.entries(People.FOLK)) if (!["isaura", "bellino", "orsello", "falena"].includes(key)) put(tour, state, `m_${key}`, tile, [tile[0], tile[1] - 5]);
}
function lay({ scenes }, state, twin, grey) { const at = S.world(twin.x, twin.y); scenes.loc(state.scene, { id: S.LOC[grey ? `${twin.name}_still` : twin.name], x: at.x, y: at.y, z: twin.z, type: twin.shape, face: twin.face }); }
function light(player, state, tour, grey) { city(player, state, tour); if (state.grey === grey) return; state.grey = grey; for (const twin of Freeze.TWINS) lay(tour, state, twin, grey); }
function evening(player, state, tour) { state.mood = this.mood ?? "dance"; light(player, state, tour, false); }
function quiet(player, state, tour) { state.mood = this.mood; light(player, state, tour, true); }
/** Somebody in the scene, on [x, y], looking at [x, y]. */
function put({ scenes }, state, key, [x, y], [u, v]) {
  const at = S.world(x, y), to = S.world(u, v), npc = scenes.actor(state.scene, NPC[key], [at.x, at.y, 0], [to.x, to.y], { wanderRadius: 0 });
  if (npc) { for (const flag of ["combat:no-retaliate", "interaction:keep"]) npc.setFlag(flag); npc.setScriptedMovement?.(true); } return npc;
}
const move = (npc, build, name) => { if (npc) E.pose(npc, build, name); };
const show = (player, name, x, y) => E.graphic([player], name, S.at(x, y));
const RINGED = [["couple0", 91, 97], ["couple1", 101, 97], ["couple2", 96, 94], ["couple3", 90, 103], ["couple0", 102, 104]];
const BALLED = [["couple1", 25, 24], ["couple2", 39, 24], ["couple3", 24, 33], ["couple0", 40, 33]];
const couples = (tour, state, list, at = (x, y) => [x, y]) => list.map(([key, x, y]) => put(tour, state, `m_${key}`, at(x, y), at(x, y - 4)));
function waltzes(player, state, tour) { if (state.couples) return; state.couples = couples(tour, state, RINGED); [["guest_red", 88, 95], ["guest_teal", 105, 95], ["guest_cat", 104, 107]].forEach(([key, x, y]) => put(tour, state, `m_${key}`, [x, y], [96, 101])); }
function loose(player, state, tour) { const [a, b] = [[48, 53], [52, 55]].map((t) => put(tour, state, "m_mask", t, [50, 45])); tour.step(player, state, 5, () => { move(a, "livingmask", "bite"); a?.forceChat("Whose face is that?"); }); tour.step(player, state, 7, () => move(b, "livingmask", "bite")); }
function doctor(player, state, tour, wait) {
  Voice.load(player, ["cwake"]); const npc = put(tour, state, "m_corvane", low(50, 31), low(50, 24));
  tour.step(player, state, wait + 5, () => { tour.clear(player); move(npc, "corvane", "invoke"); npc?.forceChat(SPOKEN.cwake); Voice.play(player, "cwake"); });
  tour.step(player, state, wait + 11, () => { for (const [x, y] of [[48, 29], [52, 29], [50, 33]]) show(player, "smoke", ...low(x, y)); });
}
const CROWD = [["guest_red", 93, 90], ["guest_teal", 95, 92], ["guest_cat", 97, 90], ["guest_bauta", 91, 93], ["guest_red", 99, 93]];
function alone(player, state) { if (state.host) S.api().removeNpc(state.host); state.host = null; }
/** The music stops in the middle of the shot: the city goes grey round them, and everybody turns to look. */
function stops(player, state, tour) {
  if (!state.couples) waltzes(player, state, tour); const near = CROWD.map(([key, x, y]) => put(tour, state, `m_${key}`, [x, y], [96, 101])); tour.step(player, state, 3, () => { player.getPacketSender().sendSong(Freeze.MUSIC.none, { fadeOutDelay: 0, fadeOutSpeed: 6, fadeInDelay: 0, fadeInSpeed: 0 }); });
  tour.step(player, state, 5, () => { state.mood = "still"; light(player, state, tour, true); (state.couples ?? []).forEach((npc, k) => { npc?.setNpcTransformationId(NPC[`m_${RINGED[k][0]}_still`]); npc?.setPositionToFace(S.at(95, 84)); }); near.forEach((npc, k) => { npc?.setNpcTransformationId(NPC[`m_${CROWD[k][0]}_still`]); npc?.setPositionToFace(S.at(95, 84)); }); });
}
function count(player, state, tour, wait) {
  for (const npc of state.couples ?? []) npc?.setNpcTransformationId(-1); Voice.load(player, ["vwake"]); player.getPacketSender().sendSong(Freeze.MUSIC.ball, { fadeOutDelay: 0, fadeOutSpeed: 60, fadeInDelay: 0, fadeInSpeed: 60 });
  state.balled = couples(tour, state, BALLED, ball); const npc = put(tour, state, "m_valcorin", ball(32, 38), ball(32, 24)); state.host = npc;
  tour.step(player, state, wait + 6, () => { tour.clear(player); move(npc, "valcorin", "invoke"); }); tour.step(player, state, wait + 8, () => { npc?.forceChat(SPOKEN.vwake); Voice.play(player, "vwake"); }); tour.step(player, state, wait + 17, () => move(npc, "valcorin", "dance"));
}
function four(player, state, tour) { ["isaura", "bellino", "orsello", "falena"].forEach((key, k) => put(tour, state, `m_${key}`, ball(29 + 2 * k, 28), ball(32, 20))); }
function bows(player, state, tour) { const death = put(tour, state, "m_death", ball(32, 41), ball(30, 36)); put(tour, state, "m_valcorin_bare", ball(35, 42), ball(32, 41)); tour.step(player, state, 2, () => { player.getPacketSender().sendSong(Freeze.MUSIC.none, { fadeOutDelay: 0, fadeOutSpeed: 60, fadeInDelay: 0, fadeInSpeed: 0 }); }); tour.step(player, state, 5, () => { death?.forceChat("Thank you. It was a lovely evening."); show(player, "lilies", ...ball(32, 41)); }); }
function rounds(player, state, tour) { const death = put(tour, state, "m_death", low(29, 25), low(29, 20)), him = put(tour, state, "m_corvane_free", low(33, 24), low(29, 25)); [[2, 24, 27], [4, 27, 23], [6, 31, 27], [8, 34, 23]].forEach(([t, x, y]) => tour.step(player, state, t, () => show(player, "lilies", ...low(x, y)))); tour.step(player, state, 4, () => death?.forceChat("Bed six. There you are.")); tour.step(player, state, 8, () => him?.forceChat("Good night. Good night. Good night.")); }
function leaves(player, state, tour) { [[92, 96], [100, 97], [96, 95], [90, 100], [103, 101], [94, 105]].forEach(([x, y], k) => tour.step(player, state, 1 + k, () => { show(player, "lilies", x, y); show(player, "porcelain", x, y); })); }
function together(player, state, tour) { couples(tour, state, BALLED, ball); const host = put(tour, state, "m_valcorin", ball(31, 28), ball(33, 28)); put(tour, state, "m_death", ball(33, 28), ball(31, 28)); for (const t of [2, 6]) tour.step(player, state, t, () => { move(host, "valcorin", "dance"); for (const [x, y] of [[30, 26], [34, 30], [32, 33]]) show(player, "confetti", ...ball(x, y)); }); tour.step(player, state, 5, () => host?.forceChat("From the beginning!")); }
function thanks(player, state, tour) { couples(tour, state, RINGED); const all = [["guest_red", 94, 98], ["guest_teal", 96, 98], ["guest_cat", 98, 98], ["guest_bauta", 100, 99]].map(([key, x, y]) => put(tour, state, `m_${key}`, [x, y], [96, 92])); all.forEach((npc, k) => tour.step(player, state, 3 + 2 * k, () => npc?.forceChat(`Thank you, ${player.getUsername()}.`))); tour.step(player, state, 4, () => show(player, "confetti", 96, 97)); }
function counts(player, state, tour) { const him = put(tour, state, "m_corvane", low(50, 30), low(48, 20)); ["One.", "Two.", "Three."].forEach((text, k) => tour.step(player, state, 3 + 2 * k, () => { him?.forceChat(text); if (k === 1) show(player, "smoke", ...low(52, 28)); })); }

const common = { help: "Watch a film of Mascarelle (again to stop)", area: S, returnTo: "mascarelle.tour-return" };
const tour = createTour({ ...common, command: "masktour", name: "Mascarelle", shots: SHOTS, voice: path.join(__dirname, "voice"), title: { title: "Mascarelle", under: "A city that has never gone home" }, credits: { title: "Mascarelle", under: "You are cordially invited. You always were." } });
let seen = () => {};
const onEnd = (listener) => { seen = listener; };
const endings = {
  stop: createTour({ ...common, name: "Mascarelle, silent", shots: STOP, title: { title: "The Last Dance", under: "You stop the music" }, credits: { title: "The city is quiet", under: "Everybody has gone home." }, after: (player) => seen(player, "stop") }),
  play: createTour({ ...common, name: "Mascarelle, dancing", shots: PLAY, title: { title: "The Last Dance", under: "You let it play" }, credits: { title: "The music plays", under: "It is still this evening." }, after: (player) => seen(player, "play") }),
};
const all = [tour, ...Object.values(endings)];
Mood.setScene((player) => { for (const film of all) { const state = film.stateOf(player); if (state) return state.mood ?? null; } return null; });
module.exports = { tour, endings, onEnd, isTouring: (player) => all.some((film) => film.isTouring(player)), register: (api) => { for (const film of all) film.register(api); } };

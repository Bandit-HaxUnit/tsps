"use strict";

/**
 * ::sanctour, a film of the city (areas/tour), and the three short ones that end a player's story: the truth told, the secret kept, the
 * seat taken. All of it is played in a Sanctevere of the player's own.
 */
const path = require("path");
const S = require("./Shared.Sanctevere");
const E = require("./Effects.Sanctevere");
const Mood = require("./Mood.Sanctevere");
const SPOKEN = require("./spoken.json");
const Voice = require("../tour/Voice.Tour");
const { createTour } = require("../tour/Tour");
const { NPC } = S;

/** The rooms, in the city's own tiles. */
const room = (name) => (x, y, ...rest) => [S.ROOMS[name].x - S.BASE.x + x, S.ROOMS[name].y - S.BASE.y + y, ...rest], under = room("under"), chapel = room("chapel"), hall = room("hall");
const SHOTS = [
  { name: "svgate", ticks: 13, caption: "Sanctevere. The gate has stood open for two thousand years. Nobody here has ever locked a door.", stand: [96, 54], before: city, play: pilgrims, from: [96, 38, 420], to: [96, 48, 520], look: [96, 70, 260], lookTo: [96, 90, 420], level: true },
  { name: "svmarket", ticks: 11, caption: "The bread is free. The soup is free. If you have no shoes, someone will find you a pair that fits.", stand: [92, 60], before: city, from: [87, 52, 640], to: [99, 52, 600], look: [94, 59, 60], level: true },
  { name: "svroad", ticks: 13, caption: "All roads go up. And at the top of them all stands the Cathedral of the Unbroken Ring.", stand: [96, 78], before: city, play: birds, from: [96, 66, 420], to: [96, 80, 700], look: [96, 95, 500], lookTo: [96, 100, 900], level: true },
  { name: "svnave", ticks: 12, caption: "Hierarch Ansgar will bless you, if you ask. They mean every word. Remember that about them.", stand: [96, 114], before: city, mood: "nave", play: blesses, from: [96, 104, 420], to: [96, 116, 300], look: [96, 126, 200], level: true },
  { name: "svfaces", ticks: 13, caption: "Forty-three Hierarchs have ruled in Sanctevere. Here they all are. Take your time. Look at them closely.", stand: [71, 74], before: city, mood: "nave", from: [68, 76, 215], to: [66, 76, 215], look: [66, 78, 195], lookTo: [69, 78, 195], level: true },
  { name: "svtobias", ticks: 13, caption: "This is where Tobias lives. He makes the candles. He talks to everybody.", stand: [62, 57], before: city, play: vanishes, waits: 7, from: [61, 57, 300], to: [62, 57, 230], look: [65, 56, 90], level: true },
  { name: "svnobody", ticks: 9, caption: "No. There has never been a candlemaker. You must be tired.", stand: [62, 57], before: city, play: empty, from: [62, 57, 230], to: [62, 56, 200], look: [65, 56, 70], level: true },
  { name: "svrest", ticks: 11, caption: "When you are tired, they give you a bed, and a warm drink. It is the gentlest thing they do.", stand: [138, 73], before: city, mood: "nave", from: [134, 73, 260], to: [137, 73, 210], look: [140, 74, 80], level: true },
  { name: "svcrypts", ticks: 12, caption: "Under the choir there are seven tombs, and seven hundred candles. The dead must do a great deal of reading.", stand: under(33, 6), before: city, mood: "crypts", from: under(33, 5, 380), to: under(33, 9, 300), look: under(33, 16, 60), level: true },
  { name: "svworks", ticks: 14, caption: "And under that... no. Nobody is hurt down here. They are only very tired, and then they are not.", stand: under(34, 36), before: city, mood: "works", play: worked, from: under(34, 31, 380), to: under(34, 36, 300), look: under(34, 46, 80), level: true },
  { name: "svfirst", ticks: 19, caption: "It has been a good peace. Someone has been paying for it. And someone has kept the books.", stand: hall(32, 29), before: city, mood: "hall", play: waiting, waits: 6, from: hall(32, 18, 420), to: hall(32, 30, 240), look: hall(32, 40, 170), level: true },
  { name: "svbell", ticks: 13, caption: "There is a bell that no one rings. You will be told not to ask why. So. Whom will you ask?", stand: [96, 84], before: city, mood: "smoke", play: birds, from: [90, 70, 500], to: [84, 78, 900], look: [94, 98, 700], lookTo: [95, 100, 1000], level: true },
];
const EXPOSE = [
  { name: "svexposea", ticks: 12, caption: "The other rope had dust on it. It came away in your hands. And then, for the first time in two thousand years, the great bell rang.", stand: [98, 99], before: city, mood: "nave", play: rings, from: [98, 104, 360], to: [99, 102, 300], look: [102, 97, 160], level: true },
  { name: "svexposeb", ticks: 14, caption: "They came up by the crypt stair, one at a time, holding on to the wall. It was a bright morning. Nobody had told them that it would be.", stand: [96, 88], before: city, play: freed, from: [99, 82, 330], to: [93, 82, 300], look: [96, 90, 110], level: true },
  { name: "svexposec", ticks: 14, caption: "By evening, three towns had shut their gates. And a child of nine sat on the steps, and undid the knots in a very long piece of string.", stand: [98, 62], before: city, play: untied, from: [95, 67, 330], to: [97, 65, 200], look: [99, 60, 75], level: true },
];
const KEEP = [
  { name: "svkeepa", ticks: 11, caption: "You helped them up. They weighed almost nothing. They thanked you, and asked whether you would mind passing them their face.", stand: hall(32, 32), before: city, mood: "hall", play: refaced, from: hall(29, 32, 330), to: hall(31, 34, 240), look: hall(32, 39, 150), level: true },
  { name: "svkeepb", ticks: 13, caption: "In the morning there was a new Hierarch. The people wept for joy. So like the others, they said. So very like.", stand: [96, 112], before: city, mood: "nave", play: acclaimed, from: [92, 112, 420], to: [96, 114, 330], look: [96, 126, 200], level: true },
  { name: "svkeepc", ticks: 13, caption: "There has been no war. Nobody is hungry. And one Friday a month, you find that you have something to do on the other side of the city.", stand: [62, 57], before: city, mood: "smoke", play: empty, from: [62, 56, 200], to: [61, 57, 330], look: [65, 56, 70], level: true },
];
const SEAT = [
  { name: "svseata", ticks: 12, caption: "The robe had been taken in, and let down, forty-three times. The tailor did not ask who you were. He only asked you to stand up straight.", stand: [96, 122], before: city, mood: "nave", from: [93, 124, 330], to: [95, 127, 260], look: [95, 137, 150], level: true },
  { name: "svseatb", ticks: 13, caption: "The knights knelt. All of them, all at once, the whole length of the road. It is a sound like rain.", stand: [96, 80], before: city, play: kneels, from: [96, 72, 260], to: [96, 78, 420], look: [96, 86, 90], lookTo: [96, 92, 300], level: true },
  { name: "svseatc", ticks: 14, caption: "You will do it better. You will be kinder. And each month somebody will bring you a list, and tell you that you need not read it.", stand: [96, 126], before: city, mood: "nave", play: listed, from: [99, 128, 340], to: [98, 130, 280], look: [95, 137, 150], level: true },
];

/** The first shot opens a city of the player's own. */
const PEOPLE = { tobias: [[65, 56], [61, 57]], wren: [[99, 60], [99, 66]], jessamy: [[72, 57], [72, 50]] };
function open(player, state, tour) {
  if (state.scene) return; const a = S.world(0, 0), b = S.world(191, 191), box = ({ x, y }) => [x, x + 63, y, y + 63, 0];
  state.scene = tour.scenes.open(player, "Sanctevere tour", [[a.x, b.x, a.y, b.y, 0], ...Object.values(S.ROOMS).map(box)]); state.people = {};
  for (const [key, [tile, to]] of Object.entries(PEOPLE)) state.people[key] = put(tour, state, key, tile, to); crowd(tour, state, [["c0", 91, 58], ["c1", 98, 56], ["c4", 88, 61], ["c6", 100, 53], ["knight", 94, 51], ["knight", 98, 51]], [94, 57]);
}
function city(player, state, tour) { state.mood = this.mood ?? "day"; open(player, state, tour); }
/** Somebody in the scene, on [x, y], looking at [x, y]. */
function put({ scenes }, state, key, [x, y], [u, v]) {
  const at = S.world(x, y), to = S.world(u, v), npc = scenes.actor(state.scene, NPC[`sv_${key}`], [at.x, at.y, 0], [to.x, to.y], { wanderRadius: 0 });
  if (npc) { for (const flag of ["combat:no-retaliate", "interaction:keep"]) npc.setFlag(flag); npc.setScriptedMovement?.(true); } return npc;
}
const crowd = (tour, state, list, to) => list.map(([key, x, y]) => put(tour, state, key, [x, y], to));
const move = (npc, build, name) => { if (npc) E.pose(npc, build, name); }, show = (player, name, [x, y], options) => E.graphic([player], name, S.at(x, y), options), says = (npc, text) => npc?.forceChat(text), off = (npc) => { if (npc) S.api().removeNpc(npc); };
function pilgrims(player, state, tour) { const all = crowd(tour, state, [["c6", 95, 58], ["c7", 97, 60]], [96, 80]); tour.step(player, state, 6, () => says(all[0], "Look at it. LOOK at it.")); }
function birds(player, state, tour) { for (const t of [3, 7]) tour.step(player, state, t, () => { for (const [x, y] of [[90, 88], [103, 90]]) show(player, "doves", [x, y], { height: 200 }); }); }
function blesses(player, state, tour) { const them = put(tour, state, "ansgar_free", [96, 124], [96, 114]); crowd(tour, state, [["c1", 94, 119], ["c7", 98, 119], ["c4", 96, 118]], [96, 126]); tour.step(player, state, 5, () => { move(them, "hierarch", "invoke"); show(player, "mend", [96, 119]); }); }
function vanishes(player, state, tour, wait) { const { tobias } = state.people; tour.step(player, state, 5, () => says(tobias, "Hello! Mind the vat!")); tour.step(player, state, wait + 6, () => { state.guests = crowd(tour, state, [["keeper", 64, 57], ["keeper2", 65, 57]], [65, 56]); }); }
function empty(player, state) { for (const npc of [state.people.tobias, ...(state.guests ?? [])]) off(npc); state.people.tobias = null; state.guests = []; }
function worked(player, state, tour) { crowd(tour, state, [["keeper", ...under(32, 41)], ["prisoner", ...under(35, 41)]], under(34, 30)); tour.step(player, state, 6, () => show(player, "steam", under(26, 35))); }
function waiting(player, state, tour, wait) { Voice.load(player, ["firwake"]); const them = put(tour, state, "first", hall(32, 39), hall(32, 45)); tour.step(player, state, wait + 6, () => { tour.clear(player); them?.setPositionToFace(S.at(...hall(32, 22))); }); tour.step(player, state, wait + 7, () => { says(them, SPOKEN.firwake); Voice.play(player, "firwake"); }); }
function rings(player, state, tour) { put(tour, state, "hob", [100, 98], [102, 96]); for (const t of [4, 7, 10]) tour.step(player, state, t, () => { E.sound([player], 1959); show(player, "bell", [102, 97], { height: 60 }); E.shake([player], 2); }); }
function freed(player, state, tour) { const all = crowd(tour, state, [["prisoner", 94, 91], ["tobias", 96, 90], ["prisoner", 98, 92], ["c2", 92, 88], ["roswitha", 101, 89]], [96, 82]); tour.step(player, state, 6, () => says(all[1], "...It's warm!")); birds(player, state, tour); }
function untied(player, state, tour) { const all = crowd(tour, state, [["c3", 101, 58], ["c5", 103, 59]], [102, 62]); tour.step(player, state, 3, () => says(all[0], "You KNEW!")); tour.step(player, state, 6, () => says(all[1], "So did you!")); tour.step(player, state, 11, () => says(state.people.wren, "...forty-three. Forty-four.")); }
function refaced(player, state, tour) { const old = put(tour, state, "azrekhan_free", hall(32, 38), hall(32, 32)); tour.step(player, state, 8, () => { show(player, "unmask", hall(32, 38)); off(old); put(tour, state, "first_free", hall(32, 38), hall(32, 32)); }); }
function acclaimed(player, state, tour) { const them = put(tour, state, "first_free", [96, 125], [96, 114]), all = crowd(tour, state, [["c0", 94, 119], ["c5", 98, 119], ["c1", 95, 117], ["isaure", 99, 123]], [96, 126]); tour.step(player, state, 5, () => { move(them, "hierarch", "invoke"); show(player, "mend", [96, 119]); }); tour.step(player, state, 8, () => says(all[1], "So like the others!")); }
function kneels(player, state, tour) { const all = [82, 85, 88].flatMap((y) => [[93, y, 96], [99, y, 96]]).map(([x, y, u]) => put(tour, state, "knight", [x, y], [u, y])); tour.step(player, state, 5, () => { for (const k of all) move(k, "ringknight", "dance"); }); tour.step(player, state, 9, () => says(all[2], "Your Holiness.")); }
function listed(player, state, tour) { const them = put(tour, state, "isaure", [97, 134], [95, 137]); tour.step(player, state, 9, () => says(them, "You needn't read it.")); }

const common = { help: "Watch a film of Sanctevere (again to stop)", area: S, returnTo: "sanctevere.tour-return" };
const tour = createTour({ ...common, command: "sanctour", name: "Sanctevere", shots: SHOTS, voice: path.join(__dirname, "voice"), title: { title: "Sanctevere", under: "You are expected" }, credits: { title: "Sanctevere", under: "Go in the light." } });
let seen = () => {};
const onEnd = (listener) => { seen = listener; };
const film = (key, shots, title, credits) => createTour({ ...common, name: `Sanctevere, ${key}`, shots, title, credits, after: (player) => seen(player, key) });
const endings = {
  expose: film("expose", EXPOSE, { title: "The Unbroken Ring", under: "You ring the bell" }, { title: "Forty-five", under: "And counting." }), keep: film("keep", KEEP, { title: "The Unbroken Ring", under: "You say nothing" }, { title: "Peace", under: "It is so quiet here." }),
  seat: film("seat", SEAT, { title: "The Unbroken Ring", under: "You sit down" }, { title: "Forty-fourth of the line", under: "It fits." }),
};
const all = [tour, ...Object.values(endings)];
Mood.setScene((player) => { for (const one of all) { const state = one.stateOf(player); if (state) return state.mood ?? null; } return null; });
module.exports = { tour, endings, onEnd, isTouring: (player) => all.some((one) => one.isTouring(player)), register: (api) => { for (const one of all) one.register(api); } };

"use strict";

/** ::clawtour, a film of the Gilded Claw (areas/tour), played in a Strip of the player's own. */
const path = require("path");
const S = require("./Shared.GildedClaw");
const E = require("./Effects.GildedClaw");
const R = require("./Rules.GildedClaw");
const { SIGHT } = require("./Guards.GildedClaw");
const { createTour } = require("../tour/Tour");
const { FOLK, GUESTS } = require("./People.GildedClaw");

const AREA = { core: S.core, at: S.at, world: (x, y, z = 0) => ({ x: S.BASE.x + x, y: S.BASE.y + y, z }) };
const SHOTS = [
  { name: "gcstrip", ticks: 13, caption: "The Gilded Claw. It is always night here, and so far nobody has complained.", stand: [96, 66], before: street, from: [96, 48, 330], to: [96, 58, 560], look: [96, 84, 330], level: true },
  { name: "gcfountain", ticks: 12, caption: "He's proud of the fountain. More people leave through it than you would think.", stand: [96, 68], before: street, play: splash, from: [84, 66, 420], to: [89, 66, 330], look: [96, 76, 190], level: true },
  { name: "gcfloor", ticks: 13, caption: "The drinks are free. Everything else was yours when you came in.", stand: [96, 98], before: street, play: calls, from: [84, 94, 560], to: [108, 94, 480], look: [96, 106, 120], level: true },
  { name: "gcvermeil", ticks: 14, caption: "This is Mr. Vermeil. He used to burn villages. He says that this is the same, only with a piano.", stand: [96, 118], before: street, play: bows, from: [96, 114, 620], to: [95, 119, 520], look: [95, 130, 330], level: true },
  { name: "gcnoodle", ticks: 13, caption: "Across the road is a noodle shop where nobody has ever ordered noodles. Six people are looking at the back of a menu.", stand: [62, 53], before: street, from: [70, 41, 520], to: [66, 42, 380], look: [62, 50, 90], level: true },
  { name: "gccrew", ticks: 13, caption: "A locksmith. A strong man. A soprano. A gnome, a gambler, and a ferret. What could possibly go wrong?", stand: [62, 53], before: street, play: chatter, from: [58, 44, 260], to: [66, 44, 240], look: [63, 50, 100], level: true },
  { name: "gcguards", ticks: 13, caption: "Behind the velvet it's all corridors, and guards. They walk up. They walk down. Now and then one of them thinks he heard something.", stand: [70, 95], before: street, play: patrols, from: [75, 96, 230], to: [73, 95, 210], look: [64, 95, 90], level: true },
  { name: "gcsmoke", ticks: 12, caption: "You'll have a plan, of course. Hold on to it. It should last about a minute.", stand: [70, 124], before: street, play: bang, from: [65, 121, 330], to: [68, 121, 280], look: [75, 127, 70], level: true },
  { name: "gchoard", ticks: 15, caption: "And at the very bottom are eleven tons of gold, and one small coin that somebody would like to have back.", stand: [96, 126], before: street, from: [83, 139, 380], to: [87, 139, 300], look: [96, 144, 130], level: true },
  { name: "gclast", ticks: 13, caption: "So come in. Sit down. Don't look at the window. ...Are you looking at the window?", stand: [70, 62], before: street, from: [80, 64, 700], to: [68, 60, 300], look: [62, 52, 200], level: true },
];

/** The first shot opens a Strip of the player's own, with everybody in it. */
function street(player, state, tour) {
  if (state.scene) return; const a = AREA.world(0, 0), b = AREA.world(191, 191); state.scene = tour.scenes.open(player, "Gilded Claw tour", [[a.x, b.x, a.y, b.y, 0]]); state.people = {};
  for (const [key, [, , tile, look]] of Object.entries(FOLK)) state.people[key] = put(tour, state, key, tile, look); GUESTS.forEach(([key, , tile]) => put(tour, state, key, tile, [96, 106])); state.people.vermeil = put(tour, state, "vermeil", [94, 129], [96, 110]);
}
function put({ scenes }, state, key, [x, y], [u, v]) { const at = AREA.world(x, y), to = AREA.world(u, v), npc = scenes.actor(state.scene, S.NPC[`gc_${key}`], [at.x, at.y, 0], [to.x, to.y], { wanderRadius: 0 }); if (npc) { for (const flag of ["combat:no-retaliate", "interaction:keep"]) npc.setFlag(flag); npc.setScriptedMovement?.(true); } return npc; }
const show = (player, name, [x, y]) => E.graphic([player], name, S.at(x, y)), says = (npc, text) => npc?.forceChat(text), walk = (npc, dx, dy) => { const l = npc && S.local(npc.getLocation()); if (l) npc.getMovementQueue().walkStep(dx, dy); };
function splash(player, state, tour) { tour.step(player, state, 5, () => { show(player, "splash", [96, 74]); E.sound([player], 2496); }); tour.step(player, state, 8, () => { state.wet = put(tour, state, "guest4", [94, 70], [90, 66]); says(state.wet, "...It was red. I'm sure it was red."); }); }
function calls(player, state, tour) { const { dealer, waiter, dealer2 } = state.people; tour.step(player, state, 3, () => says(waiter, "Free drinks! Free drinks!")); tour.step(player, state, 6, () => says(dealer, "The dragon! ...No, my mistake.")); tour.step(player, state, 9, () => says(dealer2, "The house has nineteen.")); }
function bows(player, state, tour) { const him = state.people.vermeil; tour.step(player, state, 5, () => { if (him) E.pose(him, "invoke"); says(him, "Good evening! Lose generously!"); }); }
function chatter(player, state, tour) { const { fizzwick, biscuit, celestine } = state.people; tour.step(player, state, 5, () => says(celestine, "La la LA!")); tour.step(player, state, 8, () => says(biscuit, "Eep!")); tour.step(player, state, 10, () => says(fizzwick, "Nobody move. ...It's fine.")); }
/** The light of a guard who walks east: the floor in front, as far as the room goes (in a job: Guards.shine). */
function light(player, npc) { const at = npc && S.local(npc.getLocation()); if (!at) return; const [x, y] = at, room = R.roomAt(x, y); for (let d = 0; d <= SIGHT; d++) for (let v = -Math.floor(d * .7); v <= d * .7; v++) if (R.roomAt(x + d, y + v) === room) E.graphic([player], `lit_${d <= 2 ? "near" : d <= 5 ? "mid" : "far"}`, S.at(x + d, y + v)); }
function patrols(player, state, tour) { const one = put(tour, state, "guard2", [63, 95], [74, 95]), two = put(tour, state, "guard", [70, 97], [70, 95]); for (let t = 2; t < 12; t++) tour.step(player, state, t, () => { walk(one, 1, 0); light(player, one); }); tour.step(player, state, 9, () => says(two, "Hm? ...No.")); }
function bang(player, state, tour) { const f = put(tour, state, "fizzwick", [76, 124], [74, 127]), p = put(tour, state, "pip", [72, 123], [74, 127]); tour.step(player, state, 3, () => says(p, "Quietly, please.")); tour.step(player, state, 5, () => says(f, "Of course! Quietly!")); tour.step(player, state, 7, () => { show(player, "bang", [74, 128]); E.sound([player], 2512); E.shake([player], 5); }); tour.step(player, state, 8, () => show(player, "smoke", [74, 128])); tour.step(player, state, 10, () => says(f, "...That was the quiet one.")); }

const tour = createTour({ command: "clawtour", help: "Watch a film of the Gilded Claw (again to stop)", name: "The Gilded Claw", area: AREA, shots: SHOTS, returnTo: "gildedclaw.tour-return", voice: path.join(__dirname, "voice"), title: { title: "The Gilded Claw", under: "Everybody is welcome in" }, credits: { title: "The Gilded Claw", under: "Out is through the fountain." } });
module.exports = { SHOTS, tour, isTouring: tour.isTouring, register: (api) => tour.register(api) };

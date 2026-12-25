"use strict";

/**
 * The sealed Low Quarter: six locks one after another, each with its answer beside it, and the doctor behind the last.
 *   masks    a rack of four and a riddle that differs from player to player: hold up the right one
 *   mirrors  turn them until the lantern's light falls into the glass eye. Don't stand in it
 *   smoke    three rows of vents that breathe in turn; the valve on the far side shuts them
 *   dance    a floor over deep water: the music box shows the steps, and any other plate throws you back
 *   bells    a sheet of music that plays itself; strike what you heard
 *   jars     a recipe: three of five, in order. Then the last door opens, and so does the lift by the stairs
 * What is solved stays solved. Every door opens from its far side, the stairs always go up, and nothing the rooms do can kill.
 */
const S = require("./Shared.Mascarelle");
const E = require("./Effects.Mascarelle");
const Creatures = require("./Creatures.Mascarelle");
const Services = require("./Services.Mascarelle");
const Story = require("./Story.Mascarelle");

const { rooms: ROOMS, doors: DOORS, lantern: LANTERN, eye: EYE, mirrors: MIRRORS, bands: BANDS, dance: DANCE, bells: BELLS } = S.PLACE;
const BEAK = 50722, LIFTS = { up: [35, 10], down: [55, 47] };
const memory = new WeakMap();                                  // what is only remembered while somebody is about: { mask, steps, tune, struck, jars }
const mind = (player) => { if (!memory.has(player)) memory.set(player, { mask: null, struck: [], jars: [] }); return memory.get(player); };
const here = (player) => S.within(player.getLocation(), S.BELOW);
const inRoom = (player, name) => { const l = here(player), r = ROOMS[name]; return Boolean(l) && l[0] >= r[0] && l[0] <= r[2] && l[1] >= r[1] && l[1] <= r[3]; };
const people = (name) => S.present((p) => E.alive(p) && !p.getPrivateArea?.() && inRoom(p, name));
const box = (player, ...texts) => S.say(player, texts.map((text) => ["box", text]));
const note = (player, text) => player.sendMessage(`<col=7a1f1f>${text}</col>`);
const at = (event) => { const l = event.object?.getLocation?.() ?? event.location; return l ? S.within(l, S.BELOW) : null; };
/** A trap hurts, but it leaves somebody on their feet: with little left they are brought back to `back` instead. */
function sting(player, damage, back, said) {
  const left = player.getHitpoints(), amount = E.roll(damage);
  if (left - amount > 8) { E.hurt(player, amount); return; }
  if (left > 9) E.hurt(player, left - 9);
  Services.go(player, S.under(...back), said);
}
function solve(player, room, said) { if (!Story.open(player, room)) return; E.graphic([player], "mend", player.getLocation()); note(player, said); }

// ---------------------------------------------------------------- the doors
const DOOR_OF = { mask: "mask", mirror: "mirror", smoke: "smoke", dance: "dance", bells: "bells", lab: "lab", boss: "lab" };
const HINTS = {
  mirror: "A glass eye as big as your head, set in iron. It is looking for something behind you. It doesn't blink; it is waiting for some light.",
  smoke: "The lock is so hot that you can't touch it. As long as the vents are open it will stay hot.",
  dance: "The door is all gilt and has no lock. Two footprints are worn into the step, side by side. It is for people who have crossed the floor.",
  bells: "Lines are scored into the door, five of them, with nothing written on them yet.",
  lab: "The Doctor's door. A small basin is let into it, dry, with a stain at the bottom. Something ought to be poured in here.",
};
function door(event) {
  const t = at(event); if (!t) return false;
  const name = Object.keys(DOORS).find((key) => { const [piece, x, y] = DOORS[key]; return S.ours(event, piece) && Math.abs(t[0] - x) <= 2 && Math.abs(t[1] - y) <= 2; }); if (!name) return false;
  const { player } = event, [, , , , near, far] = DOORS[name], l = here(player); if (!l) return false;
  const beyond = Math.hypot(l[0] - far[0], l[1] - far[1]) < Math.hypot(l[0] - near[0], l[1] - near[1]);
  if (beyond) { Services.go(player, S.under(...near)); return true; }
  if (Story.opened(player, DOOR_OF[name])) {
    if (name === "boss") { doctorsDoor(player); return true; }
    Services.go(player, S.under(...far)); return true;
  }
  if (name === "mask") holdUp(player); else box(player, HINTS[name]); return true;
}
function doctorsDoor(player) {
  if (Story.of(player).corvane) { Services.go(player, S.under(...DOORS.boss[5])); return; }
  S.say(player, [["box", "Behind the door somebody is counting beds aloud. The voice is quite calm. It has got to four thousand and eleven, and begins again."]], () => S.choose(player, ["Go in.", () => { Services.close(player); Services.go(player, S.under(...DOORS.boss[5]), "He has his back to you. He hasn't noticed you yet."); }], ["Not yet.", () => Services.close(player)]));
}

// ---------------------------------------------------------------- one: the masks
const MASKS = [["The laughing mask", "'I was at every feast and never ate. I am loudest where there is least to be glad of. Show me to me.'"], ["The weeping mask", "'I water no garden. I was painted once, and I have not stopped since. Show me to me.'"], ["The sleeping mask of gold", "'I am worth more than any face I cover. I have not opened my eyes, because I know what I would see. Show me to me.'"], ["The mask with the beak", "'I came to every bed and none of them was mine. They smelled flowers, and knew what I was. Show me to me.'"]];
const riddle = (player) => MASKS[Story.of(player).riddle][1];
function rack(event) {
  if (!S.ours(event, "maskrack")) return false; const { player } = event;
  S.say(player, [["box", "Four masks hang here, on hooks meant for keys."]], () => S.choose(player, ...MASKS.map(([name], k) => [name, () => { Services.close(player); mind(player).mask = k; player.sendMessage(`You take down ${name[0].toLowerCase()}${name.slice(1)}. It is lighter than it looks.`); }])));
  return true;
}
function holdUp(player) {
  const { mask } = mind(player), asks = `The door has a face. Its lips move, and there is hardly any breath in it: ${riddle(player)}`;
  if (mask === null) { box(player, asks, "It is looking past you, at the rack on the wall."); return; }
  S.say(player, [["box", asks]], () => S.choose(player, [`Hold up ${MASKS[mask][0][0].toLowerCase()}${MASKS[mask][0].slice(1)}.`, () => {
    Services.close(player); mind(player).mask = null;
    if (mask === Story.of(player).riddle) { solve(player, "mask", "The face in the door shuts its eyes, and the door lets go of the wall."); return; }
    E.graphic([player], "wrong", player.getLocation()); sting(player, [6, 12], [31, 6], "You come to at the foot of the stairs."); player.sendMessage("The door bites. It spits the mask out, and you hear it land back on its hook.");
  }], ["Think about it.", () => Services.close(player)]));
}

// ---------------------------------------------------------------- two: the mirrors
const START = [1, 1, 0, 0, 1, 0], glasses = MIRRORS.map(([x, y], k) => ({ x, y, face: START[k], shown: null }));
function face(glass, way) {
  if (glass.face === way && (glass.shown || way === 0)) return; const { GameObject, ObjectManager } = S.core(), next = new GameObject(S.LOC.turnmirror, S.under(glass.x, glass.y), 10, way, null);
  if (glass.shown) ObjectManager.replaceInPlace(glass.shown, next); else ObjectManager.register(next, true); glass.shown = next; glass.face = way;
}
/** Where the light goes: [x, y, "ew" or "ns"] for each tile, and whether it ends in the eye. */
function beam() {
  const [x0, y0, x1, y1] = ROOMS.mirrors, tiles = []; let [x, y] = LANTERN, dx = 1, dy = 0;
  for (let k = 0; k < 80; k++) {
    x += dx; y += dy; if (x === EYE[0] && y === EYE[1]) return { tiles, seen: true }; if (x < x0 || x > x1 || y < y0 || y > y1) break;
    const glass = glasses.find((g) => g.x === x && g.y === y);
    if (glass) { [dx, dy] = glass.face % 2 === 0 ? [dy, dx] : [-dy, -dx]; continue; }
    if (S.core().RegionManager.blocked(S.under(x, y), null)) break; tiles.push([x, y, dx ? "ew" : "ns"]);
  }
  return { tiles, seen: false };
}
let lit = 0;
function light() {
  const all = people("mirrors"); if (!all.length) { if (lit) { glasses.forEach((g, k) => face(g, START[k])); lit = 0; } return; }
  if (lit++ % 5) return; const { tiles, seen } = beam();
  for (const [x, y, way] of tiles) E.graphic(all, `beam_${way}`, S.under(x, y));
  for (const p of all) { const [x, y] = here(p); if (tiles.some(([a, b]) => a === x && b === y)) { E.graphic(all, "sunburst", p.getLocation()); sting(p, [3, 7], [5, 29], "The light throws you back against the wall."); p.sendMessage("The light goes through you like a hot wire. Step out of it!"); } if (seen) solve(p, "mirror", "The light falls into the glass eye. It narrows, and behind you iron bars slide out of the door."); }
}
function turn(event) {
  if (!S.ours(event, "turnmirror")) return false; const t = at(event), glass = t && glasses.find((g) => g.x === t[0] && g.y === t[1]); if (!glass) return false;
  event.player.performAnimation(new (S.core().Animation)(832)); face(glass, 1 - glass.face); lit = 0; E.later(1, () => { lit = 0; light(); }); return true;
}

// ---------------------------------------------------------------- three: the smoke
const BREATH = 15, BLOWS = 5, WARNS = 2;
let clock = 0;
function smoke() {
  const all = people("smoke").filter((p) => !Story.opened(p, "smoke")); if (!all.length) return;
  BANDS.forEach((band, k) => {
    const t = (clock + k * 5) % BREATH, rows = Array.from({ length: 10 }, (_, y) => 33 + y);
    if (t === 0) { for (const x of band) for (const y of rows) if ((x + y) % 2) E.graphic(all, "mark", S.under(x, y)); return; }
    if (t < WARNS || t >= WARNS + BLOWS) return;
    if ((t - WARNS) % 2 === 0) for (const x of band) for (const y of rows) if ((x + y + t) % 3 === 0) E.graphic(all, "smoke", S.under(x, y));
    for (const p of all) if (here(p) && here(p)[0] >= band[0] && here(p)[0] <= band[1]) { const beaked = [...p.getEquipment().getItems()].some((i) => i?.getId?.() === BEAK); sting(p, beaked ? [2, 4] : [5, 9], [4, 34], "You crawl out of the smoke the way you came, and lie there coughing."); }
  });
}
function valve(event) { if (!S.ours(event, "valve")) return false; const { player } = event; if (Story.opened(player, "smoke")) { player.sendMessage("It is shut. The iron is almost cool."); return true; } player.performAnimation(new (S.core().Animation)(832)); solve(player, "smoke", "You turn it with your whole weight. The vents sigh, one row after another, and are still."); return true; }

// ---------------------------------------------------------------- four: the dance floor
const [FX0, FY0, FX1, FY1] = DANCE, BEFORE = [11, 47];
/** One step at a time from the south side to the north, never beside where it has already been. */
function steps() {
  let x = S.random(FX0 + 1, FX1 - 1); const out = [[x, FY0]];
  for (let y = FY0; y <= FY1; y++) { if (y > FY0) out.push([x, y]); if (y === FY1 || (y - FY0) % 2 === 0) continue; const way = x <= FX0 + 1 ? 1 : x >= FX1 - 1 ? -1 : S.pick([-1, 1]), far = S.random(1, 3); for (let k = 0; k < far && x + way >= FX0 && x + way <= FX1; k++) { x += way; out.push([x, y]); } }
  return out;
}
const pathOf = (player) => (mind(player).steps ??= steps());
function wind(event) {
  if (!S.ours(event, "musicbox")) return false; const { player } = event, path = pathOf(player), him = mind(player); if (him.winding > clock) { player.sendMessage("It is still playing."); return true; }
  him.winding = clock + path.length + 3; player.sendMessage("A very small porcelain couple comes up out of the lid and begins to turn. Out on the floor, plates light up under nobody's feet.");
  path.forEach(([x, y], k) => E.later(1 + k, () => { if (inRoom(player, "dance")) E.graphic([player], "step", S.under(x, y)); })); return true;
}
function floor() {
  for (const p of people("dance")) {
    const [x, y] = here(p), him = mind(p), was = him.was; him.was = [x, y]; if (Story.opened(p, "dance")) continue;
    if (y > FY1) { solve(p, "dance", "You are across. Behind you every plate rings once, like a glass, and settles."); continue; }
    if (y < FY0 || x < FX0 || x > FX1) continue;
    const path = pathOf(p), good = (u, v) => path.some(([a, b]) => a === u && b === v), over = was && Math.abs(was[0] - x) % 2 === 0 && Math.abs(was[1] - y) % 2 === 0 && Math.max(Math.abs(was[0] - x), Math.abs(was[1] - y)) === 2 ? [(was[0] + x) / 2, (was[1] + y) / 2] : null;
    if (good(x, y) && (!over || over[1] < FY0 || good(...over))) continue;
    E.graphic(people("dance"), "splash", p.getLocation()); him.was = null; Services.go(p, S.under(...BEFORE), "The plate tips. The water is very cold, and something in it helps you out again on the side you came from."); sting(p, [5, 10], BEFORE);
  }
}

// ---------------------------------------------------------------- five: the bells
const RINGS = [1959, 1960, 1961, 1962, 1963], WORDS = ["the largest", "the large", "the middle", "the small", "the smallest"];
const tuneOf = (player) => (mind(player).tune ??= Array.from({ length: 5 }, () => S.random(0, 4)).reduce((out, k) => [...out, k === out.at(-1) ? (k + 1) % 5 : k], []));
const ring = (players, k) => { E.graphic(players, "note", S.under(...BELLS[k]), { height: 190 }); E.sound(players, RINGS[k]); };
function listen(event) {
  if (!S.ours(event, "score")) return false; const { player } = event, him = mind(player); if (him.playing > clock) { player.sendMessage("Listen. It hasn't finished."); return true; }
  him.playing = clock + 12; him.struck = []; player.sendMessage("The notes stand up from the paper, one after another, and each goes to its bell.");
  tuneOf(player).forEach((k, n) => E.later(2 + 2 * n, () => { if (inRoom(player, "bells")) { ring([player], k); player.sendMessage(`...${WORDS[k]}...`); } })); return true;
}
function strike(event) {
  const k = [0, 1, 2, 3, 4].find((n) => S.ours(event, `bell${n}`)); if (k === undefined) return false; const { player } = event, him = mind(player), tune = tuneOf(player);
  player.performAnimation(new (S.core().Animation)(832)); ring(people("bells"), k); if (Story.opened(player, "bells")) return true;
  him.struck.push(k); if (him.struck.every((n, j) => n === tune[j])) { if (him.struck.length === tune.length) { him.struck = []; solve(player, "bells", "The fifth note hangs in the air. Then, for the first time in a hundred years, the tune is allowed to end. A door opens."); } return true; }
  him.struck = []; player.sendMessage("That wasn't it. The wrong note goes down into the walls, and something in there wakes up.");
  if (!(him.rats > clock)) { him.rats = clock + 40; const l = player.getLocation(); E.later(1, () => { if (inRoom(player, "bells")) Creatures.call("rats", S.under(28, 51), player, 80); }); E.graphic(people("bells"), "wrong", l); }
  return true;
}

// ---------------------------------------------------------------- six: the jars
const JARS = { lily: ["the white lilies", "a flower for the dead"], ash: ["the ash", "what is left of the beds"], wine: ["the red wine", "something from the Count's own table"], salt: ["the lagoon salt", "all the tears of the city"], gold: ["the gold leaf", "the only thing they ever gave us"] };
const RECIPES = [["lily", "salt", "wine"], ["ash", "wine", "gold"], ["gold", "lily", "ash"], ["salt", "ash", "lily"]];
const recipeOf = (player) => RECIPES[Story.of(player).riddle];
function jar(event) {
  const key = Object.keys(JARS).find((name) => S.ours(event, `herb_${name}`)); if (!key) return false; const { player } = event, him = mind(player);
  if (him.jars.length >= 3) him.jars = []; him.jars.push(key); player.performAnimation(new (S.core().Animation)(832)); player.sendMessage(`You take some of ${JARS[key][0]}. In your bowl: ${him.jars.map((name) => JARS[name][0]).join(", then ")}.`); return true;
}
function mix(event) {
  if (!S.ours(event, "alembic")) return false; const { player } = event, him = mind(player), l = here(player); if (!l || !inRoom(player, "apothecary")) { box(player, "Glass, copper, a small blue flame. You wouldn't know where to begin."); return true; }
  if (Story.opened(player, "lab")) { box(player, "The bowl is empty, and the basin in the door is full. It is done."); return true; }
  const recipe = recipeOf(player), page = `A page is pinned over the table, in a small straight hand. 'To get me out again, if I should ever want to. First ${JARS[recipe[0]][1]}. Then ${JARS[recipe[1]][1]}. Last of all ${JARS[recipe[2]][1]}.'`;
  if (him.jars.length < 3) { box(player, page, him.jars.length ? `So far there is only ${him.jars.map((name) => JARS[name][0]).join(" and ")} in your bowl.` : "There are five jars along the north wall, and an empty bowl."); return true; }
  const good = him.jars.every((name, k) => name === recipe[k]); him.jars = [];
  if (good) { solve(player, "lab", "It turns clear, and smells of nothing at all. You pour it into the basin in the Doctor's door, and the door drinks it."); return true; }
  E.graphic(people("apothecary"), "gas", player.getLocation()); sting(player, [7, 13], [40, 56], "You wake with your cheek on the cold floor."); player.sendMessage("It turns green, and stands up. That was the wrong order, or the wrong jar."); return true;
}

// ---------------------------------------------------------------- the lift and the stairs
function lift(event) {
  if (!S.ours(event, "lift")) return false; const { player } = event, l = here(player); if (!l) return false; const top = l[1] < 20;
  if (top && !Story.opened(player, "lab")) { box(player, "A lift for things that lie flat. The rope goes down behind the wall and is held fast by something at the other end."); return true; }
  Services.go(player, S.under(...(top ? [LIFTS.down[0] - 1, LIFTS.down[1]] : [LIFTS.up[0] - 1, LIFTS.up[1] - 1])), top ? "You lie down, because there is no other way to fit. It takes you to the Doctor's door." : "It goes up more easily than it should, as if it were used to a heavier load."); return true;
}
const stairs = (event) => { if (!S.ours(event, "lowstairs")) return false; Services.go(event.player, S.at(...Services.DOOR.gate), "The air up here smells of oranges and candle wax. It turns your stomach."); return true; };
function tick() { clock++; light(); smoke(); floor(); }
function register(api) {
  const on = (label, option, handler) => api.onObjectInteraction(label, { [option]: handler });
  for (const label of ["Mask door", "Glass-eyed door", "Sooty door", "Gilded door", "Scored door", "Doctor's door"]) on(label, "Open", door);
  on("Rack of masks", "Take-from", rack); on("Standing mirror", "Turn", turn); on("Valve", "Turn", valve); on("Music box", "Wind", wind); on("Sheet of music", "Listen", listen); on("Mixing table", "Mix", mix); on("Corpse lift", "Ride", lift); on("Stairs", "Climb-up", stairs);
  for (const label of ["The largest bell", "The large bell", "The middle bell", "The small bell", "The smallest bell"]) on(label, "Strike", strike);
  for (const label of ["White lilies", "Jar of ash", "Red wine", "Lagoon salt", "Gold leaf"]) on(label, "Take", jar);
}
module.exports = { ROOMS, DOORS, MASKS, RECIPES, JARS, glasses, beam, steps, pathOf, tuneOf, recipeOf, inRoom, mind, tick, register };

"use strict";

/**
 * The Hollow, under the crater: five rooms where one of the star's rules never stops, each with a door that wants something.
 *   shadows  light and shade: two sets of shadows, turn about. Cross in them, and close the shutter on the far side
 *   bowls    blood prayer: three bowls, each filled by praying the prayer cut into the stone behind it
 *   echo     shared pain: five stones in a ring. Strike one, and it and both its neighbours change; make all five ring
 *   gallery  light and shade, the other way round: carry the light to three lamps. It burns you, and any shadow puts it out
 *   lens     you choose the rule: turn the lens, and find out which of three things wants which light
 * What is solved stays solved, and then the basket lift goes straight to the last door. Doors open from their far side, the way
 * up is always open, and nothing in the rooms can kill.
 */
const S = require("./Shared.Asterfell");
const E = require("./Effects.Asterfell");
const Star = require("./Star.Asterfell");
const Story = require("./Story.Asterfell");

const { rooms: ROOMS, doors: DOORS, swing: SWING, safe: SAFE, bowls: BOWLS, echoes: ECHOES, vein: VEIN, lamps: LAMPS, seals: SEALS, lift: LIFT } = S.PLACE.hollow;
const WAY = { in: [31, 6], out: [102, 98], bottom: [57, 24], top: [102, 77] };
const at = (x, y) => S.inside("hollow", x, y), here = (player) => S.within(player.getLocation(), S.ROOMS.hollow);
const roomOf = (player) => { const l = here(player); return l ? Object.keys(ROOMS).find((name) => { const r = ROOMS[name]; return l[0] >= r[0] && l[0] <= r[2] && l[1] >= r[1] && l[1] <= r[3]; }) ?? null : null; };
const people = (name) => S.present((p) => E.alive(p) && !p.getPrivateArea?.() && roomOf(p) === name);
const memory = new WeakMap();                                  // what is only remembered while somebody is about
const mind = (player) => { if (!memory.has(player)) memory.set(player, { burnt: 0, bowls: {}, light: 0 }); return memory.get(player); };
const box = (player, ...texts) => S.say(player, texts.map((text) => ["box", text]));
const note = (player, text) => player.sendMessage(`<col=6a4a9a>${text}</col>`);
function go(player, location, said) { player.getCombat().reset(); player.getMovementQueue().reset(); player.moveTo(location); if (said) player.sendMessage(said); }
const close = (player) => player.getPacketSender().sendInterfaceRemoval();
const reach = (player) => player.performAnimation(new (S.core().Animation)(832));
const place = (event) => { const l = event.object?.getLocation?.() ?? event.location; return l ? S.within(l, S.ROOMS.hollow) : null; };
/** A trap hurts, but it leaves somebody on their feet: with little left they are brought back to `back` instead. */
function sting(player, damage, back, said) {
  const left = player.getHitpoints(), amount = E.roll(damage);
  if (left - amount > 8) { E.hurt(player, amount); return true; }
  if (left > 9) E.hurt(player, left - 9); go(player, at(...back), said); return false;
}
function solve(player, room, said) { if (!Story.open(player, room)) return; E.graphic([player], "mend", player.getLocation()); note(player, said); }
/** Shows a piece in place of another: for everybody, since the room is everybody's. */
const shown = new Map();
function stand(name, x, y, rot = 0) {
  const key = `${x},${y}`, { GameObject, ObjectManager } = S.core(), was = shown.get(key); if (was?.name === name) return;
  const next = new GameObject(S.LOC[name], at(x, y), 10, rot, null); if (was) ObjectManager.replaceInPlace(was.object, next); else ObjectManager.register(next, true); shown.set(key, { name, object: next });
}

// ---------------------------------------------------------------- the rule in each room
const GLASS = [null, "blood", "pain", "light"], lens = { glass: 0, done: new Set() };
/** The rule somebody is under in the rooms. Vigil and cradle answer for themselves (Oriel, Newborn). */
function ruleIn(player) { const room = roomOf(player); return room === "bowls" ? "blood" : room === "echo" ? "pain" : room === "shadows" || room === "gallery" ? (Story.opened(player, room) ? null : "light") : room === "lens" ? GLASS[lens.glass] : null; }
const inBox = ([x, y], [x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1, near = ([x, y], [a, b], r = 1) => Math.abs(x - a) <= r && Math.abs(y - b) <= r;
/** Whether they are in the dark: in the shadow room the shadows there are now, in the gallery the ones that wander. */
function darkFor(player) {
  const l = here(player), room = roomOf(player); if (!l) return true;
  if (room === "shadows") return SAFE.some((r) => inBox(l, r)) || dark().some((t) => near(l, t)); if (room === "gallery") return wandering().some((t) => near(l, t)); return room !== "lens";
}

// ---------------------------------------------------------------- the doors
const HINTS = {
  shadows: "An eye is cut into the door, half shut. The light from the crack in the far wall falls right on it. While it is in the light it won't open any further.",
  bowls: "A drop is cut into the door, and a line from it to each of the three bowls. The bowls are dry.",
  echo: "It hums under your hand, one note short of a chord. The stones in the ring ought to be humming too.",
  gallery: "Three lamps under a star. The lamps in this room are cold.",
  lens: "Three round glasses, and three thin seams that run away from them along the floor: to a root, to a slab and to a basin.",
};
function door(event) {
  const t = place(event); if (!t) return false;
  const name = Object.keys(DOORS).find((key) => { const [piece, x, y] = DOORS[key]; return S.ours(event, piece) && Math.abs(t[0] - x) <= 2 && Math.abs(t[1] - y) <= 2; }); if (!name) return false;
  const { player } = event, [, , , , before, beyond] = DOORS[name], l = here(player); if (!l) return false;
  if (name === "vigil") { module.exports.vigil(player); return true; }
  if (Math.hypot(l[0] - beyond[0], l[1] - beyond[1]) < Math.hypot(l[0] - before[0], l[1] - before[1])) { go(player, at(...before)); return true; }
  if (Story.opened(player, name)) go(player, at(...beyond)); else box(player, HINTS[name]); return true;
}

// ---------------------------------------------------------------- one: shadows
let clock = 0;
const SWINGS = 8, OVERLAP = 2, BURN = [9, 14], THROWN = 2;
/** Which shadows there are: a set lasts a swing and two ticks into the next one. */
function dark() { const set = Math.floor(clock / SWINGS) % 2, into = clock % SWINGS; return into < OVERLAP ? [...SWING[set], ...SWING[1 - set]] : SWING[set]; }
function shadows() {
  const all = people("shadows").filter((p) => !Story.opened(p, "shadows")), set = Math.floor(clock / SWINGS) % 2;
  if (clock % SWINGS === 0) for (const p of all) for (const t of SWING[set]) E.graphic([p], "gloom", at(...t));
  for (const p of all) {
    const m = mind(p); if (!m.seen) { m.seen = true; if (clock % SWINGS < 5) for (const t of SWING[set]) E.graphic([p], "gloom", at(...t)); note(p, "Light pours in through a crack at the far end, and swings, slowly, as if something behind it were breathing. Shadows come and go in it."); }
    if (darkFor(p)) { m.burnt = 0; continue; } if (clock % 2) continue;
    E.graphic([p], "burn", p.getLocation()); if (++m.burnt >= THROWN) { m.burnt = 0; sting(p, BURN, [31, 15], "") && go(p, at(31, 15)); p.sendMessage("The light picks you up and puts you back where you came in. Go from shadow to shadow; each lasts about five seconds."); } else sting(p, BURN, [31, 15], "You crawl back out of the light with your arms over your head.");
  }
}
function shutter(event) { if (!S.ours(event, "shutter")) return false; const { player } = event; if (Story.opened(player, "shadows")) { player.sendMessage("It is shut. A thread of light still comes out under it."); return true; } reach(player); solve(player, "shadows", "You lean on the handle. The shutter comes down, the light goes out, and the eye in the door opens."); return true; }

// ---------------------------------------------------------------- two: the bowls
const PRAYERS = { blade: ["PROTECT_FROM_MELEE", 43, "a sword"], arrow: ["PROTECT_FROM_MISSILES", 40, "an arrow"], flame: ["PROTECT_FROM_MAGIC", 37, "a flame"] }, FULL = 5, SIP = [2, 3];
/** Whether they are praying what a bowl asks for; somebody who hasn't learned that prayer yet may pray any other. */
function prays(player, kind) {
  const { PrayerHandler, Skill } = S.core(), [prayer, level] = PRAYERS[kind]; if (E.praying(player, prayer)) return true;
  return player.getSkillManager().getMaxLevel(Skill.PRAYER) < level && [...Array(29).keys()].some((id) => PrayerHandler.isActivated(player, id));
}
function bowls() {
  if (clock % 2) return;
  for (const p of people("bowls")) {
    if (Story.opened(p, "bowls")) continue; const m = mind(p), kind = Object.keys(BOWLS).find((k) => near(here(p), BOWLS[k])); if (!kind || (m.bowls[kind] ?? 0) >= FULL) { m.wrong = 0; continue; }
    if (prays(p, kind)) {
      m.wrong = 0; if (p.getHitpoints() <= 12) { p.sendMessage("You have too little left to give. Eat something."); continue; }
      E.hurt(p, E.roll(SIP)); E.graphic([p], "blood", at(...BOWLS[kind])); m.bowls[kind] = (m.bowls[kind] ?? 0) + 1; if (m.bowls[kind] < FULL) continue;
      const full = Object.keys(BOWLS).filter((k) => m.bowls[k] >= FULL).length; if (full === 3) solve(p, "bowls", "The third bowl fills to the brim, and is still. Behind you the drop on the door turns red and runs down."); else note(p, `The bowl is full. ${3 - full} to go.`);
    } else if ([...Array(29).keys()].some((id) => S.core().PrayerHandler.isActivated(p, id)) && ++m.wrong >= 3) { m.wrong = 0; E.graphic([p], "echo", p.getLocation()); sting(p, [5, 9], [14, 18], "You come to on your knees, in the middle of the room."); p.sendMessage(`It doesn't want that prayer. The sign behind this bowl is ${PRAYERS[kind][2]}.`); }
  }
}
function bowl(event) {
  const kind = Object.keys(BOWLS).find((k) => S.ours(event, `bowl_${k}`)); if (!kind) return false; const { player } = event, had = mind(player).bowls[kind] ?? 0;
  box(player, `A bowl, and ${PRAYERS[kind][2]} cut into the stone behind it. ${Story.opened(player, "bowls") || had >= FULL ? "It is full." : had ? "There is a little in it." : "It is dry, and it leans towards you."}`, "In here a prayer is paid for in blood. Round the rim: 'Stand by me and pray against what you see.'"); return true;
}

// ---------------------------------------------------------------- three: the echo stones
const RINGING = [0, 0, 1, 0, 1], echo = { lit: [...RINGING] }, showEcho = () => ECHOES.forEach(([x, y], k) => stand(echo.lit[k] ? "echo_lit" : "echo_cold", x, y));
function strike(event) {
  if (!S.ours(event, "echo_cold") && !S.ours(event, "echo_lit")) return false; const t = place(event), k = t ? ECHOES.findIndex(([x, y]) => x === t[0] && y === t[1]) : -1; if (k < 0) return false; const { player } = event;
  if (echo.rest > clock) return true; echo.rest = clock + 1; player.performAnimation(new (S.core().Animation)(422)); const n = ECHOES.length, all = people("echo");
  for (const j of [k, (k + 1) % n, (k + n - 1) % n]) { echo.lit[j] ^= 1; E.graphic(all, "echo", at(...ECHOES[j])); } showEcho(); E.sound(all, 1959 + k);
  if (echo.lit.every(Boolean)) { for (const p of all) solve(p, "echo", "All five ring at once. It goes through the floor, through your feet, and away upwards. Far above, something stops crying for a moment, and listens."); return true; }
  sting(player, [3, 6], [11, 34], "The last one was too much. You sit down against the wall until your teeth stop ringing."); if (!Story.opened(player, "echo")) player.sendMessage(`It hurts it, and it hurts you, and it hurts the ones beside it. ${echo.lit.filter(Boolean).length} of the five are ringing.`); return true;
}
let ringing = false;                                         // the map has all five cold: two of them ring from the start
const quietEcho = () => { if (!ringing) { ringing = true; showEcho(); } if (people("echo").length || echo.lit.every((v, k) => v === RINGING[k])) return; echo.lit = [...RINGING]; showEcho(); };

// ---------------------------------------------------------------- four: carrying the light
const LIFE = 40, WANDER = [[[27, 38], [27, 45]], [[33, 46], [33, 35]], [[36, 42], [36, 36]], [[30, 43], [40, 43]]], lampsLit = new Set();
/** The shadows of the gallery go to and fro between two places, a step every other tick. */
function wandering() { return WANDER.map(([a, b]) => { const n = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])), k = Math.floor(clock / 2) % (2 * n), f = (k <= n ? k : 2 * n - k) / n; return [Math.round(a[0] + (b[0] - a[0]) * f), Math.round(a[1] + (b[1] - a[1]) * f)]; }); }
function gallery() {
  const all = people("gallery"); if (!all.length) { if (lampsLit.size) { lampsLit.clear(); LAMPS.forEach(([x, y]) => stand("hlamp_cold", x, y)); } return; }
  const seekers = all.filter((p) => !Story.opened(p, "gallery")); if (clock % 2 === 0) for (const t of wandering()) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) E.graphic(seekers, "dark", at(t[0] + dx, t[1] + dy));
  for (const p of all) {
    const m = mind(p); if (!m.light) continue; if (Story.opened(p, "gallery")) { m.light = 0; continue; }
    if (darkFor(p)) { m.light = 0; E.graphic([p], "gloom", p.getLocation()); p.sendMessage("A shadow goes over you, and your hands are empty."); continue; }
    if (--m.light <= 0) { p.sendMessage("The light has run out between your fingers. It doesn't keep for long."); continue; }
    if (clock % 2 === 0) { E.graphic(all, "carried", p.getLocation()); if (!sting(p, [1, 3], [22, 40], "You have to let go of it. You sit against the wall and look at your hands.")) m.light = 0; }
  }
}
function takeLight(event) { if (!S.ours(event, "starvein")) return false; const { player } = event; reach(player); if (Story.opened(player, "gallery")) { player.sendMessage("It runs over your hand, and on, towards the crater."); return true; } mind(player).light = LIFE; E.graphic([player], "carried", player.getLocation()); player.sendMessage("You cup your hands, and it fills them. It burns. Take it to a lamp, and keep out of the shadows: they will put it out."); return true; }
function lightLamp(event) {
  if (!S.ours(event, "hlamp_cold")) return false; const { player } = event, t = place(event), k = t ? LAMPS.findIndex(([x, y]) => near(t, [x, y], 0)) : -1; if (k < 0) return false; const m = mind(player);
  if (!m.light) { box(player, "The lamp is cold, and the glass is clean. Oil won't do. What runs down the rock by the north-west wall might."); return true; }
  m.light = 0; reach(player); lampsLit.add(k); stand("hlamp_lit", ...LAMPS[k]); const all = people("gallery"); E.graphic(all, "mend", at(...LAMPS[k]));
  if (lampsLit.size === LAMPS.length) for (const p of all) solve(p, "gallery", "The third lamp takes the light, and all three begin to hum, the same three notes, over and over. The door listens, and opens."); else for (const p of all) note(p, `The lamp takes it. ${LAMPS.length - lampsLit.size} left.`); return true;
}

// ---------------------------------------------------------------- five: the lens
const SAYS = [null, "Red. Your heart begins to beat in your ears. (Blood prayer)", "Rose. Every sound in the room comes back a little louder. (Shared pain)", "Gold. The light is so strong that you can see your bones. (Starlight: it burns)"];
const WANTS = {
  root: { rule: "light", grey: "root_dry", done: "root_grown", good: "You hold the root up into the light. It shivers, and then it grows: past your hand, up the wall, and into flower.", none: "The root is dry, and pale from the dark. It has been growing towards something for years.", bad: "The root curls up from it." },
  slab: { rule: "pain", grey: "slab_whole", done: "slab_broken", good: "You hit it no harder than before. It comes back through your arm like a bell, and the slab goes to pieces.", none: "You hit it. It is cracked, but you aren't strong enough; not as things are.", bad: "You hit it, and nothing comes of it but a sore hand." },
  basin: { rule: "blood", grey: "basin_dry", done: "basin_full", good: "You pray, and the prayer is taken out of your arms, and it fills the basin.", none: "'WHAT YOU WOULD GIVE FOR A PRAYER.' You would give something. Nothing here is taking it.", bad: "You pray over it. It costs you nothing, and the basin knows." },
};
const rotOf = (name) => (name === "basin" ? 1 : 0);
function turn(event) {
  if (!S.ours(event, "greatlens")) return false; const { player } = event, all = people("lens"); if (lens.rest > clock) return true; lens.rest = clock + 1; reach(player);
  lens.glass = lens.glass === 3 ? 1 : lens.glass + 1; for (const p of all) { note(p, SAYS[lens.glass]); E.graphic([p], ["", "blood", "echo", "burn"][lens.glass], p.getLocation()); } return true;
}
const shut = (event) => { if (!S.ours(event, "greatlens")) return false; lens.glass = 0; for (const p of people("lens")) note(p, "You put your hand over the glasses. The room is only a room."); return true; };
function tend(event) {
  const name = Object.keys(WANTS).find((key) => S.ours(event, WANTS[key].grey)); if (!name) return false; const { player } = event, want = WANTS[name], rule = GLASS[lens.glass]; if (!here(player)) return false;
  reach(player); if (!rule) { box(player, want.none, "The great lens in the middle of the room has a glass for every way the star can cry."); return true; }
  if (rule !== want.rule) { E.graphic([player], "echo", player.getLocation()); player.sendMessage(`${want.bad} Another glass, perhaps.`); sting(player, [4, 8], [45, 40], "You sit down for a while by the door you came in at."); return true; }
  lens.done.add(name); stand(want.done, ...SEALS[name], rotOf(name)); const all = people("lens"); for (const p of all) note(p, want.good);
  if (lens.done.size === 3) { lens.glass = 0; for (const p of all) solve(p, "lens", "One after another the three glasses in the door light up. It opens on a smell of lamp oil and old paper: somebody lives down here."); } return true;
}
const quietLens = () => { if (people("lens").length || (!lens.done.size && !lens.glass)) return; lens.glass = 0; lens.done.clear(); for (const [name, want] of Object.entries(WANTS)) if (shown.has(String(SEALS[name]))) stand(want.grey, ...SEALS[name], rotOf(name)); };

// ---------------------------------------------------------------- in, out, and the basket
function cleft(event) {
  if (!S.ours(event, "cleft")) return false; const { player } = event;
  if (!Story.knows(player, "cries") && !Story.knows(player, "newborn") && !Story.of(player).doors.length) { S.say(player, [["box", "The rock has split here, and warm air comes out of it, in and out. It is dark. A cloth has been hung across, and on it is stitched: 'NOT YET'."], ["box", "You would like to know a little more before you go in there. Somebody in the village must have their doubts: the healer, say, west of the crater, or whoever lives up in the observatory."]]); return true; }
  go(player, at(...WAY.in), "You go in sideways, holding your breath. It is warm, like the inside of a hand."); return true;
}
const up = (event) => { if (!S.ours(event, "hstairs")) return false; go(event.player, S.at(...WAY.out), "You come out at the bottom of the crater. After the dark, the star is almost too bright to look at."); return true; };
function lift(event) {
  if (!S.ours(event, "lift")) return false; const { player } = event, below = Boolean(here(player));
  if (!below && !Story.opened(player, "lens")) { box(player, "A basket on a rope. It is tied fast at the other end. Somebody goes down here every night, by the look of the rope, and comes up again."); return true; }
  go(player, below ? S.at(...WAY.top) : at(...WAY.bottom), below ? "The basket takes you up, turning slowly, and sets you down beside the shrine." : "The basket goes down past the crater, past the Hollow, to the elder's door."); return true;
}
function tick() { clock++; shadows(); bowls(); gallery(); quietEcho(); quietLens(); for (const p of S.present()) if (memory.has(p) && !here(p)) memory.delete(p); }
function register(api) {
  Star.setRooms((player, room) => (room === "hollow" ? ruleIn(player) : module.exports.fights(player, room))); Star.setShade((player, room) => (room === "hollow" ? darkFor(player) : module.exports.fightShade(player, room)));
  const on = (label, options) => api.onObjectInteraction(label, options);
  for (const label of ["Shuttered door", "Thirsty door", "Humming door", "Dark door", "Glass-marked door", "The elder's door"]) on(label, { Open: (event) => door(event) || module.exports.leave(event) });
  on("Shutter", { Close: shutter }); on("Thirsty bowl", { "Look-at": bowl }); on("Echo stone", { Strike: strike }); on("Star vein", { "Take-light": takeLight }); on("Cold lamp", { Light: lightLamp }); on("Great lens", { Turn: turn, Shut: shut });
  on("Dry root", { Tend: tend }); on("Cracked slab", { Strike: tend }); on("Dry basin", { "Pray-over": tend }); on("Cleft", { Enter: cleft }); on("Way up", { "Climb-up": up }); on("Basket lift", { Ride: lift });
}
/** The fights say the rule and the shade of their own rooms, who may go in to the elder, and how to leave: Oriel and Newborn set these. */
module.exports = { ROOMS, DOORS, WAY, WANTS, PRAYERS, BOWLS, LAMPS, SEALS, ECHOES, echo, lens, at, here, roomOf, people, mind, go, close, box, sting, dark, wandering, darkFor, ruleIn, prays, tick, register, clock: () => clock, fights: () => null, fightShade: () => false, vigil: (player) => box(player, "Locked. Somebody on the other side is talking, very gently, to somebody who doesn't answer."), leave: () => false };

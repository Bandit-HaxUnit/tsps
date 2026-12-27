"use strict";

/**
 * The rules of a heist, without the game: who can do what, how long it takes and how loud it is, what the three jobs are, what
 * differs from one run to the next, and what the takings are worth. Heist.GildedClaw.js plays it; tests go through all of it.
 * Times are game ticks (0.6 s). Noise is what it adds to the alarm, which runs from 0 to 100.
 */
const PLACE = require("./place.json");

/** Who can be in the crew. `carry`: bags they can take. `ability`: what they do when asked, whatever is in the way. */
const ROLES = {
  pip: { npc: "gc_pip", name: "Pip", full: "Pip Farrow", carry: 1, good: "Opens locks without a sound", bad: "Takes her time", ability: "keys", does: "Copy a key" },
  dunstan: { npc: "gc_dunstan", name: "Dunstan", full: "Big Dunstan", carry: 5, good: "Five bags, and he holds doors", bad: "Can't walk quietly", ability: "hold", does: "Hold the door" },
  celestine: { npc: "gc_celestine", name: "Celestine", full: "Celestine", carry: 1, good: "A whole room looks at her", bad: "Doesn't like to stop", ability: "sing", does: "Make a scene" },
  fizzwick: { npc: "gc_fizzwick", name: "Fizzwick", full: "Fizzwick", carry: 1, good: "Quick, and he brings smoke", bad: "Everybody hears it", ability: "smoke", does: "Throw smoke" },
  biscuit: { npc: "gc_biscuit", name: "Biscuit", full: "Biscuit", carry: 0, good: "Uses the vents, steals keys", bad: "Stops for food", ability: "fetch", does: "Fetch a guard's keys" },
  marlow: { npc: "gc_marlow", name: "Marlow", full: "Lucky Marlow", carry: 1, good: "Reads codes, charms guards", bad: "The guards know his face", ability: "charm", does: "Talk a guard round" },
};
const CREW = Object.keys(ROLES), SIZE = 3;
/** What an ability does: how long it lasts, how long until it can be done again, and what it costs. */
const ABILITIES = { keys: { lasts: 0, again: 90, noise: 0 }, hold: { lasts: 50, again: 80, noise: 3 }, sing: { lasts: 34, again: 95, noise: 0 }, smoke: { lasts: 16, again: 85, noise: 9 }, fetch: { lasts: 0, again: 110, noise: 0 }, charm: { lasts: 26, again: 85, noise: 0 }, nerve: { lasts: 0, again: 250, noise: -20 } };

/** What can be in the way, and what each can do about it: [ticks, noise, how it is said]. "you" always can; it is slow, and it is heard. */
const WAYS = {
  lock: { pip: [9, 0, "picks the lock"], biscuit: [12, 0, "goes round by the vent"], dunstan: [4, 14, "leans on the door"], fizzwick: [5, 20, "blows the lock"], you: [22, 5, "work at it with a hairpin"] },
  code: { marlow: [6, 0, "reads the wear on the buttons"], pip: [15, 1, "takes the front off"], biscuit: [14, 0, "goes round by the vent"], fizzwick: [5, 20, "blows the panel"], dunstan: [6, 18, "takes the door off"], you: [26, 7, "try every number that looks nice"] },
  safe: { pip: [26, 0, "listens to the levers"], marlow: [30, 1, "tries the cashier's birthday"], fizzwick: [7, 26, "uses rather a lot"], dunstan: [16, 18, "opens it like a tin"], you: [52, 6, "turn the dial and hope"] },
  strongbox: { pip: [24, 0, "tickles both locks at once"], marlow: [22, 0, "knows whose birthday it is"], fizzwick: [7, 24, "uses the small one"], dunstan: [14, 16, "sits on the lid until it gives"], you: [46, 6, "try both keyholes in turn"] },
  wards: { fizzwick: [8, 6, "pulls out everything red"], pip: [16, 0, "takes the fuses out in order"], biscuit: [14, 2, "chews through the right one"], marlow: [18, 1, "bets on the one that says 'not this one'"], you: [34, 6, "try the switches one by one"] },
  vault: { pip: [40, 0, "turns three wheels with two hands"], marlow: [34, 0, "plays it like a hand of cards"], fizzwick: [10, 34, "says 'stand back'"], dunstan: [26, 24, "turns the wheel nobody can turn"], you: [70, 8, "turn the wheels, badly"] },
};
/** With the numbers in your hand anybody opens it, and nobody hears. */
const KNOWN = { code: [3, 0, "type in the code"], safe: [8, 0, "turn the dial to the numbers you were given"], vault: [14, 0, "set the wheels to the three numbers"] };
/** Who can do something about an obstacle, quietest first: { who, ticks, noise, how }. `known`: they have the code. `keys`: a guard's, or a copy. */
function waysOf(kind, crew, { known = false, keys = false } = {}) {
  const all = [...crew.filter((who) => WAYS[kind][who]), "you"].map((who) => { const [ticks, noise, how] = WAYS[kind][who]; return { who, ticks, noise, how }; });
  if (known && KNOWN[kind]) all.unshift({ who: "you", ticks: KNOWN[kind][0], noise: KNOWN[kind][1], how: KNOWN[kind][2], known: true });
  if (keys && (kind === "lock" || kind === "code")) all.unshift({ who: "you", ticks: 2, noise: 0, how: "use the key", key: true });
  return all.sort((a, b) => a.noise - b.noise || a.ticks - b.ticks);
}

/** The three jobs. bags: how many there are, and what each is worth in chips. guards: which beats are walked (Guards.GildedClaw.js). */
const JOBS = [
  { key: "safe", name: "The cashier's safe", target: "safe", bags: 6, worth: 120, guards: ["west", "floor", "back"], minutes: 9, brief: "A safe in the counting room, behind the tellers. Two locks and one guard who's fond of his dinner.", needs: ["teller", "counting"] },
  { key: "rollers", name: "The high rollers' room", target: "strongbox", bags: 8, worth: 240, guards: ["west", "floor", "back", "east", "rollers"], minutes: 12, brief: "A strongbox at the back of the private room. There are people playing in there, and they don't like to be disturbed.", needs: ["rollers_back"] },
  { key: "hoard", name: "Vermeil's hoard", target: "hoard", bags: 12, worth: 450, guards: ["west", "floor", "back", "east", "vaults", "vaults2"], minutes: 15, brief: "The vault under everything. Wards, eleven tons of door, and the owner asleep on top of it.", needs: ["vaults_west", "boiler"] },
];
const WAYS_IN = {
  front: { name: "The front door", at: [95, 82], note: "You're guests. Nobody minds you on the floor, but they'll all have seen you." },
  kitchen: { name: "The kitchen door", at: [59, 88], note: "Free noodles for the staff. The cook believes it for a minute.", door: "kitchen" },
  stage: { name: "The stage door", at: [59, 126], note: "Backstage, among the costumes. Nobody there knows who belongs.", door: "stagedoor" },
  dock: { name: "The loading dock", at: [131, 89], note: "Crates, and the guards' room next door.", door: "dock" },
};
/** The cart waits at the way out that was planned. `keeps`: how much of what you carry gets through one that wasn't. */
const WAYS_OUT = {
  front: { name: "The front door", keeps: 0.6, note: "Straight out past the cashier. Bags are noticed." }, kitchen: { name: "The kitchen door", keeps: 0.85, note: "Out with the empty noodle pots." },
  chute: { name: "The laundry chute", keeps: 0.75, note: "Warm, quick, and only one way." }, drain: { name: "The drain", keeps: 0.7, note: "From the archive to the sea. Mostly." },
};
/** What goes differently tonight. hint: what somebody who has asked round knows of it beforehand. */
const SURPRISES = {
  tour: { name: "A guided tour", hint: "Somebody's booked a tour of the back rooms.", says: "A guided tour comes through. Nobody looks twice at anybody while it lasts.", lasts: 60 },
  power: { name: "A power cut", hint: "The lamps have been flickering all week.", says: "Every lamp in the house goes out. The guards can hardly see, and the code locks are dead.", lasts: 55 },
  stroll: { name: "Mr. Vermeil takes a stroll", hint: "Mr. Vermeil likes to stretch his legs.", says: "Mr. Vermeil has come down to say good evening to everybody. Don't let him see any bags.", lasts: 70 },
  inspector: { name: "The health inspector", hint: "The kitchens have been scrubbed. Somebody's coming.", says: "The health inspector is in the kitchens, and she's writing down everybody she sees.", lasts: 75 },
  shift: { name: "The shift changes", hint: "The guards have been arguing over the roster.", says: "The shift changes early. New guards, and new codes on the doors.", lasts: 1 },
  rival: { name: "Somebody else's heist", hint: "You aren't the only one who's been asking questions.", says: "Somebody in a very plain coat is already in there. They've got two of your bags.", lasts: 1 },
};
/** When the alarm passes these, something is different. */
const ALARM = { WARY: 30, HUNT: 70, CALM: 50, FULL: 100 };
const stageOf = (alarm, hunting = false) => (alarm >= ALARM.FULL ? "full" : hunting || alarm >= ALARM.HUNT ? "hunt" : alarm >= ALARM.WARY ? "wary" : "calm");

/** Numbers that are the same for the same seed (mulberry32). */
function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const take = (next, list) => list.splice(Math.floor(next() * list.length), 1)[0];
/** What a night is like: its codes, which way round the guards walk, and what goes wrong and when. */
function night(seed, job) {
  const next = dice(seed), digits = () => String(Math.floor(next() * 9000) + 1000), kinds = Object.keys(SURPRISES), many = 1 + (next() < 0.5 ? 1 : 0) * (job > 0 ? 1 : 0) + (job === 2 && next() < .4 ? 1 : 0);
  return { seed, code: digits(), combination: digits(), wheels: digits(), beats: Object.fromEntries(["west", "floor", "back", "east", "rollers", "vaults", "vaults2"].map((b) => [b, { turned: next() < .5, start: next(), route: Math.floor(next() * 3) }])),
    surprises: Array.from({ length: Math.min(2, many) }, (_, k) => ({ key: take(next, kinds), at: 45 + 85 * k + Math.floor(next() * 50) })) };
}
/** What can be found out beforehand, as a guest. Each only counts for the next night. */
const CLUES = {
  patrol: { name: "The guards' beats", from: "Listen at a staff door", gives: "You can see on the plan where the guards walk, and they notice you a moment later." },
  code: { name: "The door code", from: "Watch the dealer by the east door", gives: "Code doors open at once." }, combination: { name: "The combination", from: "Ask the cashier the right question", gives: "The safe opens in no time." },
  surprise: { name: "Something in the air", from: "Get Mr. Keys a drink", gives: "You know what else is on tonight." }, wheels: { name: "The three wheels", from: "Let Mr. Vermeil talk about himself", gives: "The vault wheels turn themselves, nearly." },
};
/** What it comes to in chips. share: of `loot` bags, for each player of `players`. quiet: nobody was ever seen. */
function takings(job, bags, { players = 1, quiet = false, out = 1 } = {}) { const base = Math.floor(bags * JOBS[job].worth * out); return Math.floor(base * (1 + 0.25 * (players - 1)) / players) + (quiet && bags ? Math.round(JOBS[job].worth * JOBS[job].bags * .3) : 0); }
/** How many bags slow somebody down so far that they can only walk. */
const HEAVY = 3, YOURS = 4;
const carries = (who) => (who === "you" ? YOURS : ROLES[who].carry);
const GROUPS = { floor: "hall", lobby: "hall", bar: "hall", shop: "hall", stage: "hall" };
const roomAt = (x, y) => Object.keys(PLACE.rooms).find((k) => { const [x0, y0, x1, y1] = PLACE.rooms[k]; return x >= x0 && x <= x1 && y >= y0 && y <= y1; }) ?? "outside";
const hall = (room) => GROUPS[room] ?? room;
/** Which doors lead from one room to another: the keys in order, or null. shut(key): a door nobody gets through. */
function route(from, to, shut = () => false) {
  const start = hall(from), goal = hall(to), seen = new Map([[start, []]]), queue = [start], links = [...Object.entries(PLACE.doors).map(([k, d]) => [k, hall(d[4]), hall(d[5])]), ["vault", "vaults", "hoard"], ["front", "outside", "hall"]];
  while (queue.length) { const at = queue.shift(); if (at === goal) return seen.get(at); for (const [k, a, b] of links) { const other = a === at ? b : b === at ? a : null; if (other && !seen.has(other) && !shut(k)) { seen.set(other, [...seen.get(at), k]); queue.push(other); } } }
  return null;
}
module.exports = { PLACE, ROLES, CREW, SIZE, ABILITIES, WAYS, KNOWN, waysOf, JOBS, WAYS_IN, WAYS_OUT, SURPRISES, ALARM, stageOf, dice, night, CLUES, takings, HEAVY, YOURS, carries, roomAt, hall, route };

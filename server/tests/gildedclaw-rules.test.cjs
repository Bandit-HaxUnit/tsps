"use strict";
// The rules of the Gilded Claw's heists, without the game: every crew can finish every job, by every way in and out, and never by alarm alone.
const { test } = require("node:test"), assert = require("node:assert"), R = require("../plugins/areas/gildedclaw/Rules.GildedClaw");
const crews = []; for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) crews.push([R.CREW[a], R.CREW[b], R.CREW[c]]);
const FROM = { front: "lobby", kitchen: "outside", stage: "outside", dock: "outside" }, GOAL = ["counting", "rollers", "hoard"], EXIT = { front: "lobby", kitchen: "outside", chute: "laundry", drain: "archive" };
const kindOf = (key) => (key === "vault" ? "vault" : key === "front" ? null : { door_lock: "lock", door_code: "code" }[R.PLACE.doors[key][3]] ?? null);
/** What a job asks of a crew that always takes the quietest way: ticks of work and noise. */
function plan(job, wayIn, wayOut, crew) {
  const only = { kitchen: ["stagedoor", "dock", "front"], stage: ["kitchen", "dock", "front"], dock: ["kitchen", "stagedoor", "front"], front: ["kitchen", "stagedoor", "dock"] }[wayIn], opened = new Set(); let at = FROM[wayIn], ticks = 0, noise = 0;
  const go = (room, shut) => { const way = R.route(at, room, (k) => shut.includes(k)); assert.ok(way, `${wayIn}: no way from ${at} to ${room}`); for (const k of way) if (!opened.has(k)) { opened.add(k); const kind = kindOf(k); if (kind) { const [w] = R.waysOf(kind, crew); ticks += w.ticks; noise += w.noise; } } at = room; };
  const does = (kind) => { const [w] = R.waysOf(kind, crew); ticks += w.ticks; noise += w.noise; };
  if (job === 2) { go("boiler", only); does("wards"); } go(GOAL[job], only); if (job < 2) does(["safe", "strongbox"][job]); go(EXIT[wayOut], []); return { ticks, noise, opened: [...opened] };
}
test("twenty crews, three jobs, four ways in, four ways out: all of them can be done, quietly enough and in time", () => {
  assert.equal(crews.length, 20); let worst = { noise: 0 }, slowest = { ticks: 0 };
  for (let job = 0; job < 3; job++) for (const wayIn of Object.keys(R.WAYS_IN)) for (const wayOut of Object.keys(R.WAYS_OUT)) for (const crew of crews) {
    const p = plan(job, wayIn, wayOut, crew); assert.ok(p.noise < R.ALARM.HUNT, `${job} ${wayIn} ${wayOut} ${crew}: ${p.noise} of noise`); assert.ok(p.ticks < R.JOBS[job].minutes * 100 / 2, `${job} ${wayIn} ${wayOut} ${crew}: ${p.ticks} ticks of work`);
    if (p.noise > worst.noise) worst = { ...p, job, wayIn, wayOut, crew }; if (p.ticks > slowest.ticks) slowest = { ...p, job, wayIn, wayOut, crew };
  }
  console.log("loudest", JSON.stringify(worst)); console.log("slowest", JSON.stringify(slowest));
});
test("nobody at all can still do it alone", () => { for (const kind of Object.keys(R.WAYS)) assert.ok(R.waysOf(kind, []).some((w) => w.who === "you"), kind); });
test("everybody in the crew is good for something, and has something they do themselves", () => { for (const who of R.CREW) { assert.ok(R.ABILITIES[R.ROLES[who].ability], who); assert.ok(R.ROLES[who].good && R.ROLES[who].bad); } });
test("a night is the same for the same number, and different for others", () => {
  assert.deepEqual(R.night(42, 2), R.night(42, 2)); const codes = new Set(), kinds = new Set(), counts = [0, 0, 0]; for (let s = 1; s <= 2000; s++) { const n = R.night(s, 2); codes.add(n.code); n.surprises.forEach((x) => kinds.add(x.key)); counts[n.surprises.length]++; assert.match(n.code, /^\d{4}$/); assert.equal(new Set(n.surprises.map((x) => x.key)).size, n.surprises.length); }
  assert.ok(codes.size > 1500); assert.equal(kinds.size, 6); assert.equal(counts[0], 0); assert.ok(counts[1] > 300 && counts[2] > 300);
});
test("a held door and a shut one: guards go round or not at all", () => { assert.deepEqual(R.route("floor", "counting"), ["west", "teller", "counting"]); assert.equal(R.route("west", "counting", (k) => k === "teller"), null); });
test("more bags are worth more, a way out without the cart costs some, and a quiet crew gets a bonus", () => { assert.ok(R.takings(0, 6) > R.takings(0, 3)); assert.ok(R.takings(0, 6, { out: .7 }) < R.takings(0, 6)); assert.ok(R.takings(0, 6, { quiet: true }) > R.takings(0, 6)); assert.equal(R.takings(0, 0, { quiet: true }), 0); assert.ok(R.takings(1, 8, { players: 2 }) * 2 > R.takings(1, 8)); });
test("wherever people are put down, they can walk away from: after a job, out of the fountain, by the gate, and at every way in", { skip: !require("node:fs").existsSync(require("node:path").join(__dirname, "../../forge/gildedclaw/out/pieces.json")) && "not built" }, () => {
  const map = require("../../forge/gildedclaw/layout.cjs"), { SPOT } = require("../../forge/gildedclaw/plan.cjs"), town = map.reach(map), job = map.reach(map.job, [59, 88]);
  for (const [name, [x, y]] of [["home", SPOT.home], ["table", SPOT.table], ["the fountain's edge", [96, 71]]]) { assert.ok(town.has(`${x},${y}`), `${name} can't be walked away from`); assert.deepEqual(R.PLACE.spot.table, SPOT.table); }
  for (const [way, { at: [x, y] }] of Object.entries(R.WAYS_IN)) for (const [a, b] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]) assert.ok(job.has(`${a},${b}`), `${way} puts somebody at ${a},${b}`);
});

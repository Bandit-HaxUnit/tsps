"use strict";
// The people of the custom areas: bodies out of the game's own wardrobe (forge/people), the game's own animations, spoken dialogue.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), root = path.join(__dirname, "..");
const Moves = require("../plugins/areas/people/Moves.People"), Talk = require("../plugins/areas/people/Talk.People"), TABLE = require("../plugins/areas/people/moves.json");
const custom = JSON.parse(fs.readFileSync(path.join(root, "data/definitions/custom-definitions.json"), "utf8")), rows = new Map(custom.rows.filter((r) => r.kind === "npc").map((r) => [r.id, r.fields])), models = new Set(custom.assets.filter((a) => a.kind === "model").map((a) => a.id));
const core = (queue) => ({ Animation: class { constructor(id) { this.id = id; } }, Task: class { constructor(ticks) { this.ticks = ticks; } stop() {} }, TaskManager: { submit: (t) => queue.push(t) } }), npcOf = (id) => ({ played: [], getId: () => id, performAnimation(a) { this.played.push(a.id); } });

const NATIVE = { skip: !Object.keys(TABLE).length && "the old bodies are in use" };
test("everybody with a native body has models, matching recolours, and no colour painted twice", NATIVE, () => {
  assert.ok(Object.keys(TABLE).length > 100);
  for (const id of Object.keys(TABLE).map(Number)) {
    const f = rows.get(id); assert.ok(f?.modelIds.length > 0, `${id} is put together`); assert.equal(f.recolorFrom.length, f.recolorTo.length);
    f.recolorTo.forEach((to, k) => assert.ok(!f.recolorFrom.slice(k + 1).includes(to), `${f.name}: ${to} would be painted again`));
    for (const m of [...f.modelIds, ...(f.chatheadModelIds ?? [])]) if (m >= 1000000) assert.ok(models.has(m), `${f.name} wears model ${m}`);
    assert.equal(f.idleSeqId, TABLE[id].idle); assert.equal(f.walkSeqId, TABLE[id].walk);
  }
});
test("no two assets of a kind share a number: a building must not turn into somebody's head", () => {
  const seen = new Map(); for (const a of custom.assets) { const key = `${a.kind} ${a.id}`; assert.ok(!seen.has(key), `${key} is both ${seen.get(key)} and ${a.name}`); seen.set(key, a.name); }
});
test("a move is the game's own for them, and the library's for everybody else", NATIVE, () => {
  const id = Number(Object.keys(TABLE).find((k) => TABLE[k].swing === 390)), man = npcOf(id), beast = npcOf(1); let asked = 0;
  Moves.play(core([]), man, "swing", () => { asked++; return 5; }); assert.deepEqual(man.played, [390]); assert.equal(asked, 0);
  Moves.play(core([]), beast, "swing", () => 5); assert.deepEqual(beast.played, [5]);
});
test("somebody who kneels stays down until they do something else", NATIVE, () => {
  const id = Number(Object.keys(TABLE).find((k) => TABLE[k].kneel?.then)), queue = [], man = npcOf(id);
  Moves.play(core(queue), man, "kneel", () => 0); queue[0].execute(); const { seq, then } = TABLE[id].kneel; assert.deepEqual(man.played, [seq, then]);
  Moves.play(core(queue), man, "kneel", () => 0); Moves.play(core(queue), man, "swing", () => 0); const before = man.played.length; queue.at(-1).execute(); assert.equal(man.played.length, before);
});
test("a page is spoken once, by whoever has a voice, and strangers are silent", () => {
  const Voice = require("../plugins/areas/tour/Voice.Tour"), heard = [], { play, load, stop } = Voice; Object.assign(Voice, { play: (_, n) => heard.push(n), load: () => {}, stop: () => heard.push("stop") });
  try {
    const player = { getAppearance: () => ({ isMale: () => true }) }, [who] = Talk.voices.keys(), lines = (id) => Talk.voiced(player, [["player", "Hello."], [{ id }, "Hm."]], () => ({ send() {} }));
    for (const l of lines(who)) { l.send(player); l.send(player); } assert.deepEqual(heard, [Talk.nameOf("pm", "Hello."), Talk.nameOf(Talk.voices.get(who), "Hm.")]);
    Talk.hush(player); assert.equal(heard.at(-1), "stop"); heard.length = 0; for (const l of lines(-5)) l.send(player); assert.deepEqual(heard, []);
  } finally { Object.assign(Voice, { play, load, stop }); }
});
test("every page the storytellers can say, and every question to them, has been recorded", () => {
  const listed = JSON.parse(require("node:child_process").execFileSync(process.execPath, [path.join(root, "../forge/people/talk.cjs")], { encoding: "utf8" })), have = JSON.parse(fs.readFileSync(path.join(Talk.FOLDER, "lines.json"), "utf8"));
  assert.deepEqual(Object.keys(listed).filter((name) => !have[name]).map((name) => listed[name].join(": ")), []);
});
test("everybody with a voice has directions for it, and nobody shares one inside an area", () => {
  const said = JSON.parse(fs.readFileSync(path.join(root, "../forge/people/voices.json"), "utf8"));
  for (const [area, all] of Object.entries(Talk.SPEAKERS)) {
    const keys = all.flatMap((one) => (typeof one === "string" ? [one] : Object.keys(one))), used = keys.map((key) => { assert.ok(said[key], `${key} has a voice`); return said[key][0]; });
    assert.equal(new Set(used).size, used.length, `${area}: ${used.filter((v, k) => used.indexOf(v) !== k)}`);
  }
});
test("a clock in a line doesn't change which recording it has", () => { assert.equal(Talk.nameOf("fw_aspen", "In 4:37. I wait."), Talk.nameOf("fw_aspen", "In 12:05. I wait.")); assert.notEqual(Talk.nameOf("fw_aspen", "In 4 days."), Talk.nameOf("fw_aspen", "In 5 days.")); });
test("a recording is read when somebody asks for it", () => {
  const Voice = require("../plugins/areas/tour/Voice.Tour"); let endpoint; Voice.register({ registerContentEndpoint: (_, get) => { endpoint = get; } }); Voice.add(Talk.FOLDER);
  const [name] = Object.keys(JSON.parse(fs.readFileSync(path.join(Talk.FOLDER, "lines.json"), "utf8"))), sent = JSON.parse(JSON.stringify(endpoint(null, [name])));
  assert.equal(sent.audio, fs.readFileSync(path.join(Talk.FOLDER, `${name}.mp3`)).toString("base64")); assert.equal(endpoint(null, ["nobody"]), undefined);
});
test("a message box is read by the narrator of its area, and changing numbers don't make it silent", () => {
  const Voice = require("../plugins/areas/tour/Voice.Tour"), heard = [], { play, load, stop } = Voice; Object.assign(Voice, { play: (_, n) => heard.push(n), load: () => {}, stop: () => {} });
  try {
    const player = {}; for (const narrator of [undefined, Talk.NARRATORS.harrowfield]) for (const line of Talk.voiced(player, [["box", "It is warm."]], () => ({ send() {} }), narrator)) line.send(player);
    assert.deepEqual(heard, [Talk.nameOf("nar", "It is warm."), Talk.nameOf("narf", "It is warm.")]);
    const needle = (n) => Talk.nameOf("nar", `The needle stands at ${n}. The red line is at 7. Above 12 somebody has written: 'NO.'`); assert.equal(needle(3), needle(11));
  } finally { Object.assign(Voice, { play, load, stop }); }
});
test("the client accepts the name of every recording", () => {
  const source = require("node:fs").readFileSync(require("node:path").join(__dirname, "../../client/game/audio/VoiceLines.ts"), "utf8"), accepted = new RegExp(/NAME = \/(.+?)\/,/.exec(source)[1]);
  assert.deepEqual(Object.keys(require("../plugins/areas/people/talk/lines.json")).filter((name) => !accepted.test(name)), []);
});

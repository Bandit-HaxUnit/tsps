"use strict";
/**
 * Everything that people in the custom areas can say in a dialogue, what the player says to them, and the message boxes, as JSON { name: [who, words] },
 * for voice.py --area people --talk. The names and pages are made as the game makes them (Talk.People.js, pages() of an area).
 *   node talk.cjs            the list
 *   node talk.cjs --unheard  dialogue text in the sources that is on no list (to look through after adding a scene)
 */
const fs = require("fs"), path = require("path"), dir = "../../server/plugins/areas", Talk = require(`${dir}/people/Talk.People`), out = {}, up = (s) => (s === "gildedclaw" ? "GildedClaw" : s[0].toUpperCase() + s.slice(1));
const need = (area, name) => require(`${dir}/${area}/${name}.${up(area)}`), source = (area, name) => fs.readFileSync(path.join(__dirname, dir, area, `${name}.${up(area)}.js`), "utf8");
const PREFIX = { harrowfield: "", saltmourn: "", yulemourne: "yf_", mascarelle: "m_", asterfell: "st_", sanctevere: "sv_", faelwyn: "fw_", gildedclaw: "gc_" }, PLAYER = Object.values(Talk.PLAYER);
/** What is done and not said stands between stars or in brackets; a clock is said roughly. */
const words = (text) => text.replace(/\*[^*]*\*|\([^)]*\)/g, " ").replace(/They have \d+:\d\d left/, "They have a few minutes left").replace(/In \d+:\d\d\./, "In a while.").replace(/\s+/g, " ").trim();
const { boxes } = require("./boxes.cjs"), told = (text) => Talk.general(text).replace(/\*/g, "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
/** Tables that boxes.cjs can't find from where they are shown. */
const TABLES = { harrowfield: { Services: ["READING"] }, saltmourn: { Services: ["READING", "GRAVES"] }, yulemourne: { Services: ["READING"] }, mascarelle: { Services: ["READING"] }, asterfell: { Services: ["READING", "DIARY", "LETTER"] },
  sanctevere: { Services: ["READING", "GALLERY", "ROLL"], Under: ["WORKS"] }, faelwyn: { Services: ["READING", "NOTE"] }, gildedclaw: { Services: ["READING", "JOB_LABELS"] }, lampholm: {} };
const STRING = /"((?:[^"\\]|\\.)*)"/g, strings = (code) => [...code.matchAll(STRING)].map((q) => JSON.parse(`"${q[1]}"`));

/** Message boxes, by the narrator of the area. */
function narrate(area, more = []) {
  const { pages = (l) => [l] } = area === "lampholm" ? need("faelwyn", "Shared") : need(area, "Shared"), who = Talk.NARRATORS[area] ?? Talk.NARRATOR;
  for (const text of [...boxes(area, TABLES[area]).texts, ...more]) for (const [, page] of pages([who, text])) if (/[a-z]/i.test(told(page))) out[Talk.nameOf(who, page)] = [who, told(page)];
}
/** A table of a source file as it is, for texts that are put together from it. */
const tableOf = (area, file, name) => { const code = source(area, file), at = code.search(new RegExp(`\\b${name} = [\\[{]`)); if (at < 0) throw new Error(`${area}/${file}: no ${name}`); let k = code.indexOf("=", at) + 1, deep = 0, quote = false; const from = k; for (; ; k++) { const c = code[k]; if (c === '"' && code[k - 1] !== "\\") quote = !quote; if (quote) continue; if ("[{".includes(c)) deep++; if ("]}".includes(c) && !--deep) break; } return new Function(`return ${code.slice(from, k + 1)}`)(); };

/** What is seen in the fountain. */
const LOOKS = () => need("gildedclaw", "Services").LOOKS;
for (const area of Object.keys(PREFIX)) {
  const People = need(area, "People"), { NPC, pages = (l) => [l] } = need(area, "Shared"), prefix = PREFIX[area], { DENY = {}, KEPT = {} } = People;
  const voice = (key) => { const id = NPC[prefix + key] ?? NPC[key], who = Talk.voices.get(id); if (!who) throw new Error(`${area}: ${key} has no voice`); return who; };
  const say = (who, text) => { for (const one of [].concat(who)) for (const [, page] of pages([one, text])) if (/[a-z]/i.test(words(page))) out[Talk.nameOf(one, page)] = [one, words(page)]; };
  const them = (key, lines) => { for (const text of lines ?? []) if (typeof text === "string") say(voice(key), text); };
  /** The lines of a function that chooses between some: every one of them. */
  const either = (lines) => (typeof lines === "function" ? strings(String(lines)).filter((text) => / /.test(text)) : lines);

  for (const [key, person] of Object.entries(People.TALK)) {
    const [greets, topics] = Array.isArray(person) ? person : [person.greets, person.topics]; them(key, either(greets));
    for (const part of ["midnight", "morning", "silence", "gone"]) them(key, person[part]);
    if (key === "perla") them(key, person.still);                    // the others only stand there
    for (const lines of Object.values(person.after ?? {})) them(key, lines); if (KEPT[key]) them(key, [KEPT[key]]);
    for (const topic of topics) {
      if (!Array.isArray(topic)) continue; const [label, said, { deny } = {}] = topic, lines = deny ? [DENY[deny]?.[key]].filter(Boolean) : said; if (!Array.isArray(lines) || !lines.length) continue;
      say(PLAYER, label.replace(/\.\.\.$/, ".")); them(key, lines);
    }
  }
  /** Conversations in the code itself: [who, "words"] with who named as in the file. */
  const scene = (file, names, from = "", to = null) => {
    let code = source(area, file); if (from) { const at = code.indexOf(from); if (at < 0) throw new Error(`${area}/${file}: no ${from}`); code = code.slice(at); } if (to) code = code.slice(0, code.indexOf(to));
    let found = 0; for (const [, who, text] of code.matchAll(/\[(\w+(?:\((?:\w+|"\w+")?\))?|"player"), "((?:[^"\\]|\\.)*)"/g)) { const known = who === '"player"' || who === "ME" ? PLAYER : names[who]; if (known) { say(known, JSON.parse(`"${text}"`)); found++; } }
    if (!found) throw new Error(`${area}/${file}: nobody speaks`);
  };
  /** Every line a crowd may say, by each of the voices it has. */
  const crowd = (who, lines) => { for (const text of lines) say(who, text); };

  const sure = (file) => [...source(area, file).matchAll(/sure\(player, "\w+", "((?:[^"\\]|\\.)*)"/g)].map((q) => q[1]), more = [];
  if (area === "mascarelle") {
    const jars = tableOf(area, "Low", "JARS"); more.push("So far there is only the ash in your bowl.", ...Object.values(People.TALK).flatMap((person) => person.still ?? []));
    for (const [, riddle] of tableOf(area, "Low", "MASKS")) more.push(`The door has a face. Its lips move, and there is hardly any breath in it: ${riddle}`);
    for (const [a, b, c] of tableOf(area, "Low", "RECIPES")) more.push(`A page is pinned over the table, in a small straight hand. 'To get me out again, if I should ever want to. First ${jars[a][1]}. Then ${jars[b][1]}. Last of all ${jars[c][1]}.'`);
  }
  if (area === "asterfell") for (const how of ["It is full.", "There is a little in it.", "It is dry, and it leans towards you."]) more.push(`A bowl, and a sword cut into the stone behind it. ${how}`);
  if (area === "sanctevere") {
    more.push(...sure("Endings"), "There is a small brass '5' on the wheel, and an arrow, pointing at the gauge.", "There is a small brass '4' on the wheel, and an arrow, pointing away from the gauge.", "The needle stands at 0. The red line is at 7. Above 12 somebody has written: 'NO.'");
    for (const text of strings(source(area, "People"))) if (/^\*[^*]*\*$/.test(text) && / /.test(text)) more.push(text.slice(1, -1));
    for (const [name, , did] of tableOf(area, "Under", "NAMES")) for (const hint of tableOf(area, "Under", "HINT")) more.push(`'${name}. ${did} Asleep in the light.' ${hint}`);
    for (const how of ["It is empty.", ...[1, 2, 3].map((n) => `${n} of four things are in it.`)]) more.push(`${how} There are four jars along the walls, and it wants all of them. Somebody will have written down in what order.`);
    for (const text of tableOf(area, "Under", "SCRATCHED")) more.push(`Names, and rows of days. The longest row is nine. Near the bottom is a different hand: 'THE EAST WALL IS LOOSE. ${text.slice(1)}`);
    for (const sin of tableOf(area, "Services", "SINS")) say(PLAYER, sin);
  }
  if (area === "faelwyn") more.push(...sure("Boss"));
  if (area === "gildedclaw") {
    scene("Story", Object.fromEntries(["pip", "dunstan", "celestine", "fizzwick", "biscuit", "marlow", "vermeil"].map((key) => [key, `gc_${key}`])));
    const talks = (key, topics) => { for (const [label, lines] of topics) { say(PLAYER, label); them(key, lines ?? []); } };
    for (const [key, [, topics]] of Object.entries(People.TALK)) for (const [label, lines] of topics) if (!lines) say(PLAYER, label);
    them("vermeil", People.TUBE[0]); talks("vermeil", People.TUBE[1]); talks("pip", People.PIP); them("pip", [...People.PIP_SAYS, People.KEPT_COIN]); them("teller", People.KIND); crowd(["gc_guest_m", "gc_guest_f"], People.GUEST_LINES); them("vermeil", Object.values(need(area, "Boss").SAY).flat()); for (const [, text] of source(area, "Story").matchAll(/\[BOX, "((?:[^"\\]|\\.)*)"/g)) more.push(JSON.parse(`"${text}"`));
    const Speak = need(area, "Speak"); for (const { chat, ...rest } of [Speak.WORDS.guard]) crowd(["gc_guard", "gc_guard2", "gc_cook"], [...chat, ...Object.values(rest)]); for (const { chat, ...rest } of [Speak.WORDS.host]) them("vermeil", [...chat, ...Object.values(rest)]); for (const [text] of [...Object.values(Speak.EXCUSES), ...Object.values(Speak.BAGS)]) say(PLAYER, text);
    more.push("3 bags in 2:41. Your share is 2,970 chips.", "You have 100 chips.", ...Object.values(need(area, "Rules").JOBS).slice(1).map((job) => `Pip turns the menu over. There's another plan on the back: ${job.name.replace(/^The/, "the")}.`), LOOKS(), ...Object.values(need(area, "Boss").SAYS));
  }
  narrate(area, more);

  if (area === "yulemourne") crowd(["yf_carol_f", "yf_carol_m"], strings(source(area, "People").match(/function carol\(.*/)[0]).filter((text) => / /.test(text)));
  if (area === "mascarelle") {
    scene("Corvane", { him: "m_corvane" }); scene("People", { death: "m_death" }, "function found"); scene("People", { him: "m_gondolier" }, "const boatman"); crowd(["m_guest_m", "m_guest_f"], People.CHATTER); say("m_death", source(area, "Endings").match(/name: "The Last Guest" \}, "([^"]+)"/)[1]);
    const asked = source(area, "People").match(/function accuse[\s\S]*?\n\}/)[0]; say(PLAYER, "May I have the last dance?");
    for (const key of Object.keys(need(area, "Story").SUSPECTS)) them(key, [...[...asked.matchAll(/\[who\(key\), "((?:[^"\\]|\\.)*)"/g)].map((q) => q[1]), "Shh. This is my favourite part."]);
  }
  if (area === "asterfell") {
    scene("Oriel", { them: "st_oriel" }); scene("People", { 'who("wenna")': "st_wenna" });
    crowd(["st_folk_m", "st_folk_f"], [...People.CHATTER, ...People.GONE, ...Object.values(People.UNDER).flat()]);
  }
  if (area === "sanctevere") {
    scene("Ansgar", { them: "sv_ansgar" }); scene("Endings", { them: "sv_azrekhan" }, "function beaten"); scene("Under", { "TOBIAS()": "sv_tobias" }); scene("People", { them: "sv_first" }, "Forty-fourth of the line");
    const KINDS = { citizen: ["sv_citizen_m", "sv_citizen_f"], pilgrim: ["sv_citizen_m", "sv_citizen_f"], keeper: ["sv_keeper_m", "sv_keeper_f"], knight: "sv_knight" }; for (const said of [People.FIRST, ...Object.values(People.END)]) for (const [kind, lines] of Object.entries(said)) crowd(KINDS[kind], lines);
    say(PLAYER, "Do you know where Tobias is?"); crowd(KINDS.citizen, strings(source(area, "People").match(/name: "Citizen" \}, S\.pick\(\[(.*?)\]\)/)[1]));
  }
  if (area === "faelwyn") {
    const Tasks = need(area, "Tasks"), SIDE = { silver: "fw_orrivane", dusk: "fw_vespine" }, OFF = { silver: "fw_silver", dusk: "fw_dusk" }, { AMENDS } = need(area, "Story");
    scene("Endings", { I: "fw_ithrenn", M: "fw_maevara" });
    const [, silver, dusk] = source(area, "Boss").match(/side === "silver" \? (\[\[them.*?\]\]) : (\[\[them.*?\]\])/); for (const [who, code] of [["fw_ithrenn", silver], ["fw_maevara", dusk]]) for (const text of strings(code)) say(who, text);
    for (const said of Object.values(People.BESIDE)) for (const [key, lines] of Object.entries(said)) them(key, lines);
    const cold = strings(source(area, "People").match(/s\.respect\[side\] < 0 \? S\.pick\(\[(.*?)\]\)/)[1]); for (const side of ["silver", "dusk"]) crowd(OFF[side], [...People.CHATTER[side], ...cold, ...Object.values(People.AFTER).flatMap((said) => said[side] ?? [])]);
    const aspen = String(People.TALK.aspen.topics[0][1][0]), clock = [...aspen.matchAll(/`([^`]*)`/g)].map((q) => q[1].replace(/\$\{[^`]*?\}(?= left|\. )/, "1:00")); for (const text of clock) say("fw_aspen", text);
    const owed = String(People.TALK.aspen.greets).match(/`([^`]*)`/)[1]; for (let n = 1; n <= AMENDS; n++) say("fw_aspen", owed.replace("${s.amends}", n));
    const captain = source(area, "Tasks"), done = captain.match(/side === "silver" \? S\.pick\(\[(.*?)\]\) : S\.pick\(\[(.*?)\]\)/), smell = "You smell of somebody else's errand. Finish that, or forget it."; if (!captain.includes(smell)) throw new Error("faelwyn/Tasks: the captain says something else");
    for (const [k, side] of Object.keys(SIDE).entries()) {
      crowd(SIDE[side], [smell, ...strings(done[k + 1])]);
      for (const [many, ask, how] of Object.values(Tasks.KINDS)) { say(SIDE[side], ask(side)); for (let n = 0; n <= many; n++) say(SIDE[side], `You have something to do already: ${how(n, side)}.`); }
    }
  }
}
narrate("lampholm");
if (process.argv[2] === "--unheard") {
  for (const area of Object.keys(TABLES)) for (const missed of boxes(area, TABLES[area]).missed) console.log(`box? ${missed}`);
  const heard = new Set(Object.values(out).map(([, text]) => text.slice(0, 25)));
  for (const area of Object.keys(PREFIX)) for (const file of fs.readdirSync(path.join(__dirname, dir, area)).filter((f) => f.endsWith(".js") && !f.startsWith("Tour")))
    for (const q of fs.readFileSync(path.join(__dirname, dir, area, file), "utf8").matchAll(/\[(?!"box")(?:\w+(?:\([^)]*\))?|\{[^}]*\}), "((?:[^"\\]|\\.)* (?:[^"\\]|\\.)*)"\]/g)) { const text = words(JSON.parse(`"${q[1]}"`)); if (/[a-z]/.test(text) && !heard.has(text.slice(0, 25))) console.log(`${area}/${file}: ${text}`); }
} else process.stdout.write(JSON.stringify(out));

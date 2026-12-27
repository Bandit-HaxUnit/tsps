"use strict";
/** The board in the noodle shop: the best of everybody, for each job. It survives a restart, and a broken file only means an empty board. */
const fs = require("node:fs"), path = require("node:path");
const JOBS = 3, file = () => path.join(process.cwd(), "data", "saves", "gildedclaw-records.json");
let board = null;
const empty = () => Array.from({ length: JOBS }, () => ({ time: null, loot: null, unseen: null }));
function all() { if (board) return board; try { const had = JSON.parse(fs.readFileSync(file(), "utf8")); board = Array.isArray(had) && had.length === JOBS ? had : empty(); } catch { board = empty(); } return board; }
function keep() { try { fs.mkdirSync(path.dirname(file()), { recursive: true }); fs.writeFileSync(`${file()}.tmp`, JSON.stringify(board)); fs.renameSync(`${file()}.tmp`, file()); } catch (error) { console.error("[Gilded Claw] the records board wasn't saved", error.message); } }
/** Whether `run` ({ ticks, chips, unseen }) beats `best`, for each of the three things that are kept. */
const beats = { time: (run, had) => !had || run.ticks < had.n, loot: (run, had) => !had || run.chips > had.n, unseen: (run, had) => run.unseen && (!had || run.ticks < had.n) }, value = { time: (r) => r.ticks, loot: (r) => r.chips, unseen: (r) => r.ticks };
/** Writes a run into somebody's own best and into the board. Returns which of the board's lines are new. */
function add(name, own, job, run) { const news = [], b = all()[job]; own[job] ??= { time: null, loot: null, unseen: null }; for (const k of Object.keys(beats)) { if (beats[k](run, own[job][k])) own[job][k] = { n: value[k](run) }; if (beats[k](run, b[k])) { b[k] = { n: value[k](run), who: name }; news.push(k); } } if (news.length) keep(); return news; }
const clock = (ticks) => { const s = Math.round(ticks * .6); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
module.exports = { all, add, clock, empty, reset: (value_ = null) => { board = value_; } };

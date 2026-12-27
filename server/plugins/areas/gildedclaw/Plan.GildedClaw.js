"use strict";

/** The table in the noodle shop: a job, a way in, three to go with you and a way out; and friends, who can take anybody's place. */
const S = require("./Shared.GildedClaw");
const R = require("./Rules.GildedClaw");
const H = require("./Heist.GildedClaw");
const Purse = require("./Purse.GildedClaw");
const { table } = require("./Panels.GildedClaw");
const { BEATS } = require("./Guards.GildedClaw");

const plans = new Map(), AROUND = 14;                         // leader -> { leader, job, wayIn, wayOut, crew: [roles], friends: Map(role -> player), seed }
const pages = new WeakMap(), READY_ROOM = [61, 48];
const atTable = (player) => { const t = S.isHere(player) && S.local(player.getLocation()); return Boolean(t) && S.apart(t, S.PLACE.spot.table) <= AROUND; };
const planOf = (player) => plans.get(player) ?? [...plans.values()].find((p) => [...p.friends.values()].includes(player)) ?? null;
const seed = () => 1 + Math.floor(Math.random() * 1e9);
/** Tonight is decided when the plan is begun, so that what is found out about it is true. It stays until that job has been tried. */
function tonight(player) { const s = Purse.of(player); if (!s.night) { s.night = seed(); Purse.save(player, s); } return s.night; }
function open(leader) { let p = plans.get(leader); if (!p) { const s = Purse.of(leader), last = s.plan ?? {}; plans.set(leader, p = { leader, job: Math.min(last.job ?? 0, s.unlocked - 1), wayIn: R.WAYS_IN[last.wayIn] ? last.wayIn : "kitchen", wayOut: R.WAYS_OUT[last.wayOut] ? last.wayOut : "kitchen", crew: Array.isArray(last.crew) && last.crew.every((c) => R.ROLES[c]) && last.crew.length === 3 ? [...last.crew] : ["pip", "dunstan", "celestine"], friends: new Map(), seed: tonight(leader) }); } return p; }
const cluesOf = (plan) => plan.clues ?? [...new Set([plan.leader, ...plan.friends.values()].flatMap((p) => Purse.of(p).clues))];
/** A friend takes a place: that one stays at home. */
function join(plan, player, role) { if (plans.get(plan.leader) !== plan || plan.leader === player || plan.friends.has(role) || !plan.crew.includes(role)) return false; leave(player); plan.friends.set(role, player); refresh(plan); return true; }
function leave(player) { for (const p of plans.values()) { let had = false; for (const [role, who] of p.friends) if (who === player) { p.friends.delete(role); had = true; } if (had) refresh(p); } const mine = plans.get(player); plans.delete(player); if (mine) for (const f of mine.friends.values()) { f.sendMessage("The plan is off."); table.close(f); } }
function start(plan) {
  for (const [role, p] of plan.friends) if (!atTable(p) || p.isRegistered?.() === false) plan.friends.delete(role); if (!atTable(plan.leader) || plan.crew.length !== R.SIZE) return null; const clues = cluesOf(plan), team = [{ player: plan.leader, role: "you" }, ...[...plan.friends].map(([role, player]) => ({ player, role }))]; plans.delete(plan.leader);
  for (const { player } of team) { player.getPacketSender().sendInterfaceRemoval(); const s = Purse.of(player); s.clues = []; s.night = null; if (player === plan.leader) s.plan = { job: plan.job, wayIn: plan.wayIn, wayOut: plan.wayOut, crew: plan.crew }; Purse.save(player, s); }
  return new H.Heist({ job: plan.job, wayIn: plan.wayIn, wayOut: plan.wayOut, crew: plan.crew, seed: plan.seed, clues }, team);
}

// ---------------------------------------------------------------- what the table shows
const viewers = (plan) => [plan.leader, ...plan.friends.values()].filter((p) => table.isOpen(p)), refresh = (plan) => { for (const p of viewers(plan)) draw(p, plan); };
const names = (list) => list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list.at(-1)}` : list[0] ?? "nobody";
/** What is known, and in what words: { clue: text }. */
function known(plan) { const n = R.night(plan.seed, plan.job), c = cluesOf(plan), out = {}; for (const [k, v] of Object.entries(R.CLUES)) out[k] = c.includes(k) ? { patrol: "Red dots: where the guards walk.", code: `It's ${n.code}.`, combination: `It's ${n.combination}.`, wheels: `They're ${n.wheels.split("").slice(0, 3).join(", ")}.`, surprise: R.SURPRISES[n.surprises[0].key].hint }[k] : null; for (const [k, v] of Object.entries(R.CLUES)) out[k] ??= { ask: v.from }; return out; }
function draw(player, plan) {
  const w = table, mine = plan.leader === player, page = pages.get(player) ?? "plan", save = Purse.of(plan.leader); for (const k of Object.keys(w.pages)) { w.set(player, `page:${k}`, { chosen: page === k }); w.show(player, w.pages[k], page === k); } w.words(player, w.whose, mine ? "" : `${plan.leader.getUsername()}'s plan`);
  if (page === "plan") { R.JOBS.forEach((j, k) => w.set(player, `job:${k}`, { chosen: plan.job === k, can: k < save.unlocked && mine || plan.job === k, words: k < save.unlocked ? j.name : "Not yet" })); w.words(player, w.brief, R.JOBS[plan.job].brief); for (const k of Object.keys(R.WAYS_IN)) w.set(player, `in:${k}`, { chosen: plan.wayIn === k, can: mine || plan.wayIn === k }); for (const k of Object.keys(R.WAYS_OUT)) w.set(player, `out:${k}`, { chosen: plan.wayOut === k, can: mine || plan.wayOut === k }); w.words(player, w.inNote, R.WAYS_IN[plan.wayIn].note); w.words(player, w.outNote, R.WAYS_OUT[plan.wayOut].note); }
  if (page === "crew") for (const who of R.CREW) { const c = w.cards[who], friend = plan.friends.get(who), inn = plan.crew.includes(who); w.once(player, c.face.n, who, (s) => s.sendNpcHeadOnInterface(S.NPC[R.ROLES[who].npc], w.uid(c.face.n))); w.show(player, c.rim, inn); w.set(player, `crew:${who}`, friend ? { words: friend.getUsername(), chosen: true, can: friend === player || mine } : mine ? { words: inn ? "With you" : "Stays home", chosen: inn, can: inn || plan.crew.length < R.SIZE } : { words: inn ? "Take their place" : "Stays home", can: inn } ); }
  if (page === "blueprint") { const know = known(plan), target = { safe: "counting", strongbox: "rollers", hoard: "hoard" }[R.JOBS[plan.job].target]; for (const [k, r] of Object.entries(w.rooms)) w.show(player, r, k === target); for (const c of w.clues) { const k = know[c.k], got = typeof k === "string"; w.show(player, c.yes, got); w.words(player, c.t, got ? k : k.ask); }
    const spots = typeof know.patrol === "string" ? R.JOBS[plan.job].guards.flatMap((g) => (BEATS[g]?.[R.night(plan.seed, plan.job).beats[g].route % BEATS[g].length] ?? []).map((t) => t)) : []; w.guards.forEach((g, k) => { const t = spots[k]; w.show(player, g, Boolean(t)); if (t) w.move(player, g, 8 + (t[0] - 62) * 3, 7 + (147 - t[1]) * 3); }); }
  const full = plan.crew.length === R.SIZE; w.words(player, w.sum, `${R.JOBS[plan.job].name} with ${names(plan.crew.map((r) => R.ROLES[r].name))}`); w.words(player, w.note, !full ? "Choose three to go with you. Friends at this table can take anybody's place." : mine ? plan.friends.size ? `${names([...plan.friends.values()].map((p) => p.getUsername()))} will go with you.` : "Friends at this table can take anybody's place." : planOf(player) === plan ? `Waiting for ${plan.leader.getUsername()}.` : "Take somebody's place to go along."); w.set(player, "go", { words: mine ? "Go!" : "Leave the plan", chosen: mine && full, can: mine ? full : true });
}
const looking = new WeakMap();
function pressed(player, key) {
  const plan = plans.get(player) ?? planOf(player) ?? looking.get(player); if (!plan || plans.get(plan.leader) !== plan) return table.close(player); const mine = plan.leader === player, [what, value] = key.split(":"); if (what === "page") { pages.set(player, value); return draw(player, plan); }
  if (what === "go") { if (!mine) { leave(player); looking.delete(player); return table.close(player); } start(plan); return; }
  if (what === "crew") { if (!mine) { if (plan.friends.get(value) === player) leave(player); else if (join(plan, player, value)) { player.sendMessage(`You're in, as ${R.ROLES[value].full}. ${plan.leader.getUsername()} says when.`); plan.leader.sendMessage(`${player.getUsername()} is in, as ${R.ROLES[value].full}.`); } } else if (plan.friends.has(value)) { const f = plan.friends.get(value); plan.friends.delete(value); f.sendMessage(`${R.ROLES[value].name} is going after all.`); } else if (plan.crew.includes(value)) plan.crew = plan.crew.filter((c) => c !== value); else if (plan.crew.length < R.SIZE) plan.crew.push(value); draw(player, plan); return refresh(plan); }
  if (!mine) return; if (what === "job" && Number(value) < Purse.of(player).unlocked) plan.job = Number(value); if (what === "in" && R.WAYS_IN[value]) plan.wayIn = value; if (what === "out" && R.WAYS_OUT[value]) plan.wayOut = value; refresh(plan);
}
/** Somebody sits down: at their own plan, or at that of whoever is planning already. */
function sit(player) {
  const show = (plan) => { looking.set(player, plan); if (!pages.has(player)) pages.set(player, "plan"); if (plan.leader !== player) pages.set(player, "crew"); table.open(player); draw(player, plan); }, mine = () => { leave(player); show(open(player)); }, had = planOf(player); if (had) return show(had);
  const others = [...plans.values()].filter((p) => p.friends.size < p.crew.length).slice(0, 3); if (!others.length) return mine(); S.choose(player, "The table", ...others.map((p) => [`Join ${p.leader.getUsername()}`, () => { if (plans.get(p.leader) === p) show(p); else player.sendMessage("Too late: they have left without you."); }]), ["Plan one of your own", mine]);
}
/** ::clawplan JOB WAYIN WAYOUT a,b,c [SEED] [clue,clue]: lays a plan without the table, for whoever runs the server. */
function command({ player, parts }) {
  if (player.getRights() === S.core().PlayerRights.NONE) return false; const [, job, wayIn, wayOut, crew, night, clues] = parts, p = open(player); Object.assign(p, { job: Number(job) || 0, wayIn: R.WAYS_IN[wayIn] ? wayIn : p.wayIn, wayOut: R.WAYS_OUT[wayOut] ? wayOut : p.wayOut, crew: crew ? crew.split(",").filter((c) => R.ROLES[c]) : p.crew, seed: Number(night) || p.seed, clues: clues ? clues.split(",") : p.clues });
  player.sendMessage(`Plan: ${R.JOBS[p.job].name}, in by ${p.wayIn}, out by ${p.wayOut}, with ${p.crew.join(", ")}, night ${p.seed}.`); refresh(p); return true;
}
function tick() { for (const [leader, p] of [...plans]) if (leader.isRegistered?.() === false || !atTable(leader)) leave(leader); else for (const [role, who] of p.friends) if (who.isRegistered?.() === false || !atTable(who)) { p.friends.delete(role); refresh(p); } }
function register(api) { table.register(api, pressed); api.registerCommand("clawplan", command, api.core.PlayerRights.NONE, "Lay a heist plan (owner)"); api.onPlayerLogout(({ player }) => leave(player)); }
module.exports = { plans, atTable, planOf, open, join, leave, start, tick, register, sit, tonight, known, READY_ROOM };

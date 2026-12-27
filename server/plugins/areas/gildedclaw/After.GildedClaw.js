"use strict";
/** When a job is over: what it was worth, whether it's a record, and what comes next. */
const S = require("./Shared.GildedClaw");
const R = require("./Rules.GildedClaw");
const Purse = require("./Purse.GildedClaw");
const Records = require("./Records.GildedClaw");
/** next(player, result): the story goes on. */
const hooks = { next: null };
function settle(h) {
  const home = h.out.filter((o) => !o.caught && !o.away), bags = home.reduce((n, o) => n + o.bags, 0), won = bags > 0, people = Math.max(1, home.length); if (!home.length) return null;
  const chips = R.takings(h.plan.job, bags, { players: people, quiet: !h.seenEver }), run = { ticks: h.clock, chips, unseen: won && !h.seenEver }; const results = [];
  for (const { player } of home) { if (player.isRegistered?.() === false) continue; const s = Purse.of(player), first = won && s.unlocked === h.plan.job + 1; s.runs = [{ job: h.plan.job, bags, ticks: h.clock, unseen: !h.seenEver }, ...s.runs].slice(0, 10); if (won) s.wins++; let news = []; if (won) news = Records.add(player.getUsername(), s.best, h.plan.job, run); if (first && s.unlocked < R.JOBS.length) s.unlocked++; Purse.save(player, s); if (won) Purse.give(player, chips);
    const lines = won ? [["box", `${bags} bag${bags > 1 ? "s" : ""} in ${Records.clock(h.clock)}${h.seenEver ? "" : ", and nobody ever saw you"}. Your share is ${chips.toLocaleString("en-US")} chips.`]] : [["box", "You're out, and nobody has been caught. Nobody has any money either."]]; if (news.length) lines.push(["box", "That's a new record! Somebody is already writing it on the board."]); const result = { job: h.plan.job, won, first, bags, chips, boss: h.beaten === true, alone: people === 1, crew: h.plan.crew };
    results.push(result); const then = () => hooks.next?.(player, result); S.say(player, lines, then); }
  return results;
}
module.exports = { settle, hooks };

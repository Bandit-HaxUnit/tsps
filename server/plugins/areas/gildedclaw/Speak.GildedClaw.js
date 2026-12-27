"use strict";

/**
 * Talking to people in the middle of a job. A guard who meets you where you may be is glad of the company, and looks at nothing else
 * meanwhile. Where you may not be, he wants a reason: one of them fits the room you're in, and he believes it once. A wrong one, or a
 * more than two bags in your arms, and it's the fountain. You can always run instead.
 */
const S = require("./Shared.GildedClaw");
const R = require("./Rules.GildedClaw");
const Hud = require("./Hud.GildedClaw");

const CHAT = 14, ANSWER = 16, BELIEVED = 30;                 // ticks: how long he chats, how long he waits for an answer, how long he looks the other way
/** What you can say, and the rooms where it's true enough. */
const EXCUSES = {
  cook: ["I'm the new cook.", ["kitchen", "west", "dock"]], band: ["I'm with the band.", ["stage", "backstage", "laundry"]],
  pipes: ["I'm here about the pipes.", ["vaults", "vaults2", "boiler", "archive", "hoard"]], accounts: ["I'm here to check the accounts.", ["counting", "teller", "office", "rollers", "east", "guards"]],
};
/** And with a bag or two in your arms. */
const BAGS = { towels: ["It's only towels.", ["laundry", "backstage", "stage"]], noodles: ["Noodles. Mind, they're hot.", ["kitchen", "west", "dock", "bar"]] }, MOST = 2;
const RUN = "Look, behind you!";
const WORDS = {
  guard: { chat: ["Evening. Enjoying yourself? I'm not allowed to.", "You haven't seen anybody creeping about, have you? No. You'd have said."], again: "You again. You ask a lot of questions for somebody who isn't playing.", why: "You can't be in here. What are you doing back here?", bag: "What have you got in the bag?", fine: "Oh. Right. Nobody tells me anything. Carry on.", no: "No, you aren't. This way, please. Mind the edge, it's slippery." },
  host: { chat: ["Good evening! Are you being looked after? You look like somebody who's about to be unlucky.", "Have you seen the chandelier? Do look up. Everybody should, once an hour."], again: "How lovely to see you again. Haven't you any money left to be losing?", why: "Dear me. Guests don't usually find their way back here. Are you lost?", bag: "What a handsome bag. It looks just like one of mine.", fine: "But of course you are. How thorough of me.", no: "I don't think so, do you? Let me show you the fountain. It's my favourite." },
};
const REMARKS = ["Not now. I'm winning. I think.", "Shh. You'll put me off."], BUSY = "Do you mind? We're in the middle of a hand.";
/** The excuse that will do in a room, or none. */
const fits = (room, bags = 0) => (bags > MOST ? null : Object.entries(bags ? BAGS : EXCUSES).find(([, [, rooms]]) => rooms.includes(room))?.[0] ?? null);

function guard(h, player, g) {
  const them = { id: g.npc.getId(), name: g.host ? "Mr. Vermeil" : g.npc.getId() === S.NPC.gc_cook ? "Head chef" : "Casino guard" }, words = g.host ? WORDS.host : WORDS.guard, tile = h.tileOf(player), bags = h.bagsOf(player);
  if (h.hunting) { h.caught(player); return; } if (h.asked.has(player)) return;
  if (g.off) { player.sendMessage("They're looking at something much more interesting than you. Leave it that way."); return; }
  if (h.welcome(player)) {
    g.chats = (g.chats ?? 0) + 1; g.distract(CHAT, tile); if (g.chats < 3) { S.say(player, [[them, words.chat[g.chats - 1]]]); player.sendMessage("As long as they're talking to you, they aren't looking at anybody else."); return; }
    S.say(player, [[them, words.again]]); if (g.chats === 3) h.add(6, "You've been asking questions"); return;
  }
  h.asked.set(player, { g, until: h.clock + ANSWER }); g.distract(ANSWER + 2, tile);
  const mine = () => !h.over && !h.fight && h.players.includes(player) && h.asked.get(player)?.g === g, done = (run) => () => { if (!mine()) return; h.asked.delete(player); run(); };
  const no = () => S.say(player, [[them, words.no]]), list = bags ? BAGS : EXCUSES, answer = (key) => done(() => {
    if (!g.fooled && fits(h.roomOf(player), bags) === key) { g.fooled = true; g.distract(BELIEVED, null); S.say(player, [["player", list[key][0]], [them, words.fine]]); h.add(3, "You had to explain yourself"); player.sendMessage("They believe you. They won't a second time."); return; }
    no(); h.caught(player); });
  const run = done(() => { player.forceChat(RUN); g.distract(3, null); h.bolt(player, g, "You ran away from a guard"); });
  S.say(player, [[them, bags ? words.bag : words.why]], () => { if (mine()) S.choose(player, bags ? "What's in the bag?" : "What are you doing here?", ...Object.keys(list).map((key) => [list[key][0], answer(key)]), ["(Run.)", run]); });
}
/** Whoever hasn't answered in time has given an answer. */
function waiting(h) { for (const [player, a] of [...h.asked]) { if (!h.players.includes(player)) { h.asked.delete(player); continue; } const away = S.apart(h.tileOf(player) ?? [0, 0], a.g.tile) > 2; if (h.clock < a.until && !away) continue; h.asked.delete(player); a.g.distract(1, null); if (player.getInterfaceId?.() !== undefined) player.getPacketSender().sendInterfaceRemoval(); h.bolt(player, a.g, away ? "You walked away from a guard's question" : "You had no answer for a guard"); } }
/** Talk-to, on anybody at all, during a job. */
function speak(h, player, npc) {
  if (h.over || h.fight) return; const g = h.guards.find((x) => x.npc === npc), mate = h.mates.find((m) => m.npc === npc); npc.setPositionToFace?.(player.getLocation());
  if (mate) return Hud.orders(player, h, mate); if (g && g.kind !== "guest") return guard(h, player, g); if (h.rival?.npc === npc) return void h.stopRival(player);
  if (npc === h.inspector) { h.add(8, "The health inspector has your name"); npc.forceChat("Name? And when did you last wash your hands?"); return; }
  npc.forceChat(g ? BUSY : S.pick(REMARKS)); if (g && !h.welcome(player) && !g.bothered) { g.bothered = true; h.add(6, "A high roller has complained about you"); }
}
module.exports = { EXCUSES, BAGS, MOST, WORDS, RUN, REMARKS, BUSY, CHAT, ANSWER, BELIEVED, fits, speak, waiting };

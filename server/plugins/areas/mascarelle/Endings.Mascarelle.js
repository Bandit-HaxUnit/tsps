"use strict";

/**
 * The great orchestrion, and what is done with it. Stopped, Death goes free, everybody rests, and for a few minutes the city is
 * silent and empty for all who are in it. Left to play, they dance on and are grateful. Either way there is a mask in it, the Count
 * is back in his ballroom afterwards, and the other ending is one more fight away.
 */
const S = require("./Shared.Mascarelle");
const Freeze = require("./Freeze.Mascarelle");
const Services = require("./Services.Mascarelle");
const Story = require("./Story.Mascarelle");
const Tour = require("./Tour.Mascarelle");
const Valcorin = require("./Valcorin.Mascarelle");
const { NPC } = S;

const COINS = 995, REWARD = { stop: { mask: 50724, coins: 40000, said: "Somebody has put a half mask in your hand, with one painted tear. You didn't see who. The hand was very cold, and very kind." }, play: { mask: 50725, coins: 60000, said: "They press a golden half mask on you, and a purse. Everybody wants to shake your hand. Nobody lets go of it quite as soon as you'd like." } };
function give(player, id, amount) {
  const { Item } = S.core(), item = new Item(id, amount), bag = player.getInventory();
  if (bag.canHold?.(item) ?? bag.getFreeSlots() > 0) { bag.add(item); return true; }
  player.getBank?.(0)?.add?.(item); player.sendMessage("Your hands are full. It has been put in your bank."); return false;
}
function finish(player, which) {
  const reward = REWARD[which], story = Story.of(player), first = !story.ends[which];
  Story.change(player, { count: false, ends: { ...story.ends, [which]: story.ends[which] + 1 } });
  if (first || !player.getInventory().contains?.(reward.mask)) give(player, reward.mask, 1); give(player, COINS, first ? reward.coins : reward.coins / 4);
  player.sendMessage(`<col=7a1f1f>${reward.said}</col>`);
  if (which === "stop") { Freeze.turn("silence"); player.moveTo(S.at(96, 92)); }
  if (first) player.sendMessage(Story.of(player).ends[which === "stop" ? "play" : "stop"] ? "You have seen both ends of the evening." : "It could have ended the other way. The Count will be back; and Nonna Perla knows how to begin the night again.");
}
const deciding = new WeakSet();
function decide(player, which) {
  Services.close(player); if (!Story.of(player).count || Valcorin.boss.fight) return;
  deciding.add(player); Tour.endings[which].start({ player, parts: [] });
  if (!Tour.endings[which].isTouring(player)) { deciding.delete(player); finish(player, which); }      // the scene couldn't be shown; the choice still counts
}
function touch(event) {
  if (!Services.isPiece(event, "orchestrion")) return false; const { player } = event;
  if (Valcorin.boss.fight) { player.sendMessage("He is between you and it, wherever you stand."); return true; }
  if (!Story.of(player).count) { S.say(player, [["box", "Pipes, drums, little gilded musicians, and in the middle a wheel as tall as you are. It is warm, and it turns without a sound. There is no handle on this side."], ["box", "Behind you the Count clears his throat. As long as he is standing you will not get your hand on it."]]); return true; }
  S.say(player, [["box", "The great wheel turns. Nobody is holding you back. You could put your hand on it, and it would stop. Then Death would go free, and everybody here would have a hundred years to pay."], ["box", "Or you could leave it alone. They would dance on. They would be so grateful."]], () => S.choose(player,
    ["Stop the music.", () => decide(player, "stop")], ["Let it play.", () => decide(player, "play")], ["Not yet.", () => Services.close(player)]));
  return true;
}
const listen = (event) => { if (!Services.isPiece(event, "orchestrion")) return false; S.say(event.player, [["box", "One, two, three. If you listen for long enough there is a fourth beat, very soft, where somebody's feet don't touch the floor."]]); return true; };
function register(api) {
  Tour.onEnd((player, which) => { if (deciding.delete(player)) finish(player, which); });
  api.onObjectInteraction("The great orchestrion", { Touch: touch, Listen: listen });
  api.onNpcInteraction("The Last Guest", { "Talk-to": ({ player, npcId, npc }) => { const id = npcId ?? npc?.getId(); if (id !== NPC.m_death) return false; S.say(player, [[{ id, name: "The Last Guest" }, "Not now. Please. I would have to take your hand."]]); return true; } });
}
module.exports = { REWARD, finish, decide, register };

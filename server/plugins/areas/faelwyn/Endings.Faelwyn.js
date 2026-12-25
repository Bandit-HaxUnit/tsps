"use strict";

/**
 * What becomes of the war, for one player. SILVERBOUGH WINS and DUSKBLOOM WINS are open to whoever has beaten the other one; whoever has
 * beaten both may choose either, or tell them THE TRUTH, if they have found it. It is the player's own ending: who stands by Seren's
 * pool, and what the elves say. The fighting begins again by itself, since it always has. Everything can be done over, as often as wanted.
 */
const S = require("./Shared.Faelwyn");
const Boss = require("./Boss.Faelwyn");
const Story = require("./Story.Faelwyn");
const Respect = require("./Respect.Faelwyn");
const Tour = require("./Tour.Faelwyn");
const War = require("./War.Faelwyn");
const { NPC } = S, COINS = 995, FIRST = 75000, AGAIN = 18000;
const REWARD = {
  silver: { item: 50756, at: [90, 66], said: "Somebody has left a mantle on the bench beside you: green, with silver leaves on the shoulders. It is very well made. The elf who was carrying it has gone already. They didn't want to have to talk to you." },
  dusk: { item: 50757, at: [90, 72], said: "Something is lying on the bench beside you, folded into the shape of a moon. It is a veil, violet and silver. Whoever put it there has scratched a word into the bench with a fingernail: 'Enough?'" },
  truth: { item: 50758, at: [90, 69], said: "They have made a wreath, between the two of them, and argued about it the whole time. It has leaves of both colours. 'It's Sael's,' says Ithrenn. 'You had better have it,' says Maevara. 'We'd only fight about who keeps it.'" },
};
function give(player, id, amount) { const { Item } = S.core(), item = new Item(id, amount), bag = player.getInventory(); if (bag.canHold?.(item) ?? bag.getFreeSlots() > 0) { bag.add(item); return true; } player.getBank?.(0)?.add?.(item); player.sendMessage("Your hands are full. It has been put in your bank."); return false; }
const has = (player, id) => player.getInventory().contains?.(id) || (player.getEquipment?.()?.getItems?.() ?? []).some((item) => item?.getId?.() === id);
function finish(player, which) {
  const reward = REWARD[which], story = Story.of(player), first = !story.ends[which]; Story.change(player, { beat: null, last: which, ends: { ...story.ends, [which]: story.ends[which] + 1 } }); if (first || !has(player, reward.item)) give(player, reward.item, 1); give(player, COINS, first ? FIRST : AGAIN);
  player.moveTo(S.at(...reward.at)); Story.tell(player, reward.said); if (which === "truth") for (const side of Object.keys(S.SIDES)) Respect.add(player, side, 10); else { War.takes(which); Respect.add(player, which, 10); }
  const left = Story.ENDS.filter((end) => !Story.of(player).ends[end]).length;
  if (first) player.sendMessage(left ? "By the evening there is fighting on the hill again. There always is. You can climb up again whenever you like, and choose otherwise; or ask Aspen, in the Quiet Field, to tell it to you from the beginning." : "You have seen all three ends of it. Aspen says that the third one is the only one which anybody has ever cried at.");
}
const deciding = new WeakSet(), close = (player) => player.getPacketSender().sendInterfaceRemoval();
function decide(player, which) {
  close(player); if (!allowed(player, which) || deciding.has(player)) return; deciding.add(player); Tour.endings[which].start({ player, parts: [] });
  if (!Tour.endings[which].isTouring(player)) { deciding.delete(player); finish(player, which); }      // the scene couldn't be shown; the choice still counts
}
const allowed = (player, which) => { const { beat } = Story.of(player); return beat === "both" ? which !== "truth" || Story.knows(player, "truth") : beat === which; };
const LABEL = { silver: "The Silverbough win.", dusk: "The Duskbloom win.", truth: "Tell them what happened to Sael." };
const ASK = {
  silver: "The Silverbough will have the hill, and Maevara won't come back from it. It'll be finished, and that is something. Ithrenn is looking at the blade, and not at her.",
  dusk: "The Duskbloom will have the hill, and Ithrenn won't come back from it. It'll be finished, and that is something. Maevara is looking at the moon, and not at them.",
  truth: "You have the letter, and the page. They're both on their knees, and too tired to do anything but listen. It has taken a thousand years to get them there.",
};
const sure = (player, which) => S.say(player, [["box", ASK[which]]], () => S.choose(player, [which === "truth" ? "Read them the letter." : "Yes. End it.", () => decide(player, which)], ["Let me think.", () => choose(player)]));
function choose(player) {
  const s = Story.of(player), ways = Story.ENDS.filter((which) => allowed(player, which)); if (!s.beat) return; const more = s.beat === "both" && !Story.knows(player, "truth") ? [["Why are you doing this?", () => why(player)]] : [];
  S.choose(player, ...ways.map((which) => [LABEL[which], () => sure(player, which)]), ...more, ["Neither. Go home, all of you.", () => { close(player); Story.change(player, { beat: null }); player.sendMessage("They help each other up. It takes them a moment to notice, and then they let go. It isn't over. (You can fight them again and decide then)"); }], ["Not yet.", () => close(player)]);
}
const I = { id: NPC.fw_ithrenn_free, name: "Ithrenn" }, M = { id: NPC.fw_maevara_free, name: "Maevara" };
const why = (player) => S.say(player, [[I, "She knows why."], [M, "They know why."], ["box", "They both look at you as if you ought to know as well. You have a feeling that neither of them does. (You haven't found out yet what really happened. Ask Halewin and Ennoveth, and then look for what they couldn't tell you)"]], () => choose(player));
const greeted = new WeakMap();
function beaten(player) {
  const { beat } = Story.of(player); if (!beat) return; if (greeted.get(player) === Boss.fight() && greeted.has(player)) { choose(player); return; }
  const said = { silver: [["box", "Maevara is on her knees, and the moon behind her head has gone out. Ithrenn stands over her. The blade is quite still."], [M, "Well, go on. You've been promising me for long enough."], [I, "...You. Outsider. You came up here to end it. Say how."]],
    dusk: [["box", "Ithrenn is on one knee, with their weight on the glaive. Maevara stands in front of them, with one hand raised. There is light in it. It isn't going anywhere."], [I, "Your left foot. It was in the right place. For once."], [M, "Be quiet. Be QUIET. ...You there. Tell me what I'm to do."]],
    both: [["box", "They are both down. They've ended up beside each other, back to back, holding each other upright, and neither of them has noticed yet."], [I, "Who ARE you?"], [M, "They're nobody. They're an outsider. ...Listen how quiet it is."]] }[beat]; S.say(player, said, () => choose(player));
}
function register(api) { Tour.onEnd((player, which) => { if (deciding.delete(player)) finish(player, which); }); Boss.onBeaten(beaten); }
module.exports = { REWARD, FIRST, AGAIN, allowed, finish, decide, choose, beaten, register };

"use strict";

/**
 * The way down to the star, and what becomes of it once it is calm. Sent home, there is no star over Asterfell for a while and no
 * rules, and the village has to do without its god. Kept, it cries more softly for whoever kept it, and gives a blessing at its
 * shrine. Either way it can be gone through again for the other (Hesper).
 */
const S = require("./Shared.Asterfell");
const Newborn = require("./Newborn.Asterfell");
const Services = require("./Services.Asterfell");
const Star = require("./Star.Asterfell");
const Story = require("./Story.Asterfell");
const Tour = require("./Tour.Asterfell");
const { NPC } = S;

const COINS = 995, EDGE = [102, 98], REWARD = { home: { item: 50735, coins: 60000, said: "Wenna puts something round your shoulders. It is violet, and there are stars in it, and it isn't a veil. 'It's only to keep warm,' she says." }, keep: { item: 50736, coins: 60000, said: "In the morning there is a lantern outside your door. There is a small light in it, that isn't a flame. When you pick it up it leans towards you." } };
function give(player, id, amount) {
  const { Item } = S.core(), item = new Item(id, amount), bag = player.getInventory();
  if (bag.canHold?.(item) ?? bag.getFreeSlots() > 0) { bag.add(item); return true; }
  player.getBank?.(0)?.add?.(item); player.sendMessage("Your hands are full. It has been put in your bank."); return false;
}
function finish(player, which) {
  const reward = REWARD[which], story = Story.of(player), first = !story.ends[which], other = which === "home" ? "keep" : "home";
  Story.change(player, { star: false, trying: false, last: which, ends: { ...story.ends, [which]: story.ends[which] + 1 } });
  if (first || !player.getInventory().contains?.(reward.item)) give(player, reward.item, 1); give(player, COINS, first ? reward.coins : reward.coins / 4);
  Story.tell(player, reward.said); player.moveTo(S.at(...EDGE)); if (which === "home") Star.turn("silence");
  if (first) player.sendMessage(Story.of(player).ends[other] ? "You have seen both ends of it." : "It could have ended the other way. Hesper, up in the observatory, can't stop thinking about it either.");
}
const deciding = new WeakSet();
function decide(player, which) {
  Services.close(player); if (!Story.of(player).star || Newborn.boss.fight || deciding.has(player)) return;
  deciding.add(player); Tour.endings[which].start({ player, parts: [] });
  if (!Tour.endings[which].isTouring(player)) { deciding.delete(player); finish(player, which); }      // the scene couldn't be shown; the choice still counts
}
function choose(player) {
  S.say(player, [["box", "It is awake. It isn't crying. It has got two of its fingers round your wrist, and it is looking at you to see what you will do."], ["box", "The cuffs have a catch at the back, just as Harl said. If you open them it will go up, because that is what they do. Somebody is calling it. Then the village will have nothing but itself."],
    ["box", "Or you could take the chains off, and stay, and sing to it. It would stay if you asked. It doesn't know that it could say no. They would be so happy."]], () => S.choose(player,
    ["Open the cuffs. Send it home.", () => decide(player, "home")], ["Ask it to stay.", () => decide(player, "keep")], ["Hold its hand a little longer.", () => Services.close(player)]));
}
/** The star in the crater: to listen to, and then to go down to. */
function listen(event) {
  if (!S.ours(event, "fallenstar") && !S.ours(event, "fallenstar_gone")) return false; const { player } = event, story = Story.of(player);
  if (Star.isSilent()) { Services.box(player, "There is nothing here but a round place in the ground, and it's warm. You find that you are standing on tiptoe."); return true; }
  if (story.star) { choose(player); return true; }
  if (story.oriel && Story.whole(player)) {
    S.say(player, [["box", "Close to, it isn't a stone, and it isn't a light. It's curled up. You can see its back going up and down."], ["box", "You have the whole song. There is a way down to it between the splinters. It has heard you: it is holding its breath."]], () => S.choose(player,
      ["Go down to it.", () => { Services.close(player); player.getMovementQueue().reset(); player.moveTo(Newborn.boss.tile(...Newborn.IN)); player.sendMessage("You slide down between the splinters, into the bowl. Something the size of a barn tries to hide behind its own hands."); }], ["Not yet.", () => Services.close(player)])); return true;
  }
  Services.box(player, ...(story.last === "keep" ? ["It knows your step. It goes gold, and then it hiccups."] : [`You put your ear as near to it as you dare. ${Story.knows(player, "cries") ? "Under the hum there is another sound, over and over. You know what it is. Anybody would." : "It hums. There is something under the hum that makes you want to pick somebody up."}`, ...(story.oriel ? ["It would only take a song. But you haven't got all of it yet."] : [])])); return true;
}
function calm({ player, npcId, npc }) {
  if ((npcId ?? npc?.getId()) !== NPC.st_newborn_calm) return false;
  if (Story.of(player).star) choose(player); else Services.box(player, "It looks at you. It isn't sure whether it knows you, so it holds up its hand, just in case."); return true;
}
/** With the star gone, so is what lies in the crater; and it is back when somebody else's night comes round. */
let there = null;
function seen(phase, before) {
  if (phase !== "silence" && before !== "silence") return; const { GameObject, ObjectManager } = S.core(), place = Tour.CRATER, at = S.at(place.x, place.y);
  const old = there ?? ObjectManager.findStaticObject?.(at, S.LOC.fallenstar) ?? new GameObject(S.LOC.fallenstar, at, 10, 0, null), next = new GameObject(S.LOC[phase === "silence" ? "fallenstar_gone" : "fallenstar"], at, 10, 0, null);
  ObjectManager.replaceInPlace(old, next); there = next;
}
function register(api) {
  Tour.onEnd((player, which) => { if (deciding.delete(player)) finish(player, which); }); Star.onChange(seen); Star.setGentle((player) => Story.of(player).last === "keep");
  api.onObjectInteraction("The Star", { "Listen-to": listen }); api.onObjectInteraction("Empty cradle", { "Listen-to": listen }); api.onNpcInteraction("The Star", { "Talk-to": calm });
}
module.exports = { REWARD, finish, decide, choose, listen, register };

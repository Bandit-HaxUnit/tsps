"use strict";

/**
 * What becomes of the peace. EXPOSE: the great bell is rung, everybody sees, the taken come home and the peace cracks. KEEP: there is
 * a new Hierarch in the morning, and somebody else who knows. SEAT: the player rules; the knights kneel, there is a tithe once a day,
 * and now and then somebody they know isn't there any more. Odile, in the gallery, tells it again from the beginning.
 */
const S = require("./Shared.Sanctevere");
const First = require("./First.Sanctevere");
const Services = require("./Services.Sanctevere");
const Story = require("./Story.Sanctevere");
const Suspicion = require("./Suspicion.Sanctevere");
const Tour = require("./Tour.Sanctevere");
const { NPC } = S;

const COINS = 995, TITHE = 15000, DAY = 86400000, TAKEN = ["hob", "tobias", "bettany", "fennick"], NAMES = { hob: "Hob the ringer", tobias: "Tobias the candlemaker", bettany: "Sister Bettany", fennick: "Old Fennick" };
const REWARD = {
  expose: { item: 50746, at: [96, 90], said: "Tobias presses something into your hand. It is a candle with a great many names scratched into it, and one of them is his. He has crossed that one out. 'It doesn't go down,' he says. 'I've tried.'" },
  keep: { item: 50747, at: [96, 90], said: "There is a parcel on your bed at the inn. In it is a grey cloak, very soft and very warm. When you put it on people stop talking, and don't know why. There is no note. There is a small gold ring sewn into the collar." },
  seat: { item: 50748, at: [96, 126], said: "The robe has been let down for somebody, and taken up again for you. It fits. There is a groove worn in the arm of the chair, on the right, and your hand goes into it very nearly." },
};
function give(player, id, amount) {
  const { Item } = S.core(), item = new Item(id, amount), bag = player.getInventory();
  if (bag.canHold?.(item) ?? bag.getFreeSlots() > 0) { bag.add(item); return true; }
  player.getBank?.(0)?.add?.(item); player.sendMessage("Your hands are full. It has been put in your bank."); return false;
}
function finish(player, which) {
  const reward = REWARD[which], story = Story.of(player), first = !story.ends[which];
  Story.change(player, { first: false, last: which, gone: which === "keep" ? ["tobias", "hob"] : [], taken: [], tithe: story.tithe, ends: { ...story.ends, [which]: story.ends[which] + 1 } }); Suspicion.set(player, 0);
  if (first || !(player.getInventory().contains?.(reward.item) || Suspicion.worn(player, reward.item))) give(player, reward.item, 1); give(player, COINS, first ? 75000 : 18000);
  player.moveTo(S.at(...reward.at)); Story.tell(player, reward.said); const left = Story.ENDS.filter((end) => !Story.of(player).ends[end]).length;
  if (first) player.sendMessage(left ? "It could have ended in some other way. Keeper Odile, in the gallery of portraits, will tell it to you again from the beginning whenever you like." : "You have seen all three ends of it. Odile says that she likes the second one least, and that it's the one which people choose.");
}
const deciding = new WeakSet();
function decide(player, which) {
  Services.close(player); if (!Story.of(player).first || deciding.has(player)) return;
  deciding.add(player); Tour.endings[which].start({ player, parts: [] }); if (!Tour.endings[which].isTouring(player)) { deciding.delete(player); finish(player, which); }      // the scene couldn't be shown; the choice still counts
}
const sure = (player, which, ask, yes) => S.say(player, [["box", ask]], () => S.choose(player, [yes, () => decide(player, which)], ["Let me think.", () => choose(player)]));
const EXPOSE = (player) => sure(player, "expose", "Everybody will know, and everybody will have their people back. And there will be no more peace in Sanctevere than there is anywhere else.", "Ring the great bell.");
function choose(player) {
  S.choose(player, ["Everybody is going to know.", () => EXPOSE(player)],
    ["Get up. Nobody has seen this.", () => sure(player, "keep", "It will go on just as it was: no war, no hunger, and a list every month. You'll know. You will go on knowing.", "Keep the secret.")],
    ["Get out of that chair. It's mine now.", () => sure(player, "seat", "They will kneel to you. You will do it better. You'll be kinder. You are nearly sure that every one of them said that.", "Take the seat.")], ["Not yet.", () => Services.close(player)]);
}
let asked = new WeakSet();
function beaten({ player, npcId, npc }) {
  if ((npcId ?? npc?.getId()) !== NPC.sv_azrekhan_free) return false; const them = { id: NPC.sv_azrekhan_free, name: "Azrekhan" };
  if (!Story.of(player).first) { S.say(player, [[them, "You have had your answer from me already."]]); return true; } if (asked.has(player)) { choose(player); return true; } asked.add(player);
  S.say(player, [[them, "Sit down. You look dreadful. ...No? As you like."], [them, "I came here with an army at my heels, once. It was a village, with a well. They gave me soup. I have often thought about that soup."], [them, "My kind die, you know, without a great deal of help. Every five hundred years or so there is an unpleasantness round a stone. I thought: there must be a kinder way. A few at a time. The tired ones. Asleep."],
    ["player", "Thousands of people."], [them, "Forty-one thousand, two hundred and six. I wrote all of them down. And two million lived who wouldn't have, and died old, in bed, with their shoes off. Name me one king who can show you his book."], [them, "I am not sorry. I've looked for it. I did put a question mark, once."],
    [them, "So. You may ring that bell, and by spring they will be burning each other's barns. You may help me up, and tomorrow there's soup. Or you may sit down there yourself, and find out how long you can go without needing a list."], [them, "Do be quick. The stone's cold."]], () => choose(player)); return true;
}
/** The rope that nobody pulls: for whoever has beaten the First and climbed up here instead of answering. */
function great(player) {
  const s = Story.of(player); if (s.first) { EXPOSE(player); return true; } if (s.last === "expose") { Services.toll(player); player.sendMessage("You pull the other rope. Everybody comes out to look. They look at each other, mostly."); return true; } return false;
}
/** Once a day, for whoever sits in the seat, when they are in the city; and one time in three somebody they know is gone in the morning. */
function tithe(player, today = Math.floor(Date.now() / DAY), chance = Math.random()) {
  const s = Story.of(player); if (s.last !== "seat" || s.tithe >= today) return false; const first = !s.tithe; Story.change(player, { tithe: today }); give(player, COINS, TITHE);
  Story.tell(player, `A Keeper bows, and puts a white purse into your hands: the day's tithe. (${TITHE} coins)`); const left = TAKEN.filter((who) => !s.taken.includes(who));
  if (!first && left.length && chance < 1 / 3) { const who = left[Math.floor(chance * 3 * left.length)]; Story.change(player, { taken: [...s.taken, who] }); Story.tell(player, `This month's list is under the purse, folded small. You weren't going to read it. ${NAMES[who]} isn't there this morning, and nobody mentions it to you.`); } return true;
}
let clock = 0;
function tick() { if (++clock % 10 === 0) for (const p of S.outdoors()) if (!S.watching(p)) tithe(p); }
function register(api) { Tour.onEnd((player, which) => { if (deciding.delete(player)) finish(player, which); }); Services.setGreat(great); api.onNpcInteraction("Azrekhan", { "Talk-to": beaten }); }
module.exports = { REWARD, TITHE, TAKEN, finish, decide, choose, beaten, great, tithe, tick, register };

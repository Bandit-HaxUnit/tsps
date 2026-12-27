"use strict";

/** The Lamplighter: what they say about the island, and about every gate on it. */
const S = require("./Shared.Lampholm");
const Talk = require("./Talk.Lampholm");

const NAME = "The Lamplighter", HOME = [29, 28], ABOUT = {
  harrowfield: ["Harrowfield", ["That one's a harvest village. Good bread. Everybody waves. I like the lamp there: it smells of apples.", "They thank somebody, every autumn, for the wheat. Ask them who. Watch their faces."]],
  saltmourn: ["Saltmourn", ["A harbour. It goes out twice a day, that lamp, when the tide comes up the street. I just wait, and light it again.", "There's a bell under the water. If you count the rings, don't do it out loud."]],
  yulemourne: ["Yulemourne", ["Christmas Eve. Every night. You'd think that would be nice, wouldn't you?", "Be indoors when the bell goes. And if somebody very large asks whether you've been good, think before you answer."]],
  mascarelle: ["Mascarelle", ["Canals, and candles, and dancing. They're sick, there. They dance because of what happens when they stop.", "They'll give you a mask at the gate. Wear it. It's for your sake, not for theirs."]],
  asterfell: ["Asterfell", ["A star fell on it. I was rather hurt: I thought, that's one of mine.", "It isn't dead, that star. The people there have decided to look after it. Whether they should is a question for you, not for me."]],
  sanctevere: ["Sanctevere", ["Oh, they were very polite about the lamp. They blessed it. Then they asked me who else I'd been talking to.", "A beautiful city. Everybody in it is looked after. Go carefully, and don't ask your questions in the square."]],
  faelwyn: ["Faelwyn", ["Two trees, one lamp. They each asked me to hang it on their side.", "They've been at war for a thousand years. They'll stop and carry you home if you fall, though. Work that one out, and you'll have done better than I have."]],
  sundered: ["the dark one", ["Ah. That isn't a world. That's what's left of somebody who used to make them.", "I light its lamp as well. It seemed rude not to. Take a friend, if you've got one, and take a great deal of food."]],
  gildedclaw: ["the Gilded Claw", ["That's the new one! I heard them hammering for weeks. I thought somebody was building a lighthouse. It turned out to be a casino.", "Forty bulbs on it. Forty! He asked whether I'd like to work for him, and be paid in chips. I said I've already got a light on. There's somebody in the noodle shop who could use a friend, though."]],
};
const them = () => ({ id: S.NPC.lh_lamplighter, name: NAME }), speak = (...lines) => lines.map((line) => [them(), line]);
const MET = "lampholm.met", GREET = ["Back again. Good. Your light's still on.", "Mind the edge. ...I say it to everybody. It's only that, one day, somebody will need it.", "Hello, you. I've trimmed the wicks. Go anywhere you like."];
const FIRST = ["There you are. I saw you coming from a long way off. Don't worry, everybody arrives like that.", "I'm the Lamplighter. I keep a lamp for every world that's still there. You see the gates? Each of them goes to its own. Walk up to one, and step through."];
const TOPICS = [
  ["What is this place?", ["Lampholm. It's in between. There's a great deal of dark, and there are worlds in it, a long way from each other, and somebody has to leave a light on.", "So there's one lamp for every world that's still there. If you're lost, or you've died, or you just want to go home: look for the light. You'll end up here."]],
  ["I've come with nothing.", ["Most people do! There's a chest behind you, by the path. People leave things here when they go home. Take whatever fits.", "Or don't. Some like to begin with nothing at all, and I've always thought there was something in that."]],
];
const GATES = "Tell me about the gates.", OTHERS = "What about the others?", THANKS = "That's all, thank you.", AGAIN = "Show me the worlds again.", BYE = "Goodbye.";
const asking = (key) => `Tell me about ${ABOUT[key][0]}.`;
/** Every word of a conversation here, for whoever records it. */
const LINES = { keeper: [...FIRST, ...GREET, ...TOPICS.flatMap(([, lines]) => lines), ...Object.values(ABOUT).flatMap(([, lines]) => lines)], player: [...TOPICS.map(([label]) => label), ...Object.keys(ABOUT).map(asking), GATES, OTHERS, THANKS, AGAIN, BYE] };
let film = () => {};
const PER = 3;
/** An answer that is spoken as it is picked. */
const answer = (player, label, then) => [label, () => { Talk.pick(player, label); then(); }];
const topic = (player, label, lines, then) => [label, () => Talk.say(player, [["player", label], ...speak(...lines)], then)];
function gates(player, from = 0) {
  const keys = Object.keys(ABOUT), next = from + PER < keys.length ? from + PER : 0;
  S.choose(player, "Which gate?", ...keys.slice(from, from + PER).map((key) => topic(player, asking(key), ABOUT[key][1], () => gates(player, from))), answer(player, OTHERS, () => gates(player, next)), answer(player, THANKS, () => S.close(player)));
}
function ask(player) {
  S.choose(player, "Select an option", answer(player, GATES, () => gates(player)), ...TOPICS.map(([label, lines]) => topic(player, label, lines, () => ask(player))),
    answer(player, AGAIN, () => { S.close(player); film(player); }), answer(player, BYE, () => S.close(player)));
}
function talk({ player, npcId, npc }) {
  if ((npcId ?? npc?.getId()) !== S.NPC.lh_lamplighter) return false; const met = player.getAttribute(MET) === true; player.setAttribute(MET, true);
  Talk.say(player, speak(...(met ? [GREET[Math.floor(Math.random() * GREET.length)]] : FIRST)), () => ask(player)); return true;
}
const HUM = ["Seven, eight... and one to go.", "There. That's better.", "Hm-hm, hm, hm-hm...", "Who's been at this wick?", "Mind the edge."];
let npc = null, clock = 0;
function spawn() { npc = S.api().spawnNpc({ id: S.NPC.lh_lamplighter, ...S.world(...HOME), wanderRadius: 2 }); }
function tick() { if (++clock % 60 === 0 && npc && S.present(S.isHere).length) npc.forceChat(HUM[Math.floor(Math.random() * HUM.length)]); }
module.exports = { ABOUT, LINES, HOME, talk, gates, ask, spawn, tick, setFilm: (play) => { film = play; }, register(api) { api.persistAttribute(MET, false); api.onNpcInteraction(NAME, { "Talk-to": talk }); } };

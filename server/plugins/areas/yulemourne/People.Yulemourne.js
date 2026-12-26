"use strict";

/**
 * The people of Yulemourne: where they stand, and what they say. Everybody starts with how lovely it is. A topic with `needs`
 * only comes up with somebody who has read enough (Truth.Yulemourne), and `gives` is what the answer tells them. At midnight
 * they show their real faces and say one true thing; on Christmas morning they are only people.
 */
const S = require("./Shared.Yulemourne");
const Services = require("./Services.Yulemourne");
const Midnight = require("./Midnight.Yulemourne");
const Truth = require("./Truth.Yulemourne");
const { NPC } = S;

const ME = "player";
/** key: [name, wander, ...tiles]. The names are the ones their rows carry. */
const FOLK = {
  mayor: ["Mayor Barnabas Holle", 2, [87, 93]], toymaker: ["Tobias Wick", 2, [110, 107]], baker: ["Gerta Crumb", 2, [84, 70]], innkeeper: ["Ilse Kettle", 2, [111, 88]], priest: ["Father Anselm", 2, [60, 105]],
  stablehand: ["Wren Hobb", 2, [48, 82]], widow: ["Edda Linde", 2, [70, 73]], child: ["Pip", 5, [96, 82]],
  watch_old: ["Watchman Harl", 6, [94, 46]], watch_young: ["Watchwoman Senna", 7, [104, 78]],
};
const CAROLLERS = { carol_lamp: [90, 79], carol_book: [92, 79], carol_bell: [94, 79] };
const SONG = ["~ Come in, come in, the night is cold ~", "~ and leave your shoes beside the door ~", "~ Marta, Jonas, Little Bell ~", "~ and who will be the one, the one ~", "~ Oskar, Oskar, fare you well ~", "~ the snow has swept the floor ~"];
const DEER = [[44, 87], [50, 86], [54, 88]];
const shop = (key) => (player) => Services.open(player, key);

/** key: { greets, topics: [label, lines, { needs, gives, after }], midnight, morning } */
const TALK = {
  mayor: {
    greets: (p) => Truth.knows(p, "yule") ? ["You again. I keep putting my hand in my pocket for the paper, and there's no paper."] : ["A merry Christmas Eve to you! Isn't it lovely? It's always lovely."],
    topics: [
      ["What is this place?", ["Yulemourne! Lights in every window, a full table in every house. Nobody has gone hungry here in forty years.", "Stay as long as you like. Keep your light lit, sing if you're asked to, and be indoors when the bell goes."]],
      ["What happens when the bell goes?", ["Oh, he comes by. The Giver. He brings what we need, and he takes... he goes home again.", "It's a tradition. Have you tried the gingerbread?"]],
      ["Who writes the list?", ["HE does! Naughty and nice, you know how it goes. A list from the mountain. Nothing to do with us.", "I only nail it up."], { needs: "board" }],
      ["I found your bottom drawer.", ["...I see.", "I was twenty-two. I walked up there because nobody else could still walk. He asked what we wanted and I said, food. He asked what I'd give, and I said, anything. He said: then give me the ones you can spare.",
        "I came home with bread. And everybody ate, and THEN I told them. So we wrote a name each and folded it. It was fair. It was the fairest thing I could think of.", "You'd be amazed who people can spare."], { needs: "desk" }],
      ["Whose name is on it tonight?", ["That's the trouble. The box was empty. For the first time. Forty years, and tonight not one house put a paper in.", "I was almost proud of us. And then I thought: what does he do when there's nobody on it?", "...And then I looked again, and there was one."], { needs: ["desk", "bed"] }],
    ],
    midnight: ["I carried the bread home. I was so proud. I ran."], morning: ["It's warm. I'd forgotten that it does that by itself.", "There's no bread this morning, did you notice? Nobody has complained. Gerta says she has flour for a week. We'll have to learn how weeks work."],
  },
  toymaker: {
    greets: () => ["Mind the shelves. They don't like... they fall over easily."],
    topics: [
      ["Show me your toys.", [], { after: shop("toys") }],
      ["You must love your work.", ["I mend. I don't make. They arrive in the morning under the tree, in boxes, quite finished. I only see to the seams."]],
      ["Do the toys ever move?", ["No.", "Don't stand too close to the heaps. If you do, and one gets up, don't be frightened, and don't hit it hard. It only wants to be picked up. They're not good at asking."]],
      ["There are names sewn into them.", ["I sew them. He doesn't give them back with names on. Somebody has to know who they are.", "The bear is Jonas. He was my apprentice; he was slow with money and people minded. The soldier's Karl. That one...", "That one is Marta. She was my wife. I say good night to her. I wrote somebody else that year, I swear to you. I was only outvoted."], { needs: "toys" }],
      ["Can they be brought back?", ["I've had forty years at it. I can make them so they aren't cold.", "If HE was gone... I don't know. Perhaps they'd get to be toys. Only toys. That would be something. You don't know how loud it is in here at night."], { needs: ["toys", "letter"] }],
    ],
    midnight: ["Shh. They're all awake. They want to know who's coming next. They always want to know that."], morning: ["Listen. You hear that? No, that's it. That's it exactly. They're quiet.", "I picked Marta up this morning, and she was a doll."],
  },
  baker: {
    greets: () => ["Come in, come in, wipe your feet! You're thin. Everybody who comes from outside is thin."],
    topics: [
      ["What do you have?", [], { after: shop("bakery") }],
      ["Where does the flour come from?", ["It's on the step. After the bell. Flour, and butter, and once a whole orange.", "You don't look at it too long. You say thank you and you carry it in."]],
      ["Crumb and Daughter?", ["Lotte's away for Christmas."]],
      ["You bake them with faces.", ["Well, somebody should remember what they looked like. I do them all. I'm good at noses.", "I did Lotte very big. I couldn't stop. I left her in too long because I was... I had something in my eye. In the morning the oven door was open and there were footprints going out to the woods.", "If you meet her, she's frightened, that's all. She's very strong and she's frightened."], { needs: "graves" }],
      ["Did you ever write a name?", ["*wipes a clean table* Everybody's got to eat.", "I wrote Tobias's boy. The slow one. Next night somebody wrote mine. That's how it goes round, you see. Like a cake."], { needs: "desk" }],
    ],
    midnight: ["I can smell burning. I can always smell it. It's never the bread."], morning: ["I made ONE loaf. From flour that was in my own cupboard. It's not even good.", "Would you like some? Please have some."],
  },
  innkeeper: {
    greets: () => ["Sit down, love, you're letting the cold in. What'll it be? And what's your name? Only for the book."],
    topics: [
      ["What do you serve?", [], { after: shop("inn") }],
      ["Why do you want my name?", ["Everybody signs the guest book. How do you spell it?", "...No? Suit yourself. Careful people live longest. Ask anybody. Well. You can't."]],
      ["Do you get many travellers?", ["They come over the pass, they see the lights. I give them the good room. It's such a nice room. Nobody has ever stayed two nights."]],
      ["What happened to your guests?", ["You've been at Barnabas's desk.", "Listen. One name, every night, off every house. You write a neighbour, you have to look at the neighbour's mother across the bar. You write a stranger, and nobody cries.", "I saved half this village. Eleven years running it was only strangers. They ought to put ME in the square."], { needs: "desk" }],
      ["Somebody is on the mountain with a letter.", ["Which one? There's three at least. I packed their sandwiches.", "I told them he doesn't change his mind. It isn't his mind, is it? It's ours."], { needs: "letter" }],
    ],
    midnight: ["I've still got their hats. All of them. On the pegs, in the back."], morning: ["The good room's free. I mean it, free. Stay two nights. Stay THREE.", "I burnt the guest book. It took ages. It was so thick."],
  },
  priest: {
    greets: () => ["Peace on you. Would you hold this candle? Thank you. It must not go out. No, I'd rather you didn't ask."],
    topics: [
      ["Why must it not go out?", ["He dislikes the dark places we leave. I dislike them too. Every light in this village was lit by somebody with something to hide."]],
      ["Why do you ring the bell?", ["It's midnight. One rings the bell at midnight.", "...It is a loud bell. I ring it for as long as he is here. That way, whoever it is, the others don't hear it. It is the only kindness I've been able to think of."]],
      ["Can he be fought?", ["He was here before the chapel, before the pines. He is hunger, in winter, with a coat on. But he sits in a hall with a door, and what has a door can be visited.", "He reads names. If he reads yours, don't be where you were. What he gives with a gold ribbon is a gift; what he gives with a black one bites.",
        "He'll put you in the sack, if he can. There's a seam. Find it. And at the end he puts out the fires. LIGHT THEM AGAIN. Whatever else you do. Stay by a flame."], { needs: 3 }],
      ["You've written a name too.", ["My sexton's. He had begun to ask why there were no more funerals.", "I dug him a grave all the same. It is still open. I go and look at it. I think it is for me."], { needs: ["graves", "desk"] }],
    ],
    midnight: ["Don't listen. Listen to the bell. Only listen to the bell."], morning: ["I overslept. I have not overslept since I was a boy.", "I'm going to fill in that grave, and then I'm going to dig one. A proper one, for all of them, with the names."],
  },
  stablehand: {
    greets: () => ["Mind the left one, she kicks. You here about the noise?"],
    topics: [
      ["What noise?", ["Under the hay. Nights. It's only mice.", "Big ones."]],
      ["Are these HIS reindeer?", ["These? No, love. These are ours. Look at them. Fat as butter.", "He had eight. We kept them for him, down here. That was part of it."]],
      ["What happened to the eight?", ["I thought I was clever. If he had no deer, he couldn't come. So I stopped feeding them. It took weeks. They used to put their noses in my pocket.", "And the night after the last one died he walked down. On foot. He looked in at the door here and he didn't say anything at all.", "They come home at midnight. They stand at the trough. I put hay out, now. They can't eat it any more."], { needs: 2 }],
      ["Somebody else hunts in the woods.", ["The Hunter. That's what fetches the ones who run. South-west, past the traps, there's a place it takes them.", "Horns, chains, a basket on its back. When it lifts the spear over its head, get off the line it's looking down. When it whistles, it's coming to you, wherever you are, and it lands hard. So don't be there."]],
    ],
    midnight: ["Good girl. Good girl. I'm sorry. I've got nothing. I've got nothing for you."], morning: ["All the stalls are empty but these three. No noise. I checked under the hay and it was only hay.", "I left the big door open, in case. They might want to come home and not be hungry."],
  },
  widow: {
    greets: () => ["Oh. I thought... No. Come in. Sit there, not there. That's Oskar's."],
    topics: [
      ["Is Oskar your husband?", ["He's away for Christmas. He'll be hungry when he comes back. I keep it warm.", "It's his favourite. I've made it every night. I don't care for it myself."]],
      ["What was he like?", ["Loud. He laughed with his mouth full. He never once shut a door."]],
      ["His name is on the board.", ["Yes. It was a landslide. Everybody thought he was a bit much."], { needs: "board" }],
      ["Who wrote it?", ["Oh, everybody.", "...I did. I was tired. We'd had words about the DOOR. You think, it's only one paper, it won't be the one. Everybody writes somebody. I wrote my own husband, because he let the cold in.",
        "And that night it came up nineteen times. Nineteen houses. So I sit here and I think: which eighteen? That's what we do, all day, in our lovely lights. We look at each other, and we think, was it you.", "Leave the door open when you go. I like it open."], { needs: ["board", "toys"], gives: "edda" }],
      ["He's in the workshop. On the bench.", ["I know, dear. I sewed him a new coat."], { needs: "edda" }],
    ],
    midnight: ["There's somebody in his chair. Don't tell me who it is. I like not knowing."], morning: ["I ate it myself. It was awful. I laughed so much I had to sit down.", "In his chair."],
  },
  child: {
    greets: (p) => Truth.knows(p, "yule") ? ["Nobody came! I waited up and everything. I fell asleep. I didn't dream."] : ["Do you want to hear a secret? I'm not allowed to tell you. Do you want to guess?"],
    topics: [
      ["Are you playing out here by yourself?", ["Everybody's away for Christmas. Lotte, and Jonas, and Little Bell. It's just me now. I'm eight."]],
      ["What's the secret?", ["If you guess it doesn't count. It's about writing. I'm really good at it now."]],
      ["Do you like Christmas?", ["It's always Christmas. What do other people do?"]],
      ["You wrote your own name.", ["You LOOKED.", "Nobody put one in the box. I heard the mayor say it. He was crying. And if there's no name then there's no bread, and everybody dies like in the olden days. So somebody had to.", "And I thought, who would nobody miss? And everybody I thought of, somebody would. So.", "It's all right. I'm going to be a horse. I'm going to ask for that."], { needs: ["bed", "desk"], gives: "pip" }],
      ["I won't let him take you.", ["You have to be REALLY good at fighting, then. He's as big as a house.", "If you go up, you have to run from fire to fire or your fingers fall off. And he reads the names off a big stand. I think if there wasn't a list he wouldn't know what to do."], { needs: "pip" }],
    ],
    midnight: ["Is it now? I've got my good shoes on."], morning: ["What's that? That. The yellow. It's on EVERYTHING.", "Is it always this long, the day? What do we do with it?"],
  },
  watch_old: {
    greets: () => ["Midnight's not yet, and all is... it's all."],
    topics: [
      ["What do you watch for?", ["Folk going out. Not folk coming in."]],
      ["What's out in the woods?", ["Snowmen. Nobody builds them. Look at one, and it's a snowman. Look away, and it's a closer snowman.", "Then there's the wooden soldiers, round the gingerbread house, and the big sad thing they march about after."]],
      ["Is the ice safe?", ["Ha. It holds. It holds if you keep moving. It's slippery, you go where you're going until something stops you. When it groans, don't stand there.", "And if the ice under you goes dark, and you haven't got a shadow: that isn't yours."]],
      ["How long is it until midnight?", [], { after: (p) => { const s = Math.round(Midnight.wait() * 0.6); answer(p, "watch_old", [s >= 90 ? `About ${Math.round(s / 60)} minutes. I'd be inside. I won't be. But I'd be.` : `${Math.max(1, s)} seconds. Hold on to something.`]); } }],
    ],
    midnight: ["And all's well. And all's well. And all's well. And all's well."], morning: ["Six o'clock and all's well.", "I've never said that one before. Six o'clock!"],
  },
  watch_young: {
    greets: () => ["Forty-one doors. I check them all. Thirty-nine. Thirty-eight, now."],
    topics: [
      ["How do I get up the mountain?", ["Path starts behind the square, north. Seven fires on the way. It isn't the climb, it's the wind: get to the next fire before you stop feeling your hands.", "If one's out, light it. Sit by it till you're warm. Nobody's ever been stupid enough to do it in one go. Well. Nobody who told me."]],
      ["Why do you lock the doors?", ["From the outside. So nobody runs into the street, when it comes.", "It's for their own good. I say that at every door. I've said it so often it sounds like a carol."]],
      ["Have you ever let somebody go?", ["Once. I left the gate open and I looked at the sky. He got as far as the trees.", "The Hunter brought back his boots. On my step. Polished."], { needs: 3 }],
      ["Pip wrote their own name.", ["...What?", "I check that door last. Every night. I leave them the lamp.", "The hall door isn't locked. It never was. If you're going up there, go before the bell. And don't be polite."], { needs: "pip" }],
    ],
    midnight: ["Forty doors, forty doors. One of them's open. ONE OF THEM'S OPEN."], morning: ["I've thrown the keys down the well. It took three goes, it's frozen over. I had to use the halberd."],
  },
};

/** Opening a shop or moving somebody waits a tick, until the last dialogue page has gone. */
function soon(player, action) {
  const { Task, TaskManager } = S.core();
  TaskManager.submit(new (class extends Task { constructor() { super(1, null, false); } execute() { this.stop(); if (player.isRegistered?.()) action(player); } })());
}
const faceOf = (key) => NPC[`yf_${key}${Midnight.isNight() ? "_hollow" : ""}`];
const who = (key) => ({ id: faceOf(key), name: FOLK[key][0] });
const answer = (player, key, lines) => S.say(player, lines.map((text) => [who(key), text]));
const keyOf = (npcId) => Object.keys(FOLK).find((key) => NPC[`yf_${key}`] === npcId || NPC[`yf_${key}_hollow`] === npcId);
const topicsFor = (player, key) => TALK[key].topics.filter(([, , extra]) => Truth.meets(player, extra?.needs));
/** The chatbox has room for five lines: with more to ask than that, the rest is behind "Something else.". What they have only just learned to ask comes first. */
function talk({ player, npcId, npc }) {
  const key = keyOf(npcId ?? npc?.getId()) ?? keyOf(npc?.getId()); if (!TALK[key]) return false;
  const person = TALK[key];
  if (Midnight.isNight()) { answer(player, key, person.midnight); return true; }
  if (Midnight.isMorning()) { answer(player, key, person.morning); return true; }
  const bye = ["Goodbye.", () => player.getPacketSender().sendInterfaceRemoval()];
  const option = ([label, lines, { after, gives } = {}]) => [label, () => {
    if (!lines.length) { soon(player, after); return; }
    S.say(player, [[ME, label], ...lines.map((text) => [who(key), text])], () => { if (gives) Truth.learn(player, gives); if (after) soon(player, after); else ask(); });
  }];
  const ask = (from = 0) => {
    const all = topicsFor(player, key).sort((a, b) => Boolean(b[2]?.needs) - Boolean(a[2]?.needs));
    if (all.length <= 4) { S.choose(player, ...all.map(option), bye); return; }
    S.choose(player, ...all.slice(from, from + 3).map(option), ["Something else.", () => ask(from + 3 < all.length ? from + 3 : 0)], bye);
  };
  S.say(player, person.greets(player).map((text) => [who(key), text]), () => ask());
  return true;
}
/** The carollers never stop for long enough to be asked anything. */
function carol({ player, npcId }) { S.say(player, [[{ id: npcId, name: "Caroller" }, Midnight.isMorning() ? "I don't know another song. Isn't that funny? I don't know a single other song." : S.pick(["*smiles, breathes in, and sings straight at you*", "*without stopping, very quietly* ...is your name in it? Ours are. Further on.", "*holds out the book. There is an empty line at the bottom.*"])]]); return true; }

const standing = new Map(), singers = [];
let verse = 0, clock = 0;
function onHour(hour) {
  const night = hour === "night";
  for (const [key, npc] of standing) { npc.setNpcTransformationId(night ? NPC[`yf_${key}_hollow`] : -1); if (night && Math.random() < .5) npc.forceChat(TALK[key].midnight[0].split(/(?<=[.!?])\s/)[0]); }
  for (const singer of singers) {                               // at midnight what sings there has no face
    if (night && singer.npc) { S.api().removeNpc(singer.npc); singer.npc = null; }
    else if (!night && !singer.npc) singer.npc = sing(singer);
  }
}
const sing = ({ key, tile }) => S.api().spawnNpc({ id: NPC[`yf_${key}`], ...S.world(...tile), wanderRadius: 0 });
function spawn() {
  for (const [key, [, wanderRadius, tile]] of Object.entries(FOLK)) standing.set(key, S.api().spawnNpc({ id: NPC[`yf_${key}`], ...S.world(...tile), wanderRadius }));
  for (const [key, tile] of Object.entries(CAROLLERS)) singers.push({ key, tile, npc: sing({ key, tile }) });
  for (const [x, y] of DEER) S.api().spawnNpc({ id: NPC.yf_reindeer, ...S.world(x, y), wanderRadius: 4 });
  Midnight.onChange(onHour);
}
function tick() { if (++clock % 12 === 0 && !Midnight.isNight() && !Midnight.isMorning()) singers[verse % singers.length]?.npc?.forceChat(SONG[verse++ % SONG.length]); }
function register(api) {
  const opens = (key) => ({ Trade: ({ player }) => { if (Midnight.isNight()) player.sendMessage("They look at you as if you had asked for something in another language."); else Services.open(player, key); return true; } });
  const extra = { toymaker: opens("toys"), baker: opens("bakery"), innkeeper: opens("inn") };
  for (const [key, [name]] of Object.entries(FOLK)) api.onNpcInteraction(name, { "Talk-to": talk, ...(extra[key] ?? {}) });
  api.onNpcInteraction("Caroller", { "Talk-to": carol });
  api.onNpcInteraction("Reindeer", { Pet: ({ player, npc }) => { if (npc?.getId() !== NPC.yf_reindeer) return false; npc.forceChat("*snuffles*"); player.sendMessage("It puts its nose in your pocket, finds nothing, and forgives you."); return true; } });
}
module.exports = { FOLK, CAROLLERS, TALK, SONG, talk, topicsFor, standing, spawn, tick, register };

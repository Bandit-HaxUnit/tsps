"use strict";

/**
 * The people of Mascarelle: where they stand and what they say. Everybody begins with how lovely the evening is; a topic with
 * `needs` only comes up with somebody who has found something out (Story.Mascarelle), and `gives` is what the answer tells them.
 * Four of them could be Death. What each says about how they came is always true, and the papers say how Death came.
 */
const S = require("./Shared.Mascarelle");
const E = require("./Effects.Mascarelle");
const Creatures = require("./Creatures.Mascarelle");
const Freeze = require("./Freeze.Mascarelle");
const Guests = require("./Guests.Mascarelle");
const Services = require("./Services.Mascarelle");
const Story = require("./Story.Mascarelle");
const { NPC } = S;

const ME = "player", LANDING = [96, 48], AGAIN = 100;           // ticks before somebody may be asked again after a wrong guess
/** key: [name, wander, tile] */
const FOLK = {
  perla: ["Nonna Perla", 2, [96, 47]], ottone: ["Maestro Ottone", 0, [85, 107]], ginevra: ["Ginevra Morosin", 2, [47, 96]], agnese: ["Sister Agnese", 2, [148, 86]],
  isaura: ["Contessa Isaura", 2, [106, 60]], bellino: ["Bellino", 3, [53, 91]], orsello: ["Cardinal Orsello", 2, [139, 85]], falena: ["Madame Falena", 2, [52, 114]],
};
const BOATMEN = [[98, 41], [90, 84], [59, 97], [61, 57], [136, 60], [142, 92], [99, 136], [50, 104]];
const dances = (s) => s.corvane && !s.accused;

/** key: { greets, topics: [label, lines, { needs, gives, after }], still } */
const TALK = {
  perla: {
    greets: (p) => (Story.ended(Story.of(p)) ? ["Back again. I kept your place in the boat. I always do."] : ["Careful on the step, dear. There. Now you're in Mascarelle, and I'm sorry."]),
    topics: [
      ["What is this place?", ["The most beautiful city in the world. Ask anybody. It has been the same evening here for a hundred years. The same ball. The candles don't burn down.", "I bring people over. I've never once taken anybody back."], { gives: "ball" }],
      ["Why don't you wear a mask?", ["I sold mine. It was that or the oars.", "They leave me alone for it. If they can see your face, they think there's nobody there."]],
      ["What should I do here?", ["Dance, dear. That's what it's for.", "...Or go and find Sister Agnese, east, by the chapel. She has a key she isn't supposed to have. There's a doctor, down below, who knows how to stop it. Nobody has gone to ask him. They'd have to look at the gate."], { needs: "ball" }],
      ["Why does the music stop sometimes?", ["Somebody's out of breath.", "It only lasts a minute. They can't move, and they can't look away, and they're all hoping it's you."], { needs: "ball" }],
      ["Doctor Corvane is free of his mask.", ["He pulled my sister through the first winter of it. Then there wasn't a second winter. Only this.", "So it's one of the guests. You'll need papers. Everybody writes things down here, and nobody reads them: the guest book, in the red house west of the... no, east of the landing. The portrait, in the opera. And the doctor's own ledger."], { needs: (s) => s.corvane }],
      ["Could that night have gone another way?", ["You want to do it again? You can. That's the trouble with this place, it's always still tonight.", "Another guest, mind. It's never the same one twice. Go and look at the papers again."], { needs: (s) => Story.ended(s), after: (p) => { Story.again(p); Story.tell(p, "It is the last night of the ball again. One of the guests is Death, and it isn't the one you remember."); } }],
    ],
    still: ["Shh. Don't run. They like it when you run."], silence: ["Listen to that. That's water. I had forgotten it makes a sound.", "They'll start again. Somebody always starts again. But it was nice of you."],
  },
  ottone: {
    greets: () => ["*without stopping* Yes? One, two. Yes? Be quick. Three."],
    topics: [
      ["Can you stop playing?", ["Stop? He told us: until the last guest leaves. The last guest has NOT left. So.", "My hand went through the string some time ago. One doesn't feel it. One, two, three."], { gives: "ball" }],
      ["Who told you to play?", ["The Host. Count Valcorin. He wrote it himself. It hasn't got an ending; I looked. I turned over the page and it said: 'from the beginning'."]],
      ["What happens when you stop?", ["We don't stop. The orchestrion up in the palace misses a turn, and then we all... I can't move my arm. I hear nine hundred people not breathing.", "I think of my daughter. Then it goes on."], { needs: "ball" }],
      ["What plays below the city?", ["You hear it too! Bells. Five of them. Somebody down there is trying to play something with an END to it.", "Listen to the sheet first. Then strike what you heard, in that order, and nothing else."], { needs: "gate" }],
      ["How do I fight a man who dances?", ["You dance! When he counts, there is ONE place on the floor that is right. Be in it on the beat, and then in the next, and the next. Round the room.", "Everything else on that floor will burn you."], { needs: (s) => s.corvane }],
    ],
    still: ["*the bow stands still on the string. A tear runs up his face*"],
  },
  ginevra: {
    greets: () => ["Hold still. Hmm. Oval. You have quite a lot of face, haven't you? We can do something about that."],
    topics: [
      ["What do you sell?", [], { after: (p) => Services.open(p, "masks") }],
      ["Who wears your masks?", ["Everybody. I made nine hundred for one night. I remember every one. Nine hundred masks...", "...and nine hundred and one guests."]],
      ["Can they take them off?", ["Oh, some have tried. The mask is the bit that didn't get old.", "One got off by itself. It's about somewhere, near the gardens. If its mouth opens wide, step back. It doesn't know it hasn't got a stomach."], { needs: "ball" }],
      ["There was one guest too many?", ["No invitation, no mask of mine. I'd have known. They'd brought their own face, and nobody saw that it was one.", "One glove, I remember. Only the one. Which hand... ask the painter. The portrait hangs in the opera house, just north of here."], { needs: (s) => s.corvane }],
      ["Which Valcorin is the real one?", ["I made him six. All the same sun. But I only did the smile on one; I was tired.", "If you ever see more of him than you should, look at the mouths."], { needs: (s) => s.corvane }],
    ],
    still: ["*a tape measure hangs in the air between her hands. It is exactly as wide as your face*"],
  },
  agnese: {
    greets: () => ["If you're ill, there's no bed. If you're well, please hold this."],
    topics: [
      ["Who are these people?", ["They were dying when it stopped. They still are.", "Everybody up there drinks to it. 'Nobody dies in Mascarelle.' I'd like them to come down here for one night, and drink to it here."], { gives: "nobody" }],
      ["What is behind the gate?", ["The Low Quarter. Four thousand people. When the sickness came the Count had it locked, and then he sent out invitations.", "You could hear them knocking. So the orchestra played louder. That's all it ever was, that music. It's so as not to hear."], { gives: "gate" }],
      ["I want to go down there.", ["...Nobody has ever said that. I've had this key under my tongue for a hundred years. Take it.", "Doctor Corvane is at the very end. He locked himself in, door after door, so that nobody would carry it out. He isn't... he has been alone for a long time. Take food. Take something against the smoke, if you find it."], { needs: (s) => s.clues.includes("nobody") && !s.key, after: (p) => { Story.change(p, { key: true }); Story.tell(p, "Sister Agnese has given you the key to the plague gate."); } }],
      ["How do I get past his doors?", ["He leaves the answer by every lock. He couldn't bear it if somebody had to get out and didn't know how.", "Read what's on the wall. Listen before you touch anything. And there's a lift, for... for carrying people. It'll bring you back down to him once you've been through."], { needs: (s) => s.key }],
      ["What if it all ended?", ["Then they would die. All of them, that same minute, I think. Bed 6 asks me for it every morning.", "I don't know what's right. I only know who has to change the sheets."], { needs: (s) => s.corvane }],
    ],
    still: ["*her lips are moving. It is the only thing in the city that does. 'Please,' she is saying. 'Please, please, please.'*"],
  },
  isaura: {
    greets: () => ["You may kiss the hand. The gloved one. Not THAT gloved one, that's new."],
    topics: [
      ["How did you come to the ball?", ["By water, naturally. One doesn't walk to a palace. I was the first. I had to wait in the boat until somebody had arrived to see me arrive."]],
      ["Why only one glove?", ["The left one. The other hand is for the glass. Everybody wore them like that, that night. It was going to be a fashion."]],
      ["Who gave you the lily?", ["I brought it. White, for the dead of the Low Quarter. One must show some feeling. Then one must put it somewhere, and one has nowhere to put it."]],
      ["Aren't you tired?", ["I am on my nine thousandth slice of cake, and I have never once been full. What do you think?"], { needs: "ball" }],
    ],
    still: ["*the painted smile has not changed. Behind it, somebody is screaming with their mouth closed*"],
  },
  bellino: {
    greets: () => ["Knock knock! ...You're supposed to say 'who's there'. Nobody ever says it. They're afraid that it's a real question."],
    topics: [
      ["How did you come to the ball?", ["On my hands! Over the causeway, bells on, all the way from the mainland. Not one coin. It's a hard road on the palms."]],
      ["Why only one glove?", ["The left. I juggle with the right. You can't catch a knife in a glove. You can't catch it without one either, I find, but it's funnier."]],
      ["Why a black rose?", ["It was red when I picked it. Everybody was wearing white, for grief. I thought: somebody should bring something that's actually sad."]],
      ["Tell me a joke.", ["A man goes to a doctor. 'Doctor, everybody I know has stopped dying.' 'That's wonderful,' says the doctor. 'Yes,' says the man, 'but my mother's in the middle of it.'"], { needs: "nobody" }],
    ],
    still: ["*he is standing on one leg. The bells on his hat are ringing, very softly, all by themselves*"],
  },
  orsello: {
    greets: () => ["Bless you, bless you. Have I blessed you? I lose count. Bless you."],
    topics: [
      ["How did you come to the ball?", ["Humbly. On foot, over the causeway, so that the people could see it. There were rather fewer people out than I'd hoped."]],
      ["Why only one glove?", ["On the right hand, my child. It is the hand one blesses with. I would not wish to touch anything with it. There was a sickness."]],
      ["Who is the lily for?", ["For the funeral. I had a funeral at noon. Four hundred, in one go. And then it was evening, and there was cake, and I thought: I shall finish it tomorrow."]],
      ["Did you sign the order for the gate?", ["I BLESSED the order. The Count signed it. There is a difference.", "I have had a hundred years to find out what it is."], { needs: "gate" }],
    ],
    still: ["*two fingers raised. Close up you can see that the hand is shaking. It is trying to come down*"],
  },
  falena: {
    greets: () => ["Oh, stand there. Just there. You're keeping the light off me. I shouldn't, you know. It isn't good for us."],
    topics: [
      ["How did you come to the ball?", ["Over the water. I saw it from very far out. All those windows. I couldn't have gone anywhere else if I had tried."]],
      ["Why only one glove?", ["The right. I burnt it on a candle. Then I burnt it on another candle."]],
      ["Why a black rose?", ["It opens at night. You may think it's dead. People do."]],
      ["What do you see in the candles?", ["That they're going to go out. That's what's lovely about them. And then they DON'T.", "It makes me want to cry, and nothing comes."], { needs: "ball" }],
    ],
    still: ["*every candle in the room has stopped, and so has she, one finger inside the flame*"],
  },
};
/** What Death says, when asked by somebody who is right. The first line is in the voice they wore. */
const FOUND = {
  isaura: "*the painted smile stays where it is. What is behind it stops pretending to be a Contessa.*", bellino: "*the bells on the hat go quiet, one after another. The joke is over.*",
  orsello: "*the hand comes down at last. It was never a blessing.*", falena: "*the wings fold. Every candle in the room leans towards you, and then away.*",
};
const LAST = { id: () => NPC.m_death, name: "The Last Guest" };

/** Opening a shop or moving somebody waits a tick, until the last dialogue page has gone. */
const soon = (player, action) => E.later(1, () => { if (player.isRegistered?.()) action(player); });
const who = (key) => ({ id: NPC[`m_${key}${Freeze.isStill() ? "_still" : ""}`], name: FOLK[key][0] });
const keyOf = (npcId) => Object.keys(FOLK).find((key) => NPC[`m_${key}`] === npcId || NPC[`m_${key}_still`] === npcId);
const refused = new WeakMap();
const ASK = ["May I have the last dance?", null];
const topicsFor = (player, key) => [...(Story.SUSPECTS[key] && dances(Story.of(player)) ? [ASK] : []), ...TALK[key].topics.filter(([, , extra]) => Story.meets(player, extra?.needs)).sort((a, b) => Boolean(b[2]?.needs) - Boolean(a[2]?.needs))];

/** Somebody is asked to dance. Only one of them is Death; the rest take it badly, and so does the city. */
function accuse(player, key) {
  if (Story.proofs(player).length < 1) { S.say(player, [[ME, ASK[0]], [who(key), "With you? On what grounds? You don't know the first thing about me."]]); return; }
  const ready = refused.get(player) ?? 0; if (Creatures.now() < ready) { S.say(player, [[who(key), "Not after that performance. Let them forget your face first."]]); return; }
  if (Story.of(player).death === key) { found(player, key); return; }
  S.say(player, [[ME, ASK[0]], [who(key), "The LAST dance? Did you hear that? Somebody here wants it to be the LAST DANCE!"], ["box", "Every mask in the room turns round. The orchestra plays louder. Hands take hold of your sleeves."]], () => {
    refused.set(player, Creatures.now() + AGAIN); E.graphic(E.around(player.getLocation(), 14), "snatch", player.getLocation());
    E.later(2, () => { if (!E.alive(player)) return; Services.go(player, S.at(...LANDING), "They carry you through the whole city over their heads, and throw you out at the landing. Some of them have stayed to make sure."); for (const [name, dx, dy] of [["dancer", -2, 2], ["dancer", 2, 2], ["mask", 0, 4]]) Creatures.call(name, S.at(LANDING[0] + dx, LANDING[1] + dy), player); });
  });
}
function found(player, key) {
  const death = { id: LAST.id(), name: LAST.name };
  S.say(player, [[ME, ASK[0]], ["box", FOUND[key]], [death, "Oh. You asked. Nobody asks. They only ever run."], [death, "I came for the four thousand. It should have taken one night. I heard music, and I'd never been invited anywhere. He held out his hand. He said, only until the music ends."], [death, "I have not been able to put my feet down since. And there are so many people waiting for me."],
    [ME, "What happens if it stops?"], [death, "I go back to work. Everybody here has a hundred years to pay. It won't hurt. I'm good at it."], [death, "I won't tell you to do it. I'm not fair to ask. But he won't let you near the orchestrion while he can still stand. When it's the last dance, stay away from me. I can't help what I touch. Neither can he."]], () => {
    Story.change(player, { accused: true }); Story.learn(player, "count"); E.graphic(E.around(player.getLocation(), 14), "lilies", player.getLocation()); Story.tell(player, "The guards at the palace will let you in now.");
  });
}
/** The chatbox has room for five lines; with more to ask than that, the rest is behind "Something else.". */
function talk({ player, npcId, npc }) {
  const key = keyOf(npcId ?? npc?.getId()) ?? keyOf(npc?.getId()); if (!TALK[key]) return false;
  const person = TALK[key], says = (lines) => S.say(player, lines.map((text) => [who(key), text]));
  if (Freeze.isSilent() && person.silence) { says(person.silence); return true; }
  if (Freeze.isStill()) { if (Story.SUSPECTS[key] && Story.of(player).death === key) says(["Shh. This is my favourite part."]); else S.say(player, person.still.map((text) => [key === "perla" ? who(key) : "box", text])); return true; }
  const bye = ["Goodbye.", () => Services.close(player)];
  const option = (topic) => [topic[0], () => {
    if (topic === ASK) { accuse(player, key); return; }
    const [label, lines, { after, gives } = {}] = topic; if (!lines.length) { Services.close(player); soon(player, after); return; }
    S.say(player, [[ME, label], ...lines.map((text) => [who(key), text])], () => { if (gives) Story.learn(player, gives); if (after) soon(player, after); else ask(); });
  }];
  const ask = (from = 0) => {
    const all = topicsFor(player, key);
    if (all.length <= 4) { S.choose(player, ...all.map(option), bye); return; }
    S.choose(player, ...all.slice(from, from + 3).map(option), ["Something else.", () => ask(from + 3 < all.length ? from + 3 : 0)], bye);
  };
  S.say(player, person.greets(player).map((text) => [who(key), text]), () => ask()); return true;
}
const CHATTER = ["*one, two, three, one, two, three*", "Lovely. Isn't it lovely?", "Have you eaten? I've eaten. I'm always eating.", "I had a house somewhere. It had a blue door.", "Don't stop. We're not to stop.", "Is it late? It must be getting late.", "You have such a lot of face."];
const STILL = ["*it doesn't breathe. The eyes in the mask are wet*", "*you wave a hand in front of it. The eyes follow the hand, and then they come back to you*"];
function guest({ player, npcId, npc }) {
  const id = npcId ?? npc?.getId(), key = ["guest_red", "guest_teal", "guest_bauta", "guest_cat"].find((name) => NPC[`m_${name}`] === id || NPC[`m_${name}_still`] === id); if (!key) return false;
  S.say(player, [Freeze.isStill() ? ["box", S.pick(STILL)] : [{ id, name: "Guest" }, S.pick(CHATTER)]]); return true;
}
const isBoatman = (id) => id === NPC.m_gondolier || id === NPC.m_gondolier_still;
const boatman = { "Talk-to": ({ player, npcId, npc }) => {
  const id = npcId ?? npc?.getId(); if (!isBoatman(id)) return false; const him = { id, name: "Gondolier" };
  S.say(player, Freeze.isStill() ? [["box", "He has stopped in the middle of a word. The boat rocks under him all the same."]] : [[him, "Anywhere in the city. It's free. I've nothing to spend it on."], [him, "Don't put your hand in the water. Something down there collects them."]], Freeze.isStill() ? null : () => Services.travel(player)); return true;
}, Travel: ({ player, npcId, npc }) => { if (!isBoatman(npcId ?? npc?.getId())) return false; Services.travel(player); return true; } };

let clock = 0;
function spawn() {
  for (const [key, [, wander, tile]] of Object.entries(FOLK)) Guests.add(key, tile, wander, { stays: key === "perla" });
  for (const tile of BOATMEN) Guests.add("gondolier", tile, 0);
}
function tick() { if (++clock % 16 === 0 && Freeze.phase() === "dance") S.pick(Guests.guests.filter((g) => g.key.startsWith("guest") || g.key.startsWith("couple")))?.npc?.forceChat(S.pick(CHATTER)); }
function register(api) {
  for (const [key, [name]] of Object.entries(FOLK)) api.onNpcInteraction(name, { "Talk-to": talk, ...(key === "ginevra" ? { Trade: ({ player, npcId, npc }) => { if (keyOf(npcId ?? npc?.getId()) !== "ginevra") return false; if (Freeze.isStill()) player.sendMessage("She doesn't answer. The tape measure is still held out."); else Services.open(player, "masks"); return true; } } : {}) });
  api.onNpcInteraction("Guest", { "Talk-to": guest }); api.onNpcInteraction("Gondolier", boatman);
}
module.exports = { FOLK, BOATMEN, TALK, CHATTER, LANDING, talk, accuse, topicsFor, spawn, tick, register };

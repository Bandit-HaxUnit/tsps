"use strict";

/**
 * The people of Asterfell: where they stand and what they say. They are kind, every one, and they mean it. A topic with `needs`
 * only comes up with somebody who has found something out (Story.Asterfell), and `gives` is what the answer tells them. When the
 * star cries they stop what they are doing, turn to it and thank it. When it has gone home they have to think of something else.
 */
const S = require("./Shared.Asterfell");
const E = require("./Effects.Asterfell");
const Services = require("./Services.Asterfell");
const Star = require("./Star.Asterfell");
const Story = require("./Story.Asterfell");
const { NPC } = S;

const ME = "player", WOOL = 1759, STAR = [97, 97];
/** key: [name, wander, tile] */
const FOLK = {
  tam: ["Brother Tam", 2, [97, 76]], rosa: ["Rosa Quill", 2, [81, 60]], wenna: ["Wenna", 2, [69, 93]], corin: ["Old Corin", 3, [54, 104]], hesper: ["Hesper", 2, [139, 140]],
  ysolde: ["Ysolde", 2, [68, 114]], pim: ["Pim", 4, [106, 88]], harl: ["Harl", 2, [68, 79]], aldith: ["Pilgrim Aldith", 2, [123, 61]], oriel_free: ["Elder Oriel", 2, [97, 138]],
};
const oriel = (s) => s.oriel, home = (s) => s.last === "home", keep = (s) => s.last === "keep", line = (who) => (s) => s.oriel && !s.lines.includes(who);
const sung = (who) => (player) => Story.sing(player, who);

/** key: { greets, topics: [label, lines, { needs, gives, after }], gone (when there is no star), cries } */
const TALK = {
  tam: {
    greets: (p) => (home(Story.of(p)) ? ["I still sweep it. I know. But somebody might come."] : ["You came! They said the road was shut. Oh, you must be so cold. Welcome to Asterfell."]),
    topics: [
      ["What is this place?", ["It's where the light came down. We were only a village, and not a lucky one. And it chose us.", "It weighs us, you see. It cries out, and what is false in us is taken. It hurts! It's meant to. And when the season is over, whoever is still here will be let into the light."], { gives: "season" }],
      ["What happens when it cries?", ["One of three things, and it always tells you first. If your heart answers, your prayers will be paid for in blood. So pray less, and mean it more.", "If it cries out sharp, then whatever you do to others comes back to you a little. And if the sky goes white: get under a veil. Or don't. Some of us don't."]],
      ["How long is the season?", ["This will be the last winter. The elder is almost sure.", "...They were almost sure last winter too. It must be very hard, being the elder."], { needs: "season" }],
      ["Has anybody been let into the light?", ["Marn was. And both the Teller boys, and Ada. They went down to the crater to look at it, and they didn't stop looking.", "We were so happy for them. I cried all night, I was so happy."], { needs: "season" }],
      ["It isn't a god, Tam.", ["*he goes on sweeping for a while*", "My hands bleed when I pray, and I've thanked it, every night, for four years. Please don't say it again until I have finished the step."], { needs: "newborn" }],
      ["Do you remember a lullaby?", ["From the night it fell? The elder said we dreamt that. Everybody has a bit of it, and nobody says so.", "Old Corin hums while he counts his sheep. Wenna, at the loom. Pim, all day long. And whoever it is up in the observatory, when they think that nobody is on the path."], { needs: oriel }],
    ],
    gone: ["It's so quiet. I keep waiting for it to hurt.", "Marn's mother came by. She asked me what it was for, then. I didn't know what to say. I gave her the broom."], cries: "Thank you! Thank you!",
  },
  rosa: {
    greets: () => ["Sit, sit. Take that wet thing off. You'll have the lamb, there's plenty; half of them are fasting."],
    topics: [
      ["May I see what you have?", [], { after: (p) => Services.open(p, "inn") }],
      ["Who stays here?", ["Pilgrims. They come for a night. I've eleven rooms, and forty-one people have paid me in advance for next spring. Isn't that something?", "I keep their boots, the ones who go down to look. In the cellar, in pairs. For when they come back up."]],
      ["Are you happy here?", ["What a question! Of course. I had a daughter, and now I have a god. It's not everybody who gets something back.", "...You've let that go cold. Give it here, I'll warm it."], { needs: "season" }],
      ["Who doesn't come to the prayers?", ["Oh, I don't tell tales. But Ysolde the healer always has somebody she can't leave, doesn't she? West of the crater. And there's Hesper, in the observatory, who hasn't come down in a month.", "Take them some bread from me. Tell them that nobody is cross."], { needs: "season" }],
      ["What do you know about the elder?", ["Oriel sat with my girl, that last week. All night, every night. They sat with all of them. Nine, that winter.", "And the evening after the last little grave was filled in, it came down out of the sky. The very next evening. So don't you tell me that nobody is listening."], { needs: "season" }],
    ],
    gone: ["I've taken the boots up from the cellar. I've put them out by the fire, in pairs. Just so they're warm.", "Eat something. No, you eat it. I can't."], cries: "Oh, bless it. Bless it. Mind the soup.",
  },
  wenna: {
    greets: () => ["Mind the threads. They're longer than they look."],
    topics: [
      ["What are you weaving?", ["Veils. When the sky goes white they are all there is between you and it. Violet keeps it off best. Nobody knows why. I tried them all, on my own arm.", "It's a kindness, a bit of shade. I think that it's the only thing I do that is."]],
      ["Who is the cradle for?", ["It was for mine. Now the wool goes in there, it's the right height.", "I rock it with my foot while I work. It's only a habit. The loom goes better."]],
      ["Do you remember a lullaby?", ["No. ...Yes. I've got the second line. But I can't sing it with my hands empty, it won't come. And I'm out of wool.", "Bring me a ball of wool. Off the star ewes, down in the fields, they stand still for it if you've got shears; it glows a bit, you'll get used to it."], { needs: (s) => line("wenna")(s) && !s.wool, after: (p) => Story.change(p, { wool: true }) }],
      ["I have brought you some wool.", [], { needs: (s) => line("wenna")(s) && s.wool, after: wool }],
      ["Sing me your line again.", ["'I have you by the hand.' That's all. It's a good line, though. You could get through a winter on that."], { needs: (s) => s.lines.includes("wenna") }],
    ],
    gone: ["I'm not making a veil. I don't know what it is. It's small, and it has sleeves.", "Leave the door open when you go. It's only sunlight."], cries: "*holds the edge of the cradle*",
  },
  corin: {
    greets: () => ["Eleven. ...Eleven. Good. You're not one of them, you'd have made it twelve."],
    topics: [
      ["Did you see it fall?", ["I did. From this field. Everybody says it came like a judgement, with thunder. It didn't.", "It came down slowly. Turning over, and over, the way a lamb does if you drop it. Like something that had let go of a hand. And there was singing, high up, and it stopped."], { gives: "fell" }],
      ["What is wrong with the sheep?", ["They sleep out by the crater, as near as they can get. I bring them home and they go back.", "A ewe will do that. When there's one crying that isn't hers."]],
      ["What do you think it is?", ["I think I'm a shepherd, and nobody asked me.", "Ask Ysolde. She's got it written down, with the hours. She lives just east of here."], { needs: "fell" }],
      ["Do you remember the singing?", ["'Little light, the night is wide.' That's how it began. I've never told anybody, they'd have wanted it carved on something.", "You sing it to it. Low down. Don't look it in the eye at first, you wouldn't with a lamb."], { needs: line("corin"), after: sung("corin") }],
      ["Sing me your line again.", ["'Little light, the night is wide.' Low down, mind."], { needs: (s) => s.lines.includes("corin") }],
    ],
    gone: ["They came home by themselves last night. All eleven. They looked at me as if I should say something.", "I said: that's that, then. And we went in."], cries: "Hush, now. Hush. There.",
  },
  hesper: {
    greets: () => ["You walked up here? In this? Then you want something. Good. Wanting something is the first sensible thing I've seen in weeks."],
    topics: [
      ["What have you found?", ["I came to measure a god. How far, how bright, how old. The elder gave me this whole house for it.", "How far: it's in the crater. How bright: less, every winter. How old... I've done it nine times. It's eleven. It was born the week it fell. It isn't weighing anybody. It's a baby."], { gives: "newborn" }],
      ["Whom have you told?", ["The elder. The first person I told was the elder. They took both my hands and said: 'I know, my dear. Who else have you told?'", "So then I locked the door."], { needs: "newborn" }],
      ["What keeps it there?", ["It ought to have gone up again on its own. They're light, they rise. But there's something under it. When it cries, my needle jumps, and there is iron in that.", "There's a cleft at the bottom of the crater, on the east side. I'm not brave. I only measure things."], { needs: "newborn" }],
      ["Do you remember a lullaby?", ["I wasn't here. But light is slow. It is still arriving: I see it in the glass, one flicker over and over, just there, where there's nothing at all. I wrote it down as notes, and then I found I knew the words.", "'I am coming to where you land.' It's what they're singing up there. They're still singing it. They've been looking for eleven years."], { needs: line("hesper"), after: sung("hesper") }],
      ["Sing me your line again.", ["'I am coming to where you land.' Every night, at a quarter past two."], { needs: (s) => s.lines.includes("hesper") }],
      ["Could it have ended the other way?", ["You want to know what would have happened? So do I, always. It's a terrible way to live.", "Think it through with me, then. Go back to that night. It is down there in the dark, and it's afraid, and you know the song..."], { needs: (s) => Story.ended(s) && !s.star && !s.trying, after: (p) => { Story.again(p); Story.tell(p, "It is that night again. The star is frightened, and you have the whole lullaby. Go down into the crater."); } }],
    ],
    gone: ["It's in the glass. Look, no, there, left of the pole. There's a big one, and a big one, and one VERY small one, and it won't keep still.", "I've written nothing down all day."], cries: "*writes down the time*",
  },
  ysolde: {
    greets: () => ["If it's a burn, the salve is by the door. If you've come to tell me to pray about it, so is the door."],
    topics: [
      ["Who are your patients?", ["That one looked at it for an hour. That one prayed until she'd no blood left in her lips. That one struck his brother during a sharp one, and they both broke the same rib.", "They all said thank you. That's what I can't... they all say thank you."]],
      ["You write down when it cries?", ["To the minute. Four years of it. First it cries, and THEN we're hurt; never the other way about. If it were judging us, wouldn't it look at us first?", "I've sat with a lot of people in pain. I know what that sound is. Nobody has ever asked where it hurts."], { gives: "cries" }],
      ["Where does it hurt?", ["Underneath. It twists, when it cries, like somebody with a rope round their foot. And there's a smell of oil down in the crater.", "I've seen a lantern go in at the cleft, on the east side, at night. I haven't gone after it. I have eleven beds. ...That's not why."], { needs: "cries" }],
      ["What should I take down there?", ["Something to eat. The rooms under there have soaked it up, I think, each a different kind of crying. You'll meet the same three things, only they won't stop.", "Shade when it's bright. Pray only as long as you have to. And don't hit anything harder than you'd like to be hit."], { needs: (s) => s.clues.includes("cries") || s.clues.includes("newborn") }],
      ["The elder knows what it is.", ["Of course they do. Oriel delivered half this village. There isn't a cry in the world that Oriel doesn't know.", "Be angry afterwards. Go and stop it first."], { needs: "knows" }],
    ],
    gone: ["Nobody came in today. I scrubbed the beds. Then I scrubbed them again.", "One of them asked for a window. They'd like to see what's out there, now that there isn't anything."], cries: "Four minutes past. There. There, there.",
  },
  pim: {
    greets: () => ["I'm not allowed to talk to you! What's your name? Do you want to see something?"],
    topics: [
      ["What have you got there?", ["It's the star. I drew it. That's its hands, and that's its eyes, and that's it crying, look, I used up all of the yellow.", "Those are the people with the ropes. Mother says there aren't any ropes. I went in by the crack, and there ARE."], { gives: "drawing" }],
      ["Aren't you afraid of it?", ["No. It's afraid of ME. I said boo and it hid.", "I said sorry after."]],
      ["Do you want to be let into the light?", ["Everybody has to want to.", "...Can you still have dinner there?"], { needs: "season" }],
      ["What is it you're humming?", ["It's what you sing when something's crying! 'Cry as loud as you need to cry.' I sang it down the crack, and it stopped, and then the elder found me.", "They weren't cross. They sat down on the ground. They sat there for ages."], { needs: line("pim"), after: sung("pim") }],
      ["Sing me your line again.", ["'CRY AS LOUD AS YOU NEED TO CRY!' You don't have to do it loud. It says so but you don't."], { needs: (s) => s.lines.includes("pim") }],
    ],
    gone: ["It waved! Did you see it? Nobody else saw it.", "I've got a lot of yellow left now."], cries: "It's all right! I'm here! It's Pim!",
  },
  harl: {
    greets: () => ["Tools, bars, nails. All sound. If it's the price, it's the coal; if it's anything else, I'm busy."],
    topics: [
      ["May I see what you have?", [], { after: (p) => Services.open(p, "smithy") }],
      ["What is the best thing you ever made?", ["...Pans. I make a good pan."]],
      ["Do you go to the prayers?", ["I stand at the back. The elder says that I needn't say the words. The elder has been very good to me."], { needs: "season" }],
      ["Did you make the chains?", ["*he puts the hammer down very carefully*", "They said it would drift off and die, all by itself. 'Something to hold on to,' they said. I made them smooth, on the inside. I made the cuffs so SMOOTH. I measured them on my own boy's wrist, and then doubled it, and then doubled it, and it's grown since.", "I oil them, on Fridays. So that they don't pinch. If you're going to do something, do it before Friday."], { needs: "chains" }],
      ["The elder won't stop you now.", ["Then I'll leave the forge lit. If you get it to lie still, the cuffs open at the back. There's a catch. I put a catch in.", "I always put a catch in. I'd like you to tell people that."], { needs: oriel }],
    ],
    gone: ["I'm melting it down. All of it. It's a lot of iron.", "Bells, I thought. Or pans."], cries: "*hits the anvil, so as not to hear*",
  },
  aldith: {
    greets: () => ["Another one! Oh, well done. Didn't your knees hurt? Mine sang."],
    topics: [
      ["Where do you come from?", ["Saltmourn, by the sea. We had a drowned bell and a good deal of fog. I prayed to that for thirty years. It never once hurt me.", "And here you're not in the village for an hour before it takes you by the scruff. That's how you know it's real."]],
      ["What are you waiting for?", ["To be told that I may go down and look. The elder says 'not yet'. They say it to everybody. They have such sad eyes, when they say it."]],
      ["What if it's only a child?", ["Then who has been hearing me?", "*she laughs, and holds on to your sleeve, and goes on holding it*"], { needs: "newborn" }],
      ["Will you go home?", ["I've sold it, dear. I've sold it to come here.", "...But they'll be wanting somebody at the inn. For all those boots."], { needs: oriel }],
    ],
    gone: ["I walked right down to the bottom and put my hand where it had been. Still warm.", "Like a bed, when somebody has just got up. I think that was the best prayer I ever said."], cries: "Yes! Yes! I'm here! I'm listening!",
  },
  oriel_free: {
    greets: (p) => (Story.of(p).oriel ? ["Sit by me. I don't sleep much. You'll have guessed why."] : ["There you are. You'll be tired from the road. Everybody is somebody's child here; you too. Come and sit."]),
    topics: [
      ["Are you the elder?", ["I'm the oldest, it's not the same. I was the midwife, before. I've held nearly everybody in this village by one foot.", "Go and see Brother Tam at the shrine. He tells it so much better than I do. He believes every word."], { needs: (s) => !s.oriel }],
      ["What is the star?", ["It's what we were given. Isn't that enough?", "Don't go down to look at it, not yet. It isn't good for the eyes. Look at mine."], { needs: (s) => s.clues.includes("season") && !s.oriel }],
      ["You know that it's a child.", ["*they look at you for a long time, with eyes that can't see you*", "Not here. There are pews here. I'm down there every night, behind the last door. If you've read what I wrote, then you know the way."], { needs: (s) => s.clues.includes("knows") && !s.oriel }],
      ["Why did you keep it?", ["Nine of them, that winter. The youngest was four days old. I'd put the last one in the ground with these, and I went up on the hill to be angry. And I heard a baby cry.", "I thought, whoever is up there: you've sent one back. And I was not going to let go of it. That's all. It wasn't a god until somebody asked me what it was."], { needs: oriel }],
      ["You let them hurt themselves.", ["Yes.", "They were so sad, and then they had a reason. Do you know how hard it is, to take somebody's reason away? I was going to tell them in the spring. It has been spring eleven times."], { needs: oriel }],
      ["How do I calm it?", ["The way you calm any of them. It was being sung to, when it fell; the whole village heard. I told them they had dreamt it. But everybody kept a line. Corin. Wenna. Little Pim. And Hesper, who hears it still.", "It'll fight you. It's strong, and it only knows people who come with chains. Don't hurt it more than you must. Break what's grown on it, and sing."], { needs: oriel }],
      ["What will you do now?", ["Tell them. All of it, on the steps, in the daylight. And then whatever they like.", "Tam asked if he might hold my hand while I do it. I'd forgotten what that boy is like."], { needs: Story.ended }],
    ],
    gone: ["I heard it go. I can't see, but I heard it. It was laughing. I've delivered three hundred and four, and I never...", "Well. That's three hundred and five."], cries: "*closes their eyes* I know. I know. I'm coming.",
  },
};
/** Extra words for whoever kept it. */
const KEPT = { tam: "It slept all night! Nobody has bled since Tuesday. I still say thank you, only now I mean 'good morning'.", pim: "It knows my name! It can't say it, it just goes all bright.", hesper: "They're still singing up there, you know. At a quarter past two. I've turned the glass to the wall.", rosa: "Four new pilgrims this week, and not one of them hurt. It's nice. It's nice, isn't it?", harl: "I took the chains off it. It didn't go anywhere. ...It doesn't know that it could." };

const who = (key) => ({ id: NPC[`st_${key}`], name: FOLK[key][0] });
const keyOf = (id) => Object.keys(FOLK).find((key) => NPC[`st_${key}`] === id);
const soon = (player, action) => E.later(1, () => { if (player.isRegistered?.()) action(player); });
function wool(player) {
  const bag = player.getInventory(); if (!bag.contains(WOOL)) { S.say(player, [[who("wenna"), "With what? You've nothing in your hands. Star ewes, down in the fields. Or any wool, dear. I'm not proud."]]); return; }
  bag.deleteNumber(WOOL, 1); S.say(player, [["box", "She takes the wool, and winds it round her fingers, and her foot begins to rock the cradle."], [who("wenna"), "'I have you by the hand.' There. That's my piece of it. I used to think it was sung to me."]], () => Story.sing(player, "wenna"));
}
const topicsFor = (player, key) => TALK[key].topics.filter(([, , extra]) => Story.meets(player, extra?.needs)).sort((a, b) => Boolean(b[2]?.needs) - Boolean(a[2]?.needs));
/** The chatbox has room for five lines; with more to ask than that, the rest is behind "Something else.". */
function talk({ player, npcId, npc }) {
  const key = keyOf(npcId ?? npc?.getId()) ?? keyOf(npc?.getId()); if (!TALK[key]) return false;
  const person = TALK[key], bye = ["Goodbye.", () => Services.close(player)], says = (lines) => lines.map((text) => [who(key), text]);
  const option = ([label, lines, { after, gives } = {}]) => [label, () => {
    if (!lines.length) { Services.close(player); soon(player, after); return; }
    S.say(player, [[ME, label], ...says(lines)], () => { if (gives) Story.learn(player, gives); if (after) { after(player); return; } ask(); });
  }];
  const ask = (from = 0) => {
    const all = topicsFor(player, key); if (all.length <= 4) { S.choose(player, ...all.map(option), bye); return; }
    S.choose(player, ...all.slice(from, from + 3).map(option), ["Something else.", () => ask(from + 3 < all.length ? from + 3 : 0)], bye);
  };
  const first = Star.isSilent() ? person.gone : keep(Story.of(player)) && KEPT[key] ? [KEPT[key]] : person.greets(player);
  S.say(player, says(first), () => ask()); return true;
}

// ---------------------------------------------------------------- everybody else
/** [who, wander, tile] */
const OTHERS = [["v0", 4, [88, 78]], ["v1", 4, [55, 97]], ["v2", 3, [90, 66]], ["v3", 3, [111, 79]], ["v1", 3, [97, 130]], ["v0", 3, [48, 110]], ["v2", 3, [70, 86]], ["v3", 3, [104, 65]], ["v4", 3, [122, 56]], ["v5", 2, [128, 60]], ["v4", 2, [119, 105]], ["v5", 0, [96, 80]]];
const CHATTER = ["Lovely day. You can hardly feel it.", "Have you been weighed yet?", "My sister went into the light. We had cake.", "It only hurts because it's working.", "We're so glad that you're here.", "You'll stay, won't you?", "The elder says: this winter, for certain."];
const UNDER = { blood: ["*prays, and wipes their nose, and goes on praying*", "Take it, take it, there's more."], pain: ["*holds their ribs, smiling*", "That was somebody else's. I don't mind."], light: ["*stands in the light with both arms out*", "It's warm! It's only warm!"] };
const GONE = ["What do we do in the evenings?", "I had a cough. It's gone.", "Did we do something wrong?", "I slept. I slept all night."], AFTER = ["Is it over?", "Did you feel that? I felt that.", "Every time a little closer."];
const everyone = [];                                          // { key, npc }
const chatter = () => (Star.isSilent() ? GONE : Star.phase() === "rule" ? UNDER[Star.state.rule] ?? CHATTER : CHATTER);
function villager({ player, npcId, npc }) {
  const id = npcId ?? npc?.getId(), key = ["v0", "v1", "v2", "v3", "v4", "v5"].find((k) => NPC[`st_${k}`] === id); if (!key) return false;
  S.say(player, [[{ id, name: key > "v3" ? "Pilgrim" : "Villager" }, S.pick(chatter()).replace(/^\*(.*)\*$/, "*they $1*").replace("they stands", "they stand").replace("they holds", "they hold").replace("they prays, and wipes their nose, and goes", "they pray, and wipe their nose, and go")]]); return true;
}
function spawn() {
  const add = (key, wander, tile) => { const npc = S.api().spawnNpc({ id: NPC[`st_${key}`], ...S.world(...tile), wanderRadius: wander }); if (npc) everyone.push({ key, npc }); };
  for (const [key, [, wander, tile]] of Object.entries(FOLK)) add(key, wander, tile); for (const [key, wander, tile] of OTHERS) add(key, wander, tile);
  Star.onChange((phase, before) => {
    if (phase === "cry") for (const { key, npc } of everyone) { npc.getMovementQueue().reset(); npc.setScriptedMovement(true); npc.setPositionToFace(S.at(...STAR)); E.later(S.random(1, 4), () => npc.forceChat(TALK[key]?.cries ?? S.pick(["Thank you!", "We hear you!", "Thank you, thank you.", "Yes. Yes. Take it."]))); }
    if (before === "cry") for (const { npc } of everyone) npc.setScriptedMovement(false);
    if (before === "rule") for (const { key, npc } of everyone) if (!TALK[key] && Math.random() < .4) npc.forceChat(S.pick(AFTER));
  });
}
let clock = 0;
function tick() {
  if (++clock % 14 === 0 && Star.phase() !== "cry") S.pick(everyone.filter((v) => !TALK[v.key]))?.npc.forceChat(S.pick(chatter()));
  if (clock % 6 === 0 && Star.phase() === "rule" && Star.state.rule === "light") for (const { npc } of everyone) if (!S.shaded(npc.getLocation()) && Math.random() < .3) E.graphic(E.around(npc.getLocation(), 14), "burn", npc.getLocation());
}
function register(api) {
  const trade = { rosa: "inn", harl: "smithy" };
  for (const [key, [name]] of Object.entries(FOLK)) api.onNpcInteraction(name, { "Talk-to": talk, ...(trade[key] ? { Trade: ({ player, npcId, npc }) => { if (keyOf(npcId ?? npc?.getId()) !== key) return false; Services.open(player, trade[key]); return true; } } : {}) });
  for (const name of ["Villager", "Pilgrim"]) api.onNpcInteraction(name, { "Talk-to": villager });
}
module.exports = { FOLK, OTHERS, TALK, KEPT, CHATTER, UNDER, GONE, AFTER, everyone, talk, topicsFor, spawn, tick, register };

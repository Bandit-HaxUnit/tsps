"use strict";

/**
 * Who has a name in Faelwyn, and their own version of the war. A topic with `needs` only comes up once something is known; `gives` is
 * what the answer tells. The captains at the two gates have errands for anybody, however little they are liked. In the truth's peace,
 * and after either victory, the two who led it stand by Seren's pool, for the player who made it so and for nobody else.
 */
const S = require("./Shared.Faelwyn");
const E = require("./Effects.Faelwyn");
const Respect = require("./Respect.Faelwyn");
const Story = require("./Story.Faelwyn");
const Truce = require("./Truce.Faelwyn");
const War = require("./War.Faelwyn");
const Services = require("./Services.Faelwyn");
const Tasks = require("./Tasks.Faelwyn");
const { NPC } = S, ME = "player";

/** key: [name, wander, tile, what looks at] */
const FOLK = {
  pell: ["Pell Marrow", 0, [99, 40], [96, 38]], aspen: ["Aspen", 0, [94, 75], [96, 69]],
  orrivane: ["Captain Orrivane", 0, [67, 93], [70, 95]], tessaly: ["Tessaly Reed", 0, [60, 106], [57, 106]], halewin: ["Old Halewin", 2, [37, 93], [40, 95]],
  vespine: ["Vespine", 0, [124, 93], [122, 95]], quillon: ["Quillon Ash", 0, [132, 106], [135, 106]], ennoveth: ["Loremistress Ennoveth", 2, [155, 95], [151, 95]],
  mender: ["Mender of Mournmere", 2, [126, 74], [128, 74]], keeper: ["Keeper of the Linden", 0, [85, 62], [82, 62]],
};
const knows = (clue) => (s) => s.clues.includes(clue), last = (end) => (s) => s.last === end, trusted = (side) => (s) => s.respect[side] >= Story.TRUST;
const errand = (side) => ["Is there anything I can do for you?", [], { after: (player) => Tasks.offer(player, side) }];
/** key: { greets(player, story): lines, topics: [label, lines, { needs, gives, after }] } */
const TALK = {
  pell: {
    greets: (p, s) => (s.last === "truth" ? ["You did WHAT? ...Do you know what this does to the price of arrows?"] : ["Oh, thank goodness, somebody with round ears. Pell Marrow. I sell things. Mostly to people who are leaving."]),
    topics: [
      ["What is this place?", ["Faelwyn. Two lots of elves, one forest, a thousand years of killing each other. Silver and green, that's the Silverbough, in the west. Violet and white, that's the Duskbloom, in the east.", "To them it's a few generations. One of them told me about something that happened 'the other day', and there was a dinosaur in it."]],
      ["How do I stay alive here?", ["Rule one: it isn't your war. If they're fighting, walk round. They'll tell you once. Hit one of them, and that whole side drops what it's doing and comes for you first.", "Rule two: watch your feet, and watch the high places. If something glints, move. You've got about as long as it takes to say 'what's that'.", "Rule three, and this is the one they mean: when the horn sounds, nobody fights. Nobody. They carry their dead home, both sides together. You raise your hand to anybody then, and both armies will hunt you until you've put it right."]],
      ["How do I get them to trust me?", ["Carry their dead. I'm not joking. Pick them up off the ground, take them to the Quiet Field, north of here, to the bier with the right colours. They notice.", "Or go to a gate and ask the captain for an errand. Orrivane's in the west, Vespine's in the east. At fifteen respect they let you in. They'll never call you a friend. I've been here nine years, and they call me 'that'."]],
      ["Who started it?", ["Ha! Ask eight elves, you'll get nine answers. A spring was poisoned. A tree was cut. A bow was stolen. Somebody said something at a wedding.", "I'll tell you what I think. I think there's two people up on top of that citadel who know, and nobody's ever climbed up and asked."]],
      ["Show me what you sell.", [], { after: (p) => Services.open(p, "pell") }],
    ],
  },
  aspen: {
    greets: (p, s) => (s.amends ? [`Sit. Nobody will touch you here. You owe ${s.amends} of them a walk home, on whichever side. Then it's forgotten. We're good at a great many things, but we have never been good at forgetting, so take it when it's offered.`] : Truce.active() ? ["Softly. It's their hour."] : s.last === "truth" ? ["They came down here together. They sat just there. I've kept this field for six hundred years, and I had to go and stand behind a tree."] : ["This is the Quiet Field. My mother was Silverbough, and my father was Duskbloom, and I'm the one who blows the horn. Nobody has asked me to pick a side since."]),
    topics: [
      ["When will the horn sound?", [(p) => (Truce.active() ? `It has sounded. They have ${Truce.minutes(Truce.left())} left, and then they'll thank each other, and start again.` : `In ${Truce.minutes(Truce.left())}. I don't choose it. I blow it when the light gets to the third leaf. They have carried on killing each other through floods and fires, but they've never carried on through that.`)]],
      ["Why do you carry each other's dead?", ["There's a stone at the south end of the field. Two names, and one promise: whoever falls first, the other carries home. Nobody remembers whose names they are.", "That's what they say, anyway. 'Nobody remembers.' And then they look up at the hill."]],
      ["How do you think it began?", ["I think they were happy. I think that's the part nobody wants to tell you about."]],
      ["Tell me about the statue.", ["Seren. She's supposed to look after us. She doesn't take sides, and she doesn't stop it. She weeps. After a bad day it rains, and that's her as well.", "Nobody carved her, you know. There was a pool, and a white stone. And then one spring there was a foot."], { needs: (s) => Story.VERSIONS.every((c) => s.clues.includes(c)) }],
      ["Tell it to me again, from the beginning.", ["From the beginning? Then forget what you've heard, and go and listen to them. Perhaps you'll like it to end some other way. (Your clues have been cleared; what they think of you hasn't)"], { needs: (s) => Boolean(s.last), after: (p) => Story.again(p) }],
    ],
  },
  orrivane: {
    greets: (p, s) => (s.last === "silver" ? ["So it's us on the hill, for good. ...Quiet up there, isn't it? I keep listening."] : s.last === "truth" ? ["I've been standing at this gate for two hundred and eleven years because of a misunderstanding. I'm not angry. I'm going to go and sit down for a year."] : trusted("silver")(s) ? ["It's you. In you go. Touch nothing that's green."] : ["That's far enough. This is the Leaf Gate, and you aren't a leaf."]),
    topics: [errand("silver"), ["What are you fighting about?", ["The spring at Argenlas. The Duskbloom poisoned it. My grandmother drank from it, and she was never the same.", "...She lived to be eleven hundred. But she was never the same."]],
      ["How do I get inside?", [`When we can stand the sight of you. (${Story.TRUST} respect) Bring our dead home. Do an errand. Or thin out the Duskbloom, if you must, but they'll remember it, and we won't thank you.`], { needs: (s) => !trusted("silver")(s) }], ["Who leads you?", ["Ithrenn. First Blade. They've been up on that citadel since before I could walk. They come down to sleep. I think they come down to sleep."]]],
  },
  vespine: {
    greets: (p, s) => (s.last === "dusk" ? ["We've won. I had a speech. I've had it since I was forty, and now there's nobody left to say it to."] : s.last === "truth" ? ["A letter. In a ROOT. ...Excuse me. I have to go and laugh at something for a week."] : trusted("dusk")(s) ? ["Our outsider. Not 'our'. The outsider. Do come in."] : ["Stop there. This is the Moon Gate. It has teeth, and you're standing on them."]),
    topics: [errand("dusk"), ["What are you fighting about?", ["The First Tree. It stood where the citadel is. The Silverbough cut it down, to make bows. BOWS. You can still smell it, if the wind's right.", "I've never met anybody who saw it. But I know exactly how tall it was."]],
      ["How do I get inside?", [`You become a little less objectionable. (${Story.TRUST} respect) Carry our dead to their beds, or run an errand. Or kill Silverbough. We shan't say thank you, and they'll never forget it.`], { needs: (s) => !trusted("dusk")(s) }], ["Who leads you?", ["Maevara, the Moonspeaker. She is on the hill. She has always been on the hill. She told me once that she goes up there to be alone. With Ithrenn."]]],
  },
  tessaly: {
    greets: () => ["Arrows. Bows. Blades. If you break it you've bought it, and if you've shot it I'd like it back."],
    topics: [["What are you fighting about?", ["A bow. Best that was ever made, half silver, half violet. Two friends made it together, when we were all one people. And one night the Duskbloom stole it.", "They say that we did? Well, they would."]], ["Show me what you sell.", [], { after: (p) => Services.open(p, "tessaly") }]],
  },
  quillon: {
    greets: () => ["Don't lean on that. Or that. Potions on the left, runes on the right. What's in the middle is for the siege."],
    topics: [["What are you fighting about?", ["There was a wedding. One of the Silverbough made a remark about the soup. I've read eleven accounts, and nobody will write down what the remark was. That's how bad it must have been.", "Whose wedding? ...Do you know, it doesn't say. It never took place."]], ["Show me what you sell.", [], { after: (p) => Services.open(p, "quillon") }]],
  },
  halewin: {
    greets: (p, s) => (s.last === "truth" ? ["Fold a cloak. That's all anybody had to see. Somebody folded that cloak. A thousand years, and I taught it to children the other way round."] : ["Mind the shavings. I cut one line for every day that we didn't lose anybody. Come in, you can see them all from here."]),
    topics: [
      ["How did the war begin?", ["You want the real one. Not the spring. All right. Sit down. There were three of them: Ithrenn, and Maevara, and Sael. Always together. Ithrenn loved Sael, and Maevara loved Sael, and Sael, bless them, loved everybody.",
        "In the first bad winter Sael died, up in the pass. Ithrenn was there. Ithrenn dug the grave with a sword, put their own cloak round Sael, and ran all night to fetch Maevara, so that they could say the words together.", "When Ithrenn came back, the grave was open. It was empty. Maevara had been there first. She'd dug Sael up, and thrown them away like a dog, because she couldn't bear it that it wasn't her who'd been there.", "They left one of ours for the crows. That's the war. All the rest is only what we say to children."], { gives: "silver" }],
      ["Did anybody ask Maevara?", ["Ask her what? ...No. No, I don't think that anybody did."], { needs: knows("silver") }],
      ["Did Ithrenn write to her?", ["They left messages for each other in hollow roots, those three. When they were young. There's hundreds of those roots. Nobody's looked in them since. Why would we?"], { needs: (s) => knows("silver")(s) && knows("dusk")(s) && !knows("letter")(s) }],
      ["Ithrenn buried Sael. So did she.", ["...Say that again. No. No, don't. Say it to them. I'm nine hundred and forty years old, I can't be the first who hears it."], { needs: knows("truth") }],
    ],
  },
  ennoveth: {
    greets: (p, s) => (s.last === "truth" ? ["I have had to move four hundred books from 'History' to 'Mistakes'. I've never been so happy in my life."] : ["Clean hands? Show me. ...Very well. Don't lick your fingers when you turn the pages."]),
    topics: [
      ["How did the war begin?", ["With Sael. There were three of them, you see. Maevara, Ithrenn, and Sael. One winter Sael didn't come home from the pass, and Maevara went up to look, alone, in the snow.", "She found a hole. A HOLE. Sael was in it, under some soldier's cloak, like a dog in a ditch. There wasn't a stone. There wasn't a name. And there were Ithrenn's footprints, going away.", "They had left her love unburied and walked off. When Ithrenn next came to her door she met them with an arrow. That's how the war began. It's all in here, up to page ninety. Page ninety-one has been cut out."], { gives: "dusk" }],
      ["What was on the page that was cut out?", ["I don't know. I've looked for it for three hundred years. She cut it out herself, with her own knife, and she'd never burn paper. So it's in this room, between two other things. There are nine thousand books in this room."], { needs: (s) => knows("dusk")(s) && !knows("note")(s) }],
      ["Where is Sael now?", ["That's what one would like to know, isn't it? ...She goes down to the pool sometimes, in the truce. She never kneels to any of the dead. She kneels to the statue."], { needs: (s) => knows("dusk")(s) && !knows("pool")(s) }],
      ["Neither of them left Sael.", ["Show me. ...Yes. That's her hand. And that is a soldier's knot, that's how THEY fold a cloak. Oh. Oh, the two stupid, stupid children. Go up there. GO!"], { needs: knows("truth") }],
    ],
  },
  mender: { greets: () => ["Come in, lie down, don't bleed on the left-hand sheets, those are clean."], topics: [["Can you help me?", [], { after: (p) => { Services.heal(p); } }], ["Whose side are you on?", ["Whoever's on the table. I've sewn up the same two brothers forty times. They always come in together. They always did it to each other."]], ["What are you fighting about?", ["Nobody ever says, when they're lying there. They ask if the other one's all right."]]] },
  keeper: { greets: () => ["Linden bread, elderflower, and rope. The bank's the white house by the west path. We all use it. Even they have to keep their things somewhere."], topics: [["Show me what you sell.", [], { after: (p) => Services.open(p, "linden") }], ["Is this village on somebody's side?", ["It was Silverbough on Monday. It'll be Duskbloom by the weekend. We've a flag that is green on one side, and violet on the other. It saves such a lot of sewing."]]] },
};
const keyOf = (id) => Object.keys(FOLK).find((key) => NPC[`fw_${key}`] === id) ?? null;
const topicsFor = (player, key) => { const s = Story.of(player); return TALK[key].topics.filter(([, , more]) => !more?.needs || more.needs(s)); };
let taskDone = Tasks.finish;
function talk(event) {
  const { player, npcId, npc } = event, key = keyOf(npcId ?? npc?.getId()); if (!key) return false; const them = { id: NPC[`fw_${key}`], name: FOLK[key][0] }, says = (lines) => lines.map((line) => [them, typeof line === "function" ? line(player) : line]);
  const side = { orrivane: "silver", vespine: "dusk" }[key]; if (side && taskDone(player, side, them)) return true;
  const bye = ["Goodbye.", () => Services.close(player)];
  const option = ([label, lines, { after, gives } = {}]) => [label, () => { const done = () => { if (gives) Story.learn(player, gives); if (after) after(player); else ask(); }; if (!lines.length) { Services.close(player); done(); return; } S.say(player, [[ME, label], ...says(lines)], done); }];
  const ask = (from = 0) => { const all = topicsFor(player, key); if (all.length <= 4) { S.choose(player, ...all.map(option), bye); return; } S.choose(player, ...all.slice(from, from + 3).map(option), ["Something else.", () => ask(from + 3 < all.length ? from + 3 : 0)], bye); };
  S.say(player, says(TALK[key].greets(player, Story.of(player))), () => ask()); return true;
}

// ---------------------------------------------------------------- those who are off duty
/** [kind, wander, tile] */
const RESTING = [["restsilver", 0, [66, 100]], ["restsilver", 0, [66, 92]], ["restsilver", 3, [48, 106]], ["restbow", 3, [52, 110]], ["restsilver", 2, [39, 95]], ["restbow", 2, [54, 92]], ["restsilver", 3, [46, 86]], ["restbow", 1, [66, 62]],
  ["restdusk", 0, [125, 100]], ["restnight", 0, [125, 92]], ["restdusk", 3, [141, 105]], ["restnight", 3, [145, 107]], ["restdusk", 2, [153, 94]], ["restnight", 2, [138, 91]], ["restdusk", 3, [146, 86]], ["restdusk", 1, [120, 68]], ["restbow", 2, [92, 126]], ["restnight", 2, [100, 129]], ["restsilver", 2, [70, 50]], ["restdusk", 2, [128, 57]]];
const CHATTER = {
  silver: ["You are standing on a very old fern. ...Now you aren't. Thank you.", "Two hundred years I've known the one who gave me this scar. We send each other apples.", "Outsider. Hm. Your ears look cold.", "I don't hate them. You can't hate somebody for eight hundred years. You just get used to it.", "They didn't touch the lilies. I'll say that for them. Nobody ever touches the lilies."],
  dusk: ["I had a very good spell for you. I've decided not to. You're welcome.", "My sister is over there, on the other side. She married well. I nearly hit her on Thursday.", "Please don't pick the violet ones. ...Oh, go on, then. One.", "Do you know how many books there would be, if we didn't do this?", "We go round the nests. Naturally we go round the nests. What do you take us for?"],
};
const AFTER = { silver: { silver: ["We've won. What does one do in the mornings?", "It's a nice view from the top. I looked at it for an hour, and then I came down."], dusk: ["We're going to try again in spring. Or the one after.", "You were up there. You chose. ...I'd like you to stand somewhere else."] }, dusk: { silver: ["They have the hill. They're welcome to it. I'll have it back by the time the acorns fall.", "You were up there. You chose. I don't blame you. Don't stand near me."], dusk: ["The moon's on the hill now, every night. It looks smaller.", "We have won. I've put my bow on the wall. I keep looking at it."] }, truth: { silver: ["They say there's peace. Nobody has told my arm.", "I went over and said good morning. They said it back! I didn't know what comes after that."], dusk: ["We are still fighting a little, in the afternoons. One can't just stop.", "All that time it was a letter. I'm going to write to everybody I know."] } };
const kindOf = (id) => (id === NPC.fw_restsilver || id === NPC.fw_restbow ? "silver" : id === NPC.fw_restdusk || id === NPC.fw_restnight ? "dusk" : null);
function greet({ player, npcId, npc }) {
  const id = npcId ?? npc?.getId(), side = kindOf(id); if (!side) return false; const s = Story.of(player), them = { id, name: `${S.SIDES[side]} fighter` };
  S.say(player, [[them, s.respect[side] < 0 ? S.pick(["I know what you did. I'm off duty. Be somewhere else when I'm not.", "No."]) : S.pick(AFTER[s.last]?.[side] ?? CHATTER[side])]]); return true;
}
/** The two of them, by the water, for whoever has decided it. */
const POOL = { ithrenn_free: [[92, 67], (s) => s.last === "silver" || s.last === "truth"], maevara_free: [[92, 70], (s) => s.last === "dusk" || s.last === "truth"] };
const BESIDE = {
  silver: { ithrenn_free: ["I come down here in the evenings. There's nobody up there to talk to.", "She had such a good left hand. Nobody else ever made me work for it. ...What was I going to say to her? I had it all ready, once."] },
  dusk: { maevara_free: ["I won. It says so in the book. Ennoveth asked me how I felt, for the book, and I said, 'Put that it rained'.", "I keep turning round to tell them. That's the worst of it. A thousand years, and there was only one person who'd have understood how tired I am."] },
  truth: { ithrenn_free: ["I put my cloak round Sael. She thought that a stranger had thrown it there. MY cloak. She'd given it to me.", "We don't say very much. We're not very good at it yet. But she moved over, this morning, so that I'd have the sun."], maevara_free: ["They folded their hands. I saw that, when I opened the grave, and I thought: how strange, somebody was gentle. And then I was too angry to think it again for a thousand years.", "It won't hold. It's a very small peace, with a great many swords round it. But look. We are both still sitting here."] },
};
function beside(event) {
  const { player, npcId, npc } = event, id = npcId ?? npc?.getId(), key = Object.keys(POOL).find((k) => NPC[`fw_${k}`] === id); if (!key || S.onCrown(player.getLocation())) return false;
  const s = Story.of(player), said = BESIDE[s.last]?.[key]; if (!said) return false; S.say(player, said.map((line) => [{ id, name: key === "ithrenn_free" ? "Ithrenn" : "Maevara" }, line])); return true;
}

const everyone = [];
function add(key, wander, tile, to = null, sees = null) { const npc = S.api().spawnNpc({ id: NPC[`fw_${key}`], ...S.world(...tile), wanderRadius: wander }); if (!npc) return null; if (sees) npc.setObserverFilter((p) => sees(Story.of(p))); if (to) npc.setPositionToFace(S.at(...to)); everyone.push({ key, npc, tile, to }); return npc; }
function spawn() { for (const [key, [, wander, tile, to]] of Object.entries(FOLK)) add(key, wander, tile, to); for (const [key, wander, tile] of RESTING) add(key, wander, tile); for (const [key, [tile, sees]] of Object.entries(POOL)) add(key, 0, tile, [96, 69], sees); }
let clock = 0;
function tick() {
  clock++; if (clock % 15 === 0 && S.everybody().length) { const v = S.pick(everyone.filter(({ key }) => /^rest/.test(key))), side = kindOf(v?.npc.getId()); if (v && !Truce.active()) v.npc.forceChat(S.pick({ silver: ["Eleven... twelve... that one isn't ours.", "Your turn on the stairs.", "Who ate my pear?"], dusk: ["Hush. I'm counting stars.", "It's your turn to be hit.", "Left a bit. No. THEIR left."] }[side])); }
  if (Truce.active() && clock % 20 === 0) for (const v of everyone) if (/^rest/.test(v.key) && Math.random() < .5) E.pose(v.npc, "elf", "dance");
}
function register(api) {
  const shop = { tessaly: "tessaly", quillon: "quillon", pell: "pell", keeper: "linden" };
  for (const [key, [name]] of Object.entries(FOLK)) api.onNpcInteraction(name, { "Talk-to": talk, ...(shop[key] ? { Trade: ({ player, npcId, npc }) => { if (keyOf(npcId ?? npc?.getId()) !== key) return false; Services.open(player, shop[key]); return true; } } : {}) });
  for (const side of Object.values(S.SIDES)) api.onNpcInteraction(`${side} fighter`, { "Talk-to": greet }); for (const name of ["Ithrenn", "Maevara"]) api.onNpcInteraction(name, { "Talk-to": beside });
}
module.exports = { FOLK, TALK, CHATTER, AFTER, RESTING, POOL, BESIDE, everyone, topicsFor, talk, greet, beside, spawn, tick, register, setTaskDone: (f) => { taskDone = f; } };

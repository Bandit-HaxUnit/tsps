"use strict";

/**
 * The people of Sanctevere: where they stand, what they say, and who is missing. A topic with `needs` only comes up with somebody who
 * has found something out (Story.Sanctevere), `gives` is what the answer tells them, and `wrong` is how much the question itself is
 * worth to whoever is listening (Suspicion.Sanctevere). People disappear for one player at a time: the others still see them, and
 * whoever is asked says that there never was anybody of that name.
 */
const S = require("./Shared.Sanctevere");
const E = require("./Effects.Sanctevere");
const Services = require("./Services.Sanctevere");
const Story = require("./Story.Sanctevere");
const Suspicion = require("./Suspicion.Sanctevere");
const { NPC } = S;

const ME = "player";
/** key: [name, wander, tile] */
const FOLK = {
  tobias: ["Tobias", 2, [63, 56]], wren: ["Wren", 3, [99, 62]], isaure: ["Almoner Isaure", 2, [135, 74]], odile: ["Keeper Odile", 2, [74, 73]], fennick: ["Old Fennick", 3, [141, 117]], jessamy: ["Jessamy Vale", 0, [72, 58]],
  hob: ["Hob the ringer", 2, [102, 98]], garrick: ["Garrick", 2, [127, 55]], bettany: ["Sister Bettany", 2, [139, 74]], roswitha: ["Captain Roswitha Thorne", 2, [59, 88]], ansgar_free: ["Hierarch Ansgar", 2, [96, 125]],
};
const lost = (who) => (s) => s.gone.includes(who) && !s.last, early = (s) => !s.last, past = (end) => (s) => s.last === end;
/** What they say to whoever asks after somebody who has been taken. */
const DENY = { tobias: { jessamy: "Tobias? ...No. We've never had a candlemaker. The candles come from the church. Drink up.", odile: "I keep a very good list of everybody, dear, and there's no Tobias in it. There's a gap in it. I've always had that gap.", garrick: "Never heard of him. ...I made a lock for that house on Monday. For the outside.", isaure: "What a pity, you must be thinking of some other town. Shall I write your name down? So that somebody can look after you.", hob: "EH? CANDLES? NO, NO. BELLS!" }, hob: { jessamy: "The bells ring themselves. They always have. ...Please don't.", garrick: "Hob who? ...He owed me for a clapper. I'll cross it out.", odile: "A ringer? What a charming idea.", isaure: "Two people now that nobody has heard of! You really ought to have a rest." } };
/** key: { greets, topics: [label, lines, { needs, gives, wrong, after }], after: { expose, keep, seat } } */
const TALK = {
  tobias: {
    greets: () => ["Mind the vat! It's hot. It's always hot, I never get a day off. Tobias. Candles. You're new! Nobody's new here. Sit down, don't sit there."],
    topics: [
      ["Who buys so many candles?", ["The church! Who else. Two for every window, forty for the altar, one for everybody who's gone to their rest, that's the field out east.", "And seven hundred a year for the crypts. Now I ask you. Seven hundred! For seven dead Hierarchs, lying in the dark. I said to the Keeper who fetches them, 'What are they doing down there, reading?'", "He didn't laugh. ...He wrote something down, though."], { gives: "candles", needs: early }],
      ["Have you ever been down there?", ["Me? No! It's locked. But my candles come back up as stumps, and there's fingermarks in the wax. Dead people don't pinch out a candle, do they?", "Come back tomorrow, I'll show you one. I've kept it."], { needs: (s) => early(s) && s.clues.includes("candles") }],
      ["What's the wooden knight for?", ["That's for Wren, in the square. She counts everybody, bless her. I thought she ought to have somebody who stands still."]],
      ["What will you do now?", ["Candles. For everybody I met down there, one each, with the name on. It's going to take me years. I can't wait."], { needs: past("expose") }],
    ], after: { expose: ["You! Come in, come IN. Jessamy's forbidden me to talk about anything but the weather. The weather! After THAT!"], seat: ["Oh. Your Holiness. I've, I've nothing to say. I only make candles. It's lovely weather."] },
  },
  wren: {
    greets: (p) => (Story.of(p).gone.length ? ["Forty-one. ...It was forty-two. Nobody ever believes me."] : ["Thirty-nine, forty, forty-one, and you make forty-two! Stand still, please."]),
    topics: [
      ["Why are you counting?", ["Because grown-ups lose count. Then they say it was always that many."]],
      ["Do you remember Tobias?", ["Yes. ...You're not supposed to say. I said it to Mother and she went white and gave me a cake.", "He was making me a knight. It's still in his house. They took his name off the door but they never look at toys."], { needs: lost("tobias"), gives: "denied" }],
      ["Who else is missing?", ["The man who sold whistles. Both the Aldens. The lady with the red shawl. A teacher. I've got them all, look: I tie a knot for each one.", "It's quite a long string."], { needs: early, wrong: 6 }],
      ["Is anybody missing today?", ["Nobody! Nobody since Tuesday! I've got to undo all the knots now. I'm going to do them one at a time, slowly."], { needs: past("expose") }],
    ], after: { expose: ["Forty-three, forty-four, forty-five... There's more of you than there used to be!"], keep: ["Forty. ...You know, don't you. You've got the same face as Mother."], seat: ["*she looks at your robe, and then at her string, and puts it behind her back* Good morning, Your Holiness. Everybody's here. I'm not counting."] },
  },
  jessamy: {
    greets: () => ["Welcome to the Open Hand. Soup's free, that's the church. Ale isn't, that's me."],
    topics: [
      ["What's it like, living here?", ["Honestly? It's the best place in the world. Nobody's hungry. Nobody's locked their door in two thousand years. No war's come nearer than that lake.", "You'll notice that I said 'honestly'. People only say that when they've been thinking."], { needs: (s) => s.last !== "expose" }],
      ["What happens to people who complain?", ["Nobody complains. ...Keep your voice down. A Keeper comes round and asks if they're tired. And of course they're tired, who isn't? So they're invited to have a rest."], { needs: early, wrong: 14 }],
      ["Where has Tobias gone?", [], { needs: lost("tobias"), wrong: 15, gives: "denied", deny: "tobias" }], ["Where's Hob?", [], { needs: lost("hob"), wrong: 15, deny: "hob" }],
      ["How do I stay out of trouble?", ["Don't ask after people. Don't go where the carpet is. If heads start to turn, go and sit in a listening box and tell them you've been unkind to a dog; it settles them wonderfully.", "And they never look twice at a habit. There's a chest full of them in the sacristy. I've said nothing, and that'll be two coins."], { needs: early }],
    ], after: { expose: ["It's bedlam. There's been a fight in here, a real one! Over whose fault it was. I had to get a broom. Nobody knew how to stop.", "...I'd not go back. Ask me again in the winter."], keep: ["Quiet, isn't it? Lovely and quiet.", "You've got that look. I've seen it on the last three captains. Sit there, love. That's the corner for it."], seat: ["Your Holiness. The good chair. I've dusted it. ...You used to sit in the other one."] },
  },
  odile: {
    greets: () => ["Come in, come in, mind the polish. Forty-three Hierarchs and I've dusted every one of them. Look as long as you like. People don't, usually."],
    topics: [
      ["Who are they all?", ["The whole line, from Anselin the First to our own dear Ansgar. Each of them chose the next, on their last night, all alone. And do you know, they never once chose badly.", "Ansgar hasn't been hung yet. The painter keeps getting the eyes wrong. He's used to pale ones."]],
      ["Don't they all look rather alike?", ["Do they? *She takes off her spectacles, and polishes them, and puts them on again.* I need new glasses, I expect.", "I've needed new glasses for thirty-one years, dear. Do be careful who you say that to."], { needs: early, gives: "faces", wrong: 10 }],
      ["Where has Tobias gone?", [], { needs: lost("tobias"), wrong: 12, gives: "denied", deny: "tobias" }], ["Where's Hob?", [], { needs: lost("hob"), wrong: 12, deny: "hob" }],
      ["Tell me again how it ended.", ["You'd like it to have gone some other way. So would most people, that's what a gallery is for.", "Sit down. Shut your eyes. It's the morning you came in at the gate, and Tobias has just burnt his thumb..."], { needs: (s) => Boolean(s.last), after: (player) => { Story.again(player); player.moveTo(S.at(96, 46)); Story.tell(player, "It is the morning you came in at the gate. (Your story in Sanctevere begins again. You keep everything you have won.)"); } }],
    ], after: { expose: ["I've put a mirror up at the end of the row. People stand there for a long time."], keep: ["The new one was hung this morning. Such a good likeness. I didn't even need my glasses."], seat: ["We'll need yours, Your Holiness. The painter's asked if you would mind having pale eyes."] },
  },
  isaure: {
    greets: () => ["You've come a long way, and you haven't been sleeping. Don't be surprised, I notice. It's what I'm for. Have you eaten?"],
    topics: [
      ["What does the Almoner do?", ["I feed four hundred, I bury the dead, I find shoes. If somebody's hungry in this city then I haven't done my work, and I always do my work.", "It costs less than you'd think, kindness. You only have to keep very good lists."]],
      ["What is 'going to rest'?", ["When somebody's worn out, or unhappy, or can't stop asking things, we give them a bed and a warm drink and nobody troubles them again.", "It's the gentlest thing we do. I choose them myself, so that I can be sure it's done with love."], { needs: early, gives: "rest", wrong: 12 }],
      ["Has anybody ever come back?", ["*She smiles, and she writes something down, and she goes on smiling while she blots it.* What was your name again?"], { needs: (s) => early(s) && s.clues.includes("rest"), wrong: 22 }],
      ["Where has Tobias gone?", [], { needs: lost("tobias"), wrong: 25, gives: "denied", deny: "tobias" }],
    ], after: { expose: ["They were so happy, all of them, on the way down. I made sure of it. I held their hands. ...I'm going to have to remember every one, aren't I?"], keep: ["I'm so glad that you understand. I had you down on my list, you know. I've crossed you out myself."], seat: ["Good morning, Holiness. I've brought this month's list. You needn't read it. The last one never did, and he slept beautifully."] },
  },
  fennick: {
    greets: () => ["You shouldn't be in here. ...Well, neither should the slugs. Shut the gate after you."],
    topics: [
      ["How long have you worked here?", ["Sixty years, and three Hierarchs. I've carried all three of them down. Light, they were. I've carried heavier wreaths.", "And the next one comes out on the balcony in the morning, and lifts up his hand, so. Same as the last. Same little finger that won't straighten. I prune things. I know when it's the same rose."], { gives: "gardener", needs: early }],
      ["Why haven't you told anybody?", ["I had a brother who told people things."], { needs: (s) => early(s) && s.clues.includes("gardener") }],
      ["I need to get into the crypts.", ["*He looks at you for a good while.* You've seen it too, then. More than one bit of it.", "I do the flowers. Seven bunches, every seventh day, for sixty years, for seven boxes with nobody in them. Here. I'm too old for the stairs.", "It's behind the sacristy, off the choir. Go in there dressed as you are and they'll have you before you've found the light."], { needs: (s, player) => early(s) && !s.key && Story.proof(player) >= Story.ENOUGH, after: (player) => { Story.change(player, { key: true }); Story.tell(player, "Fennick has given you the key to the crypt stair. It is warm from his pocket. (The sacristy lies west of the choir; its vestment chest holds what a Keeper wears)"); } }],
      ["I need to get into the crypts...", ["What for? You've been listening to one person, or none. Come back when you've seen it with your own eyes. More than one bit of it. I'll not send somebody down there on a rumour."], { needs: (s, player) => early(s) && !s.key && s.clues.length > 0 && Story.proof(player) < Story.ENOUGH, wrong: 4 }],
      ["Do the roses always flower?", ["All year. White. There's something in the water, on this side. I've stopped drinking it."]],
    ], after: { expose: ["They want me to plant something red. RED! ...I've ordered six."], keep: ["Seven bunches. Every seventh day. You'll be wanting an eighth, I suppose, for the ones that aren't in boxes."], seat: ["Lift your hand up. ...No. Not him. Good. Whoever you are, you're standing on my lavender."] },
  },
  hob: {
    greets: () => ["EH? OH. Hello. You needn't shout, I'm not deaf. Don't tell anybody. You would not BELIEVE what people say in front of a man who's deaf."],
    topics: [
      ["What do people say?", ["That the Almoner's list goes down the stair on a Friday and comes back up on a Saturday, and it's shorter.", "That there's singing under the choir at night. One voice. Very old song, no words that I know. I've been ringing over it for years, so that nobody else hears."], { needs: early }],
      ["What's the dusty rope for?", ["That's the great bell. Rung once, the day the city was founded. The Book says: 'Let it be rung when the ring is broken, so that all may come and see.' Well! Nobody's going to ring THAT.", "...I oil it, though. Every spring. You never know."], { needs: (s) => s.last !== "expose" }],
      ["Is it true, about Tobias?", ["*He looks over his shoulder, and then he goes on in a great cheerful shout.* CANDLES? NO, NO CANDLES HERE! *And, quietly:* Friday. With the list. He was telling them a joke."], { needs: lost("tobias"), gives: "denied", wrong: 6 }],
    ], after: { expose: ["I RANG IT! Well, you rang it. I held the rope. Did you hear it? DID YOU HEAR IT? I can't hear a thing!"], seat: ["Bells at the usual hours, Your Holiness? ...EH? No. I didn't hear anything."] },
  },
  garrick: {
    greets: () => ["Rings, hinges, horseshoes. If it's a sword you want, see the knights. If it's a lock... everybody wants a lock."],
    topics: [
      ["In a city with no thieves?", ["That's what I said. 'They're not to keep anybody out,' says the Almoner. Twenty-six since the spring. They all go down the hill's inside, not up it."], { needs: early, wrong: 6 }],
      ["Where has Tobias gone?", [], { needs: lost("tobias"), wrong: 15, gives: "denied", deny: "tobias" }], ["Where's Hob?", [], { needs: lost("hob"), wrong: 15, deny: "hob" }],
      ["May I use your fire?", ["That's what it's there for. Furnace, anvil, mind your sleeves."]],
    ], after: { expose: ["I've melted down every lock that I made for them. Come to a fair weight. I'm making a bell."], keep: ["Six more locks. I don't ask any more. I put a little hole in the plate, so that there's some light."], seat: ["Six more locks, Your Holiness? ...Seven. Right."] },
  },
  bettany: {
    greets: () => ["Sh. They're sleeping. They sleep so well here. Were you looking for a bed?"],
    topics: [
      ["Who sleeps here?", ["Whoever the Almoner sends. I plump the pillow and I give them the warm drink, and in the morning the bed's made. I've never seen anybody make it."]],
      ["Where do they go?", ["To their rest! That's what it's called. ...I did ask, once. The next day there was a pillow with my name sewn on it. So I don't, now."], { needs: early, gives: "rest", wrong: 10 }],
      ["Can you see to my wounds?", ["Of course. Sit. There. It's what I thought that I was for."], { after: (player) => Services.heal(player) }],
    ], after: { expose: ["I gave them the drink. I've told everybody that. I wanted somebody to shout at me, and nobody will. ...Let me see that arm."], keep: ["Would you like a bed? No. No, you don't get one, do you? You're one of us."], seat: ["The beds are all made, Your Holiness. I didn't make them."] },
  },
  roswitha: {
    greets: (p) => (Suspicion.level(p) >= Suspicion.FOLLOWED ? ["You're the one they're all writing to me about. Stand up straight. If I were you I'd find a listening box, and quickly. That's not an order. I'm only thinking out loud."] : ["Captain Thorne, Knights of the Ring. The city's open to everybody. The barracks aren't, nor's the garden, nor the Hierarch's house, nor the choir. That's all there is to it."]),
    topics: [
      ["Do you like your work?", ["I keep the peace. I'm the sixtieth captain, and not one of us has ever had to draw a sword on an army. You try finding another city that can say it."], { needs: (s) => s.last !== "expose" }],
      ["What do you do with people you catch?", ["They get a night in a cell and nobody lays a finger on them. We never take so much as a button. That's the rule. That's the first night.", "I don't have the rule for the second night. I've asked for it. In writing."], { needs: early }],
      ["Have you ever refused an order?", ["*She looks at you for a while. Then she takes a small book out of her glove, and holds it so that you could read it if you liked, and looks the other way.*", "It's names, isn't it? I only see it when I write it down. 'Bring the candlemaker.' 'Bring the woman with the shawl.' 'She asked where he was.' ...I don't know who I'd show it to. The person I'd show it to gives me the orders."], { needs: (s, player) => early(s) && Story.proof(player) >= 1, gives: "orders" }],
    ], after: { expose: ["I read it out. My whole book, on the steps, every name. Then I put my sword down, and forty knights put theirs on top of it.", "Three towns have closed their gates to us already. It'll be a hard year. ...It'll be ours."], keep: ["You came up again. I'd hoped... never mind. *She takes the small book out of her glove, and tears out a page, and gives it to you.* You'd better have it. You're the one who knows."], seat: ["*She kneels. It takes her some time.* Your Holiness. The Knights are yours. I'd like it in writing."] },
  },
  ansgar_free: {
    greets: () => ["You're new! Don't kneel, you'll hurt your knees, I always do. Ansgar. I'm supposed to be the Hierarch. Some mornings I even believe it."],
    topics: [
      ["Will you bless me?", ["Gladly. *They lay a warm hand on your head. It is shaking a little.* Go in the light, and come back in it."], { after: (player) => Services.bless(player) }],
      ["What do you believe?", ["That nobody need ever be alone. That there's a ring, and it goes round everybody, and it hasn't once been broken. I've seen what's outside. I was born there; I was hungry there.", "Thirty years I've stood here, and nobody in this city has gone to bed hungry. If it isn't holy, then I don't know what the word's for."]],
      ["Who chose you?", ["The last one, on the last night. It was dark, and he held my wrist. I couldn't see his face. He had such cold hands, and he said 'You will do very well.'", "I've tried to. Sometimes when I pray, below, I feel as if somebody were standing just behind the wall, being pleased with me."], { needs: early }],
      ["People are disappearing.", ["People grow tired, child, and they're given rest. Isaure sees to it. She's a saint, that woman.", "...Who? No, I'm sure I'd have been told. I would have been told. Wouldn't I?"], { needs: early, wrong: 8 }],
    ], after: { expose: ["I washed the feet of everybody who came up out of there. It isn't enough. I'm going to do it again tomorrow.", "Don't call me that any more. It's only Ansgar."], seat: ["Your Holiness. *They are on their knees, scrubbing the step.* I asked for it. It's good to have something that comes clean."] },
  },
};
const who = (key) => ({ id: NPC[`sv_${key}`], name: FOLK[key]?.[0] ?? "" }), keyOf = (id) => Object.keys(FOLK).find((key) => NPC[`sv_${key}`] === id);
const topicsFor = (player, key) => TALK[key].topics.filter(([, , extra]) => Story.meets(player, extra?.needs)).sort((a, b) => Boolean(b[2]?.needs) - Boolean(a[2]?.needs));
const WHY = "You asked something that nobody asks";
function talk({ player, npcId, npc }) {
  const key = keyOf(npcId ?? npc?.getId()); if (!key) return false;
  if (key === "ansgar_free" && Story.of(player).last === "keep") return true;
  const person = TALK[key], last = Story.of(player).last, bye = ["Goodbye.", () => Services.close(player)], says = (lines) => lines.map((text) => (/^\*[^*]*\*$/.test(text) ? ["box", text.slice(1, -1)] : [who(key), text]));
  const option = ([label, lines, { after, gives, wrong, deny } = {}]) => [label.replace(/\.\.\.$/, "."), () => S.say(player, [[ME, label.replace(/\.\.\.$/, ".")], ...says(deny ? [DENY[deny][key]] : lines)], () => { if (gives) Story.learn(player, gives); if (wrong) Suspicion.add(player, wrong, WHY); if (after) { after(player); return; } ask(); })];
  const ask = (from = 0) => {
    const all = topicsFor(player, key); if (all.length <= 4) { S.choose(player, ...all.map(option), bye); return; }
    S.choose(player, ...all.slice(from, from + 3).map(option), ["Something else.", () => ask(from + 3 < all.length ? from + 3 : 0)], bye);
  };
  S.say(player, says((last && person.after[last]) || person.greets(player)), () => ask()); return true;
}

// ---------------------------------------------------------------- everybody else
/** [who, wander, tile] */
const OTHERS = [["c0", 4, [88, 58]], ["c1", 4, [103, 58]], ["c2", 3, [97, 53]], ["c3", 4, [118, 62]], ["c4", 3, [76, 62]], ["c5", 3, [58, 110]], ["c0", 3, [134, 88]], ["c1", 3, [56, 128]], ["c2", 3, [84, 82]], ["c3", 3, [108, 82]], ["c4", 3, [124, 108]], ["c5", 3, [70, 128]], ["c1", 2, [100, 88]],
  ["c6", 3, [95, 42]], ["c7", 3, [112, 41]], ["c6", 2, [120, 40]], ["c7", 1, [93, 106]], ["c6", 1, [98, 113]], ["c7", 2, [108, 122]], ["c6", 3, [92, 86]], ["c7", 2, [152, 104]], ["c4", 1, [77, 54]], ["c5", 2, [75, 77]]];
/** Keepers and knights: [kind, wander, tile, stands at a post and doesn't leave it]. All of them have eyes. */
const WATCH = [["keeper", 3, [93, 110]], ["keeper2", 3, [99, 104]], ["keeper", 1, [84, 134]], ["keeper2", 2, [92, 131]], ["keeper2", 2, [119, 76]], ["keeper", 3, [142, 125]], ["keeper", 2, [111, 105]], ["keeper2", 3, [83, 90]], ["keeper", 3, [112, 132]], ["keeper2", 3, [97, 74]], ["keeper", 2, [82, 122]],
  ["knight", 0, [94, 51], true], ["knight", 0, [98, 51], true], ["knight", 4, [86, 63]], ["knight", 4, [104, 62]], ["knight2", 3, [57, 74]], ["knight", 2, [53, 93]], ["knight2", 2, [51, 87]], ["knight", 5, [58, 112]], ["knight", 5, [135, 96]], ["knight2", 5, [97, 86]], ["knight", 5, [71, 104]], ["knight", 5, [121, 98]], ["knight", 5, [96, 145]], ["knight2", 4, [135, 126]], ["knight", 0, [94, 91], true], ["knight", 0, [98, 91], true]];
const CHATTER = ["Peace to you. Isn't it quiet?", "The soup is very good today. It's always very good.", "I haven't been unhappy since the spring.", "Have you seen the Hierarch? They touched my hand!", "Nobody locks a door here, you know.", "It's always been like this. It's always exactly like this.", "You look tired. Are you tired?"];
const PILGRIMS = ["Eleven weeks on the road, and look at it. LOOK at it.", "I'm going to ask for a blessing for my mother. And then I'm going to sit down.", "They gave me shoes! They were just my size.", "I might stay. They say that you can stay."];
const KEEPERS = ["The ring goes round everybody.", "If anything is troubling you, there's a box for it. There's always somebody listening.", "Walk softly, friend.", "What a lot of questions you must have."], KNIGHTS = ["Move along, please. In your own time.", "Lovely evening.", "The choir's closed. The garden's closed. The rest is yours.", "Peace to you."];
const END = {
  expose: { citizen: ["Did you know? Did YOU know?", "My sister. She's alive! She's thin, she's alive!", "Who's going to make the soup?", "They've closed the road from the north. What do we do?", "I'm so angry. I've never been angry before. It's marvellous."], keeper: ["I listened in the box for nineteen years. I wrote it all down for them.", "I don't know what to do with my hands."], knight: ["We're not guarding anything. We just... still stand here.", "The captain's read out the names. My father was in it."] },
  keep: { citizen: ["Peace to you. Isn't it quiet?", "There was somebody who used to stand here. ...No. No, I don't think so."], keeper: ["The First keeps you.", "You've been excused the box, friend. You know why."], knight: ["We've been told not to see you.", "Pass."] },
  seat: { citizen: ["Your Holiness!", "Bless the baby? Oh, please!", "You look tired, Holiness. ...I didn't mean anything by it."], keeper: ["Holiness.", "The First sends their regards. From below."], knight: ["*kneels*", "Holiness. The city's quiet."] },
};
const kindOf = (id) => { const key = Object.keys(NPC).find((k) => NPC[k] === id)?.replace("sv_", ""); return /^c[67]$/.test(key) ? "pilgrim" : /^c\d$/.test(key) ? "citizen" : /^keeper/.test(key) ? "keeper" : /^knight/.test(key) ? "knight" : null; };
const NAMES = { pilgrim: "Pilgrim", citizen: "Citizen", keeper: "Keeper", knight: "Knight of the Ring" }, FIRST = { pilgrim: PILGRIMS, citizen: CHATTER, keeper: KEEPERS, knight: KNIGHTS };
const wordsFor = (player, kind) => END[Story.of(player).last]?.[kind] ?? FIRST[kind];
function greet({ player, npcId, npc }) {
  const id = npcId ?? npc?.getId(), kind = kindOf(id); if (!kind) return false; const text = S.pick(wordsFor(player, kind));
  S.say(player, [text.startsWith("*") ? ["box", "The knight goes down on one knee, with a noise like a drawer of spoons."] : [{ id, name: NAMES[kind] }, text]], lost("tobias")(Story.of(player)) && kind === "citizen" ? () => S.choose(player, ["Do you know where Tobias is?", () => S.say(player, [[ME, "Do you know where Tobias is?"], [{ id, name: "Citizen" }, S.pick(["Who? ...I've left something on the stove.", "There's no Tobias. There's never been a Tobias. Who told you that there was?", "I don't know that name. I don't know it. Please."])]], () => { Story.learn(player, "denied"); Suspicion.add(player, 15, WHY); })], ["Goodbye.", () => Services.close(player)]) : null); return true;
}

// ---------------------------------------------------------------- who is there, and for whom
const everyone = [], seenBy = {
  tobias: (p) => !Story.gone(p, "tobias"), hob: (p) => !Story.gone(p, "hob"), fennick: (p) => !Story.gone(p, "fennick"), bettany: (p) => !Story.gone(p, "bettany"),
  ansgar_free: (p) => { const s = Story.of(p); return s.last ? s.last !== "keep" : !s.ansgar; }, first_free: (p) => Story.of(p).last === "keep",
};
function add(key, wander, tile) { const npc = S.api().spawnNpc({ id: NPC[`sv_${key}`], ...S.world(...tile), wanderRadius: wander }); if (!npc) return null; if (seenBy[key]) npc.setObserverFilter(seenBy[key]); everyone.push({ key, npc, tile }); return npc; }
function spawn() {
  for (const [key, [, wander, tile]] of Object.entries(FOLK)) add(key, wander, tile); for (const [key, wander, tile] of OTHERS) add(key, wander, tile); add("first_free", 0, [96, 126]);
  for (const tile of [[116, 53], [116, 57]]) add("clerk", 0, tile);
  for (const [key, wander, tile, post] of WATCH) { const npc = add(key, wander, tile); if (npc) { Suspicion.eyes.push({ npc, kind: key.replace("2", ""), home: tile, post, after: null }); if (post) npc.setPositionToFace(S.at(tile[0], tile[1] - 5)); } }
}
/** The First, at the altar in Ansgar's place, for whoever has kept their secret. */
function portrait({ player, npcId, npc }) {
  if ((npcId ?? npc?.getId()) !== NPC.sv_first_free || Story.of(player).last !== "keep") return false; const them = { id: NPC.sv_first_free, name: "The Hierarch" };
  S.say(player, [["box", "Forty-fourth of the line. The people say it's extraordinary, how like the old portraits they are."], [them, "Good morning, my friend. Look at them. Not one of them is afraid of anything."], [them, "You carry it very well. The last one who knew lasted eleven years, and she drank. If it becomes too heavy... you need only say that you're tired."]]); return true;
}
/** Whoever told somebody too much is gone as soon as that player is out of sight. */
function takes(player) { const s = Story.of(player), l = S.local(player.getLocation()); if (l && !s.last && s.clues.includes("candles") && !s.gone.includes("tobias") && Math.hypot(l[0] - 63, l[1] - 57) > 16) Story.vanish(player, "tobias"); }
let clock = 0;
function tick() {
  clock++; if (clock % 5 === 0) for (const p of S.outdoors()) takes(p);
  if (clock % 12 === 0) { const speaker = S.pick(everyone.filter((v) => /^c\d$/.test(v.key))); speaker?.npc.forceChat(S.pick(FIRST[kindOf(speaker.npc.getId())])); }
  if (clock % 9 === 0) for (const p of S.outdoors()) if (Story.of(p).last === "seat" && !S.watching(p)) { const near = everyone.find((v) => /^knight/.test(v.key) && E.apart(v.npc.getLocation(), p.getLocation()) <= 3); if (near) { near.npc.setPositionToFace(p.getLocation()); E.pose(near.npc, "ringknight", "dance"); near.npc.forceChat("Your Holiness."); } }
}
function register(api) {
  for (const [key, [name]] of Object.entries(FOLK)) api.onNpcInteraction(name, { "Talk-to": talk, ...(key === "garrick" || key === "jessamy" ? { Trade: ({ player, npcId, npc }) => { if (keyOf(npcId ?? npc?.getId()) !== key) return false; Services.open(player, key === "garrick" ? "smithy" : "inn"); return true; } } : {}) });
  for (const name of Object.values(NAMES)) api.onNpcInteraction(name, { "Talk-to": greet }); api.onNpcInteraction("The First Hierarch", { "Talk-to": portrait });
}
module.exports = { FOLK, OTHERS, WATCH, TALK, DENY, FIRST, END, everyone, topicsFor, talk, greet, spawn, takes, tick, register, who };

"use strict";

/**
 * The people of Saltmourn: where they stand, and what they say. Everybody starts with the storm. A topic with `needs` only
 * comes up with somebody who has read enough (Truth.Saltmourn), and `gives` is what the answer tells them.
 */
const S = require("./Shared.Saltmourn");
const Services = require("./Services.Saltmourn");
const Tide = require("./Tide.Saltmourn");
const Truth = require("./Truth.Saltmourn");
const { NPC } = S;

const ME = "player";
/** key: [name, wander, ...tiles]. The names are the ones their rows carry. */
const FOLK = {
  maren: ["Maren Holt", 2, [138, 91]], pell: ["Old Pell", 2, [55, 86]], isla: ["Isla Brack", 2, [51, 92]], corwin: ["Father Corwin", 2, [73, 135]], nan_tully: ["Nan Tully", 2, [62, 93]],
  dunstan: ["Dunstan Reeve", 2, [62, 100]], vane_girl: ["Vane girl", 6, [89, 121]], purser: ["The Purser", 0, [46, 102], [50, 102]], bess: ["Bess Tarry", 2, [95, 135]],
  salt_fisher: ["Fisher", 2, [53, 83], [62, 82], [43, 90]], salt_fisherwife: ["Fisher", 2, [46, 92], [59, 89]], dockhand: ["Dockhand", 4, [63, 88], [49, 89], [56, 95]], harpooner: ["Harbour watch", 2, [66, 93], [101, 117], [104, 121]],
  finch: ["Finch", 2, [87, 100]], ship_cat: ["One-eyed cat", 6, [59, 95]], harbour_seal: ["Harbour seal", 3, [45, 80]], salt_gull: ["Herring gull", 7, [48, 91], [57, 86], [64, 95], [61, 83], [88, 118], [140, 90], [43, 73]],
};
const shop = (key) => (player) => Services.open(player, key);
/** key: [greeting, or a function of the player that gives one; topics: [label, lines, { needs, gives, after }]] */
const TALK = {
  maren: [(p) => Truth.knows(p, "osric") ? ["*yawn* I heard it stop. I sat down for one minute. It was Thursday, and now it's Saturday."] : ["You're up late. So am I. What day is it? No, don't tell me."], [
    ["Is this your lighthouse?", ["Mine since my mother. Forty-one steps up, forty-one down, and the lamp must never go out. That's all the job is. One thing."]],
    ["When did you last sleep?", ["Eleven years ago. I closed my eyes for an hour, that night.", "No. That's what I tell people. Pour yourself something, there's a kettle."]],
    ["The Homeward's log says there was no light.", ["...You went down there. Nobody goes down there to READ.", "It's a poor coast. When the weather was bad and a fat ship was late, I put out the lamp, and Osric rang the church bell from the wrong side of the rocks. My mother did it. Everybody ate from it.",
      "That night Dunstan said: a big one, low in the water. So I blew it out.", "It was low in the water because everybody's children were on it. They'd come home a week early. They wanted it to be a surprise.", "My Elias was mate. I've kept it lit since. Every hour of every night. It doesn't help."], { needs: ["log", "desk", "falselight"], gives: "maren" }],
    ["What happened to Osric?", ["He heard them. Voices he knew, in the water, calling to the bell. He could have stopped. He told me once he couldn't stop his hands.", "Then the sea came up to the sound of it and took the church, and the low town, and him. And he's still ringing. Every time he does, somebody up here gets out of bed and walks down the stairs."], { needs: "maren" }],
    ["Osric has stopped.", ["I know. The sea sounds different. It sounds like the sea.", "Did he say anything?"], { needs: "osric", after: (p) => S.choose(p, ["He asked if they got home.", () => answer(p, "maren", ["...What did you tell him?", "No. Keep it. Whatever it was, it was kinder than what we did."])], ["No.", () => answer(p, "maren", ["You're a bad liar. That's all right. We had a whole town of good ones."])]) }]]],
  pell: [["Mind the gap. It's deeper than it looks. One, two... *mutters* ...one, two."], [
    ["Can you take me to Port Sarim?", [], { after: (p) => Services.travel(p, false) }],
    ["Why do you count everybody twice?", ["Once for who gets on. Once for who gets off. Some nights it doesn't come out the same.", "It's always more, not fewer. That's what I don't like about it."]],
    ["Did you see the Homeward go down?", ["It was a storm. Terrible storm.", "I was out in it, in this boat. Didn't ship a drop. Funny, that."]],
    ["There was no wind that night.", ["No. Flat as a plate. I could hear them the whole way across. I had room for six.", "I took six. I've counted them ever since."], { needs: "monument" }]]],
  isla: [["Everything's a bit damp. That's how you know it's real."], [
    ["Show me what you have.", [], { after: shop("finds") }],
    ["Where do you find these?", ["Down there, when the tide's out. You've got a few minutes. When you hear the bell, you climb, even if you've got your hand on a gold one.", "Drowned Stair by the quay, Bell Stair in the middle. Learn where they are before you need them."]],
    ["What lives in the low town?", ["Crabs in anything that'll fit. The crew, still on watch. They don't like it if you take things. I say sorry first, and it helps, a bit.", "Something bigger drags its anchor round the wrecks. I leave him his side of the street."]],
    ["Did you ever find anything from the Homeward?", ["Her stern's still up, out past the church. The log is in a chest, high and dry. I never read it.", "You read it. You look like somebody who reads things."]],
    ["What is that singing?", ["Out on the rock. I put wax in my ears past the bow of the wreck, and I walk AWAY from it. If your feet start going the wrong way, run. Don't stand there and be polite."]]]],
  corwin: [["Welcome to the Chapel of the Upturned Boat. The old church is... under renovation."], [
    ["Why is your chapel a boat?", ["The church was in the low town. We went to it one Sunday and it was full.", "Of water, my child. Mostly."]],
    ["What do you preach?", ["Forgiveness. Every week. You'd be surprised how nobody asks me what for."]],
    ["What did this town do?", ["...I blessed the lantern poles. My predecessor did, and I did. For good catches, we said.", "I say a hundred and twelve names every night. It takes nineteen minutes. Then I hear him ring, and I start again."], { needs: 4 }],
    ["Can Osric be stopped?", ["His handbell is still on the altar, in the drowned church. He'd ring it to call the children in to choir. Ring it, and he'll come to you. He always came.", "When he swings the great bell, run for the gap in the sound. When the water rises, stand on what is dry. And when the bell breaks loose, put a pillar between you and it.", "Don't be cruel about it. He didn't do anything we didn't ask him to."], { needs: "maren" }]]],
  nan_tully: [["Sit, sit. Mind the hooks. Which one are you?"], [
    ["Do you sell nets?", [], { after: shop("tackle") }],
    ["What are you knitting into it?", ["Names. It's only a habit. A knot for each letter. Then if the net goes down there's somebody in it who knows the way back.", "This one's for my grandsons. It's nearly wide enough now."]],
    ["What can I catch here?", ["Net and bait off the first jetty, lobsters and the big ones off the second. Keep your catch in your pack, the gulls here have no shame.", "Clap at them. SHOO. They remember it, for a bit."]],
    ["I saw your grandsons' stone.", ["They were nine and eleven. They'd learned to whistle, at school. I heard them whistle.", "I tell people it was the wind. It wasn't, was it. There wasn't any."], { needs: "graves" }]]],
  dunstan: [["It was a storm. Good morning. Can I help you?"], [
    ["I didn't ask.", ["Nobody ever does, and I always tell them. A storm. Force eleven. It's all in the tables.", "Don't touch the tables."]],
    ["When is the tide out?", [], { after: (p) => { const seconds = Math.round(Tide.wait() * 0.6), said = seconds >= 90 ? `${Math.round(seconds / 60)} minutes` : `${seconds} seconds`; answer(p, "dunstan", [Tide.isLow() ? `It is out now. You have about ${said}. When the bell goes, you climb. I am not filling in another form.` : `The low town opens in about ${said}. By my tables, which are complete.`]); } }],
    ["One page has been cut out of your tables.", ["Mice."], { needs: "desk" }],
    ["Maren told me everything.", ["...I saw her through the glass. I had the glass on her the whole time. Low in the water, I said. Something heavy in the hold.", "Anna had red hair. You can see red hair a long way off, on a clear night. And I still said: put it out.", "It was a storm. Please. It has to have been a storm."], { needs: "maren" }]]],
  vane_girl: [["*hums, on four notes, over and over*"], [
    ["What's that you're humming?", ["It's Papa's. It goes: come IN, come IN. It's for the ships.", "He's teaching me the end. There isn't an end yet."]],
    ["Who are your parents?", ["Papa rings the bell. Mama went to fetch me from the big ship.", "I was ON the big ship. That's the funny part."]],
    ["Aren't you cold?", ["No. Your hands are warm, though. Everybody's are."]],
    ["Your papa has stopped ringing.", ["I know! He came up the stairs. He was all wet. He said we could go in now.", "I'm only waiting for the others. They're slow."], { needs: "osric" }]]],
  purser: [["Deposits on the left, withdrawals on the right. Nothing wet, please."], [
    ["I'd like to use the bank.", [], { after: (p) => Services.bank(p) }],
    ["Why is the bank in a ship?", ["She was the only thing in town that floated and locked. When the water came we simply went up with the money.", "The accounts of the lost are kept open. One of them made a withdrawal in March."]]]],
  bess: [["Dry beds, warm ale, and no questions after ten."], [
    ["What have you got?", [], { after: shop("inn") }],
    ["Why no questions after ten?", ["That's when it rings, usually. I push the dresser in front of the door, and I sing. Badly. It covers it.", "I had a baker, two doors down. Walked right past my window in his nightshirt, smiling."]],
    ["Who's the little girl in the square?", ["What little girl?", "There's no children in Saltmourn, love. Not for eleven years."]],
    ["Who sleeps here?", ["Divers. People who came for the diving and stay for the... no, mostly divers. Nobody books a second week."]]]],
  salt_fisher: [["If it bites, it's food. If it knocks, cut the line."], [
    ["Any luck?", ["Mackerel. Lobster. A boot. A hand, but it let go."]], ["What do you think happened here?", ["Storm. That's what the Harbour says. My father says it too, only he says it to the wall."]]]],
  salt_fisherwife: [["Fresh today! Well. Fresh this week."], [
    ["What's good?", ["Whatever the gulls haven't had. I lost a whole cod on Tuesday, out of my own hand."]], ["Do you go down to the low town?", ["I grew up there. Third door past the lamp. There's a crab in it now, in my mother's teapot."]]]],
  dockhand: [["Can't stop. Crates."], [
    ["What's in the crates?", ["Salt. More salt. Don't ask me why a town by the sea buys salt."]], ["Is it safe at night?", ["Up here, if you stop your ears. The watch ties a rope across the stairs. Every morning it's untied. From this side."]]]],
  harpooner: [["Harbour watch. Low town's at your own risk, and I mean that very exactly."], [
    ["What are you guarding against?", ["Things coming up. That's the job on paper.", "Mostly it's people going down."]],
    ["Any advice for the low town?", ["Two ways up. The Drowned Stair here, the Bell Stair by the square. If the sea gets you first it'll spit you out on one of them, soaked but whole. I don't know why. I think it's sorry."]],
    ["Who camps out on the west cliff?", ["Wreckers. Skulls on their faces. They'd have you think they're strangers.", "I know their boots. I grew up with those boots."]]]],
  finch: [["Psst. You didn't see me, I didn't see you, and that isn't a door."], [
    ["What are you selling?", [], { after: shop("hole") }],
    ["How do you get your goods in?", ["Caves. They go right up under the lighthouse. Mind the eels, they glow, so you've no excuse.", "I'm only here while the water's out. Best locks in the world, the sea."]],
    ["Doesn't the Harbour stop you?", ["Reeve? He'd have to say out loud that there's caves under the light. Then somebody asks what they were for."]]]],
};

/** Opening a shop or moving somebody waits a tick, until the last dialogue page has gone. */
function soon(player, action) {
  const { Task, TaskManager } = S.core();
  TaskManager.submit(new (class extends Task { constructor() { super(1, null, false); } execute() { this.stop(); if (player.isRegistered?.()) action(player); } })());
}
const who = (key) => ({ id: NPC[key], name: FOLK[key][0] });
const answer = (player, key, lines) => S.say(player, lines.map((text) => [who(key), text]));
const keyOf = (npcId) => Object.keys(FOLK).find((key) => NPC[key] === npcId);
const topicsFor = (player, key) => TALK[key][1].filter(([, , extra]) => Truth.meets(player, extra?.needs));
/** The chatbox has room for five lines: with more to ask than that, the rest is behind "Something else.". What they have only just learned to ask comes first. */
function talk({ player, npcId, npc }) {
  const key = keyOf(npcId ?? npc?.getId()); if (!TALK[key]) return false;
  const greeting = TALK[key][0], bye = ["Goodbye.", () => player.getPacketSender().sendInterfaceRemoval()];
  const option = ([label, lines, { after, gives } = {}]) => [label, () => {
    if (!lines.length) { soon(player, after); return; }
    S.say(player, [[ME, label], ...lines.map((text) => [who(key), text])], () => { if (gives) Truth.learn(player, gives); if (after) soon(player, after); else ask(); });
  }];
  const ask = (from = 0) => {
    const all = topicsFor(player, key).sort((a, b) => Boolean(b[2]?.needs) - Boolean(a[2]?.needs));
    if (all.length <= 4) { S.choose(player, ...all.map(option), bye); return; }
    S.choose(player, ...all.slice(from, from + 3).map(option), ["Something else.", () => ask(from + 3 < all.length ? from + 3 : 0)], bye);
  };
  S.say(player, (typeof greeting === "function" ? greeting(player) : greeting).map((text) => [who(key), text]), () => ask());
  return true;
}

const tidal = new Map();
/** Finch comes and goes with the water. */
function onTide(phase) {
  if (phase === "low") finchIn();
  else if (phase === "rise") { const finch = tidal.get("finch"); finch?.forceChat("Shop's shut. Swim or climb."); }
  else if (phase === "high") { S.api().removeNpc(tidal.get("finch")); tidal.delete("finch"); }
}
function finchIn() { if (!tidal.has("finch")) tidal.set("finch", S.api().spawnNpc({ id: NPC.finch, ...S.world(...FOLK.finch[2]), wanderRadius: 1 })); }
function spawn() {
  for (const [key, [, wanderRadius, ...tiles]] of Object.entries(FOLK)) if (key !== "finch" && key !== "salt_gull") for (const [x, y] of tiles) S.api().spawnNpc({ id: NPC[key], ...S.world(x, y), wanderRadius });
  S.api().spawnNpc({ id: NPC.pell, ...Services.TRAVEL.away, wanderRadius: 1 });
  finchIn(); Tide.onChange(onTide);
}
function register(api) {
  const open = (key) => ({ Trade: ({ player }) => { Services.open(player, key); return true; } });
  const extra = { isla: open("finds"), nan_tully: open("tackle"), bess: open("inn"), finch: open("hole"), purser: { Bank: ({ player }) => { Services.bank(player); return true; } }, pell: { Travel: ({ player }) => { Services.travel(player, !Services.here(player)); return true; } } };
  const names = new Map();                                     // two kinds of fisher share a name: one handler finds out which it is
  for (const [key, [name]] of Object.entries(FOLK)) if (TALK[key]) names.set(name, { "Talk-to": talk, ...(extra[key] ?? {}) });
  for (const [name, options] of names) api.onNpcInteraction(name, options);
  api.onNpcRoute((event) => { if (event.npcId === NPC.purser && event.clickType !== 0) { event.range = 2; event.ignoreProjectileClip = true; } });   // over the counter
  api.onNpcInteraction("One-eyed cat", { Stroke: ({ player, npc }) => { npc?.forceChat?.("Mrrp."); player.sendMessage("The cat looks at you with the eye it has, and allows it."); return true; } });
  api.onNpcInteraction("Harbour seal", { Pat: ({ player, npc }) => { npc?.forceChat?.("Hwaaark!"); player.sendMessage("It is like patting a wet sofa. The seal checks your pockets for fish."); return true; } });
}
module.exports = { FOLK, TALK, talk, topicsFor, spawn, register };

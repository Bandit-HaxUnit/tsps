"use strict";

/** The people of Harrowfield: where they stand and what they say. */
const S = require("./Shared.Harrowfield");
const Services = require("./Services.Harrowfield");
const { NPC } = S;

const ME = "player";
/** key: [name, wander, tile, ...more tiles]. The names are the ones their rows carry. */
const FOLK = {
  reeve: ["Reeve Aldith Marrow", 2, [88, 119]], innkeeper: ["Marl Tunstead", 2, [71, 106]], village_smith: ["Ottoline Brand", 2, [74, 89]], harvest_priest: ["Mother Quill", 2, [107, 70]], miller: ["Pask the miller", 2, [58, 109]],
  tithe_keeper: ["Tithe-keeper", 0, [101, 104], [103, 104], [105, 104], [107, 104]], farmer: ["Farmer Hob", 4, [70, 57]], goodwife: ["Tansy Threadgold", 2, [102, 90]], herbwife: ["Sedge Ashdown", 5, [84, 89]], village_child: ["Pip", 7, [90, 95]], fisher: ["Wenna Reedcutter", 2, [108, 45]],
  carter: ["Tam Wayland", 2, [95, 101]], gravedigger: ["Old Sorrel", 3, [112, 73]], hedge_witch_twin: ["Granny Nettle", 2, [134, 71]], skep_keeper_twin: ["Bram Skepwright", 3, [100, 48]], mill_cat: ["Mill cat", 5, [57, 105]],
};

/** What each says: a greeting, then things to ask: [label, lines, what happens after]. */
const shop = (key) => (player) => Services.open(player, key);
const TALK = {
  reeve: [["Welcome to Harrowfield. Wipe your feet, mind the geese, and don't offer anything to anything."], [
    ["What is this place?", ["Forty households, one mill and the best barley between here and the sea.", "We work the fields all summer. In autumn we thank whoever needs thanking. It keeps things quiet."]],
    ["Whoever needs thanking?", ["The Harvest King. You'll have seen the idol in the square. That is what he looks like when he is pleased.", "He sleeps under the Threshing Ring, west of here. Put grain on the stone and he wakes. Once a year we have to. The rest of the year, only fools do."]],
    ["How would a fool beat him?", ["Never stand where he is looking when he lifts that scythe. Get behind him.", "When the ground grows eyes, move. When the crows come, pray against arrows.", "And when he kneels, cut down his straw men before they reach him. They mend him."]],
    ["Where is it safe to walk?", ["The farms, mostly. The hollow wood over the bridge is stranger than it looks, and the barrows are exactly as strange as they look.", "The hills are for people with good boots and no family."]]]],
  innkeeper: [["Come in, sit down, don't touch the goose."], [["What have you got?", [], shop("inn")], ["Heard any rumours?", ["Old Sorrel says the barrow doors open outwards. He says it a lot.", "And something with antlers walks round the Hollow Oak. Tall as this roof. It has never hurt anybody who left it alone."]], ["Why 'The Last Sheaf'?", ["The last sheaf of the harvest is his. You leave it standing. My grandfather didn't.", "It was a different inn, before."]]]],
  village_smith: [["If it's bent, I'll straighten it. If it's straight, give me a minute."], [["What do you sell?", [], shop("smith")], ["May I use your furnace?", ["It's been lit for ninety years, it won't notice one more. Copper, tin, iron and coal are up in the hills. Mind the salamanders.", "They like the heat. They like people less."]], ["Could you make me a scythe?", ["I make the scythes for the harvest. I didn't make HIS. Nobody did.", "But I've heard he drops it, now and then."]]]],
  harvest_priest: [["The sun on you, traveller, and the rain on somebody else."], [["What do you believe in here?", ["Seed, sun, rain and the scythe. In that order. We try not to skip to the end."]], ["Who is the Harvest King?", ["Older than the church. The first farmers were starving, and they promised something in the ground a share.", "It kept its word. So must we."]], ["Could I pray here?", ["That is what the altar is for. The wheat on it is always fresh. I don't change it, and I've stopped asking."]]]],
  miller: [["*cough* Don't mind the dust. The dust is most of the job."], [["How do I make flour?", ["Pick some ripe wheat. Tip the grain in the hopper there, work the controls, and take the flour from the bin with an empty pot.", "Then somebody has to turn it into bread, but that isn't milling, that's cooking."]], ["The sails turn without any wind.", ["They do.", "...", "Was there anything else?"]]]],
  tithe_keeper: [["Name, business and weight, please. In that order."], [["I'd like to use the bank.", [], (player) => bank(player)], ["Why is the bank a barn?", ["It was a barn first. People brought grain and we wrote down whose it was. Then they brought coin.", "Coin takes less sweeping."]]]],
  farmer: [["Rain by Thursday. You can smell it. That or the pig."], [["May I pick your wheat?", ["Take what you can carry, it grows back quick here. Quicker than it ought to.", "Don't take the last of it."]], ["Any trouble on the farm?", ["Rats in the barn as big as the cat. A cockerel that crows at midnight. Boars in the orchard.", "You'd do me a kindness if there were fewer of any of them."]], ["Are the scarecrows moving?", ["No.", "I bring them in at night. That's all. I bring them in, and I count them."]]]],
  goodwife: [["If you're buying, welcome. If you're looking, look with your hands behind your back."], [["Show me what you have.", [], shop("store")], ["What are people talking about?", ["Tam's horse. It walked off, in the middle of the night, towards the wood, dressed for a wedding.", "I sold it the ribbon."]]]],
  herbwife: [["Boots. Mud. I'm only saying."], [["Is it always this pretty here?", ["In autumn. It's been autumn for a while."]], ["What grows in the wood?", ["Mushrooms you mustn't eat, trees you mustn't cut, and Granny Nettle, whom you mustn't cross.", "She's my aunt. Be polite and she'll sell you things."]]]],
  village_child: [["You can't catch me!"], [["What's that you're holding?", ["He's called Osric. I made him. He's going to be a king when he's big."]], ["Aren't you afraid of the scarecrows?", ["No. They're afraid of ME.", "Except the one by the ring."]]]],
  fisher: [["Shh. You'll wake them."], [["Do you sell tackle?", [], shop("fishing")], ["What's biting?", ["Shrimp and anchovy by the jetty with a net. Trout and salmon up the river, if you've feathers and patience.", "There's something under the lily pads too. I throw it a bun on Sundays."]]]],
  carter: [["Mind the wheel. And the other wheel."], [["Can you take me to Lumbridge?", [], (player) => Services.travel(player, false)], ["Where's your horse?", ["Got a better offer."]]]],
  gravedigger: [["Quiet today. I like quiet. It's when it's TOO quiet."], [["Who is buried in the barrows?", ["Kings, by the size of the doors. The village is only here because they are.", "I fill the holes in. Every morning, I fill the holes in."]], ["Any advice?", ["The deserters by the gallows can be killed. The priests take more doing. The oxen will do it to you.", "And if a goblin offers you a skull, check it isn't yours."]]]],
  hedge_witch_twin: [["Come in, dear, you're letting the fog out."], [["What are you selling?", [], shop("witch")], ["The other witches attacked me!", ["Of course they did. You walked over their mushrooms.", "They're my sisters. I'd say sorry for them, but I'm not."]], ["What is the great tree?", ["The Hollow Oak. People tie their wishes to it. The Stag reads them.", "Some of them he grants. You can usually tell by the screaming."]]]],
  skep_keeper_twin: [["*bzz* Slowly. Nice and slowly. They like you."], [["What do they tell you?", ["Weather. Births. Who's been at the honey.", "Yesterday they told me he's awake down there, under the ring. Listening for grain on stone."]], ["Do you ever take the mask off?", ["What mask?"]]]],
};

function bank(player) { const { Bank } = S.core(); if (!Bank.isOpen(player)) player.getBank(player.getCurrentBankTab()).open(); }
/** Opening a shop or moving somebody waits a tick, until the last dialogue page has gone. */
function soon(player, action) {
  const { Task, TaskManager } = S.core();
  TaskManager.submit(new (class extends Task { constructor() { super(1, null, false); } execute() { this.stop(); if (player.isRegistered?.()) action(player); } })());
}
function keyOf(npcId) { return Object.keys(FOLK).find((key) => NPC[key] === npcId); }
function talk({ player, npcId, npc }) {
  const key = keyOf(npcId ?? npc?.getId()), talk_ = TALK[key]; if (!talk_) return false;
  const who = { id: NPC[key], name: FOLK[key][0] }, [greeting, topics] = talk_;
  const ask = () => S.choose(player, ...topics.map(([label, answer, after]) => [label, () => {
    if (!answer.length) { soon(player, after); return; }
    S.say(player, [[ME, label], ...answer.map((text) => [who, text])], after ? () => soon(player, after) : ask);
  }]), ["Goodbye.", () => player.getPacketSender().sendInterfaceRemoval()]);
  S.say(player, greeting.map((text) => [who, text]), ask); return true;
}
function stroke({ player }) { player.sendMessage("The cat allows it."); return true; }

function spawn() {
  for (const [key, [, wanderRadius, ...tiles]] of Object.entries(FOLK)) for (const [x, y] of tiles) S.api().spawnNpc({ id: NPC[key], ...S.world(x, y), wanderRadius });
  S.api().spawnNpc({ id: NPC.carter, ...Services.TRAVEL.away, wanderRadius: 1 });
}
/** Hooks every villager's options by name. */
function register(api) {
  const extra = { innkeeper: { Trade: ({ player }) => { Services.open(player, "inn"); return true; } }, village_smith: { Trade: ({ player }) => { Services.open(player, "smith"); return true; } }, goodwife: { Trade: ({ player }) => { Services.open(player, "store"); return true; } }, fisher: { Trade: ({ player }) => { Services.open(player, "fishing"); return true; } }, hedge_witch_twin: { Trade: ({ player }) => { Services.open(player, "witch"); return true; } },
    tithe_keeper: { Bank: ({ player }) => { bank(player); return true; } }, carter: { Travel: ({ player }) => { const l = player.getLocation(), here = l.getX() < 1200 && l.getY() > 5400; Services.travel(player, !here); return true; } } };
  for (const [key, [name]] of Object.entries(FOLK)) api.onNpcInteraction(name, key === "mill_cat" ? { Stroke: stroke } : { "Talk-to": talk, ...(extra[key] ?? {}) });
}

module.exports = { FOLK, TALK, spawn, register };

"use strict";

/**
 * Errands for the two captains, one at a time, for anybody at all: that is how somebody who is despised comes back. None of them needs a
 * fight with an elf, though there is one for whoever wants it. Each is worth respect, a few coins, and a push on the hill.
 */
const S = require("./Shared.Faelwyn");
const E = require("./Effects.Faelwyn");
const Respect = require("./Respect.Faelwyn");
const Story = require("./Story.Faelwyn");
const War = require("./War.Faelwyn");
const COINS = 995, PAY = 2500, WORTH = 10, PUSH = 5;
const FLOWER = { silver: "Leafsilver", dusk: "Duskbloom flowers" }, LOOKOUT = { silver: ["w1", "the tree south of Argenlas, just inside the south wall of the wood"], dusk: ["e1", "the tree south of Nocthalas"] };
/** kind: [how many, what is asked, how it stands]. */
const KINDS = {
  dead: [2, (side) => `Two of ours are lying out there. Bring them home, to our biers in the Quiet Field. ${side === "silver" ? "Mind their hair." : "Close their eyes, if nobody has."}`, (n, side) => `${n} more of the ${S.SIDES[side]}'s dead to carry to their biers in the Quiet Field`],
  traps: [3, () => "There are snares and stakes in the outskirts that nobody remembers setting. One of ours walked into one. Disarm three. They're along the southern edge, and up in the passes.", (n) => `${n} more traps to disarm, in the outskirts in the south or in the northern passes`],
  beasts: [4, () => "The beasts have been getting at the dead. Moths, lynxes, the walking roots. Drive off four of them. Not the fawns. If you touch a fawn I'll know.", (n) => `${n} more beasts to drive off: moths, lynxes or rootwalkers`],
  flowers: [5, (side) => `For the biers we need ${side === "silver" ? "Leafsilver, the green ones with the white edge" : "Duskbloom, the violet ones"}. Pick five. Don't pull them. PICK them.`, (n, side) => `${n} more ${FLOWER[side]} to pick, on the ${side === "silver" ? "western" : "eastern"} side of the forest`],
  lookout: [1, (side) => `The lookout has been up there since last week, and I've forgotten the password. Climb ${LOOKOUT[side][1]}, stand on the platform, and see if they are still awake.`, (n, side) => `the lookout to visit: climb ${LOOKOUT[side][1]}`],
  blades: [3, (side) => `You want to be of real use? Take three of the ${S.SIDES[S.other(side)]} off the field. They won't forgive you. We shan't mention it.`, (n, side) => `${n} more fighters of the ${S.SIDES[S.other(side)]} to defeat`],
};
const task = (player) => Story.of(player).task;
function offer(player, side) {
  const now = task(player), captain = side === "silver" ? { id: S.NPC.fw_orrivane, name: "Captain Orrivane" } : { id: S.NPC.fw_vespine, name: "Vespine" };
  if (now) { S.say(player, [[captain, now.side === side ? `You have something to do already: ${KINDS[now.kind][2](now.n, side)}.` : "You smell of somebody else's errand. Finish that, or forget it."]], () => S.choose(player, ["I'll get on with it.", () => player.getPacketSender().sendInterfaceRemoval()], ["I'd like to give it up.", () => { player.getPacketSender().sendInterfaceRemoval(); Story.change(player, { task: null }); player.sendMessage("You have given up your errand. Nobody seems surprised."); }])); return; }
  const three = ["dead", ...["traps", "beasts", "flowers", "lookout"].sort(() => Math.random() - .5).slice(0, 2), "blades"], NAMES = { dead: "Carry the dead home.", traps: "Disarm traps.", beasts: "Drive off beasts.", flowers: "Pick flowers.", lookout: "Visit the lookout.", blades: "Fight your enemy." };
  S.choose(player, ...three.map((kind) => [NAMES[kind], () => S.say(player, [[captain, KINDS[kind][1](side)]], () => S.choose(player, ["I'll do it.", () => { player.getPacketSender().sendInterfaceRemoval(); Story.change(player, { task: { side, kind, n: KINDS[kind][0] } }); Story.tell(player, `Your errand: ${KINDS[kind][2](KINDS[kind][0], side)}.`); }], ["Something else.", () => offer(player, side)]))]), ["Never mind.", () => player.getPacketSender().sendInterfaceRemoval()]);
}
/** Something has been done that an errand may have been about. side: whose it was; for "blades" the side that was struck. */
function did(player, kind, side = null) {
  const now = task(player); if (!now || now.kind !== kind || now.n <= 0) return; if (side && (kind === "blades" ? S.other(now.side) : now.side) !== side) return; const n = now.n - 1; Story.change(player, { task: { ...now, n } });
  Story.tell(player, n ? `Your errand: ${KINDS[kind][2](n, now.side)}.` : `That was the last of it. Tell ${now.side === "silver" ? "Captain Orrivane, at the Leaf Gate in the west" : "Vespine, at the Moon Gate in the east"}.`);
}
/** Back at the gate with it done. */
function finish(player, side, captain) {
  const now = task(player); if (!now || now.side !== side || now.n > 0) return false; Story.change(player, { task: null }); player.getInventory().add(new (S.core().Item)(COINS, PAY));
  S.say(player, [[captain, side === "silver" ? S.pick(["Done? Properly? ...Hm. All right. Here. Don't spend it on elves.", "I saw. Not bad, for somebody with a hundred years at most."]) : S.pick(["You came back. How irritating; I had bet against it. Here.", "Neatly done. I'd call you useful, if it weren't for the smell."])]]);
  Respect.add(player, side, WORTH); War.push(side, PUSH); return true;
}
let clock = 0;
function tick() { if (++clock % 3) return; for (const p of S.everybody()) { const now = task(p); if (now?.kind !== "lookout" || now.n <= 0 || p.getLocation().getZ() !== 1) continue; const l = S.local(p.getLocation()), n = S.PLACE.nodes.find((v) => v.name === LOOKOUT[now.side][0]); if (Math.hypot(l[0] - n.x, l[1] - n.y) <= n.r + .5) { p.sendMessage("A voice from the leaves over your head: 'I'm awake! I was resting my eyes. Tell them the password's still \"password\".'"); did(p, "lookout"); } } }
function killed({ npc, npcId, killer }) { if (!killer?.isPlayer?.()) return; const id = npcId ?? npc?.getId(), player = killer.getAsPlayer?.() ?? killer, side = War.sideOf(id); if (side) did(player, "blades", side); else if (["moth", "lynx", "root"].some((k) => S.NPC[`fw_${k}`] === id)) did(player, "beasts"); }
module.exports = { KINDS, WORTH, PAY, LOOKOUT, offer, did, finish, tick, register: (api) => { api.onNpcDeath(killed); } };

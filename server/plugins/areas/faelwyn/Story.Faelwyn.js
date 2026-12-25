"use strict";

/**
 * One player's story in Faelwyn, kept with the player. The two who lead the war were friends, and loved the same person, Sael. Each
 * of them buried Sael. Each found a grave open, or badly made, and believed that the other had done it. The truce for the dead is
 * what is left of a promise they made: whoever falls first, the other carries home. Nobody ever told them.
 */
const S = require("./Shared.Faelwyn");
const KEY = "faelwyn.story", TRUST = 15, HONOUR = 60, AMENDS = 3;
/** What there is to find out. The first two are the two versions of it; the next four are the truth, and it takes all of them. */
const CLUES = {
  silver: "Old Halewin's version: Ithrenn buried Sael in the pass, in their own cloak, and went to tell Maevara. When Ithrenn came back the grave was open and empty. Maevara had dug Sael up, and thrown them away, out of spite.",
  dusk: "Ennoveth's version: Maevara found Sael in a hole in the snow, under a soldier's cloak, like a dog. There was no stone and no name. Ithrenn had left them there and gone. The page about what she did next has been cut out.",
  letter: "In a hollow root there is a letter that was never fetched. 'M. I have put Sael in the pass, in my own cloak, as deep as I could with a sword. Come quickly. I can't do the words without you. I.'",
  note: "Between two books in Nocthalas is the page that was cut out. 'They had left Sael in a ditch. I carried Sael down to the pool in my arms, and it took all night, and I did it properly, by the moon. I never told Ithrenn where. Ithrenn doesn't deserve to know.'",
  grave: "The grave in the pass is empty, and it was dug with a sword, and opened with bare hands. Somebody knelt here for a long time, twice. A cloak lies in it, folded. Nobody folds a cloak out of spite.",
  pool: "At Seren's feet, under the water, there is a small white stone, with a moon on it and one word: SAEL. The statue wasn't made by anybody. It grew here, over the grave.",
  stone: "The two-name stone, in the Quiet Field: ITHRENN and MAEVARA, cut by one hand. 'Whoever falls first, the other carries home.' That is all the truce for the dead has ever been: a promise between two friends.",
  truth: "Both of them buried Sael. Neither of them left anybody. It has all been for nothing, for a thousand years, and you are the only one who knows.",
};
const VERSIONS = ["silver", "dusk"], PROOF = ["letter", "note", "grave", "pool"], ENDS = ["silver", "dusk", "truth"];
/** respect: per side. task: { side, kind, n }. amends: the dead still to be carried home after breaking the truce. beat: who was beaten on the crown, and still has to hear what becomes of it. */
const fresh = () => ({ respect: { silver: 0, dusk: 0 }, clues: [], task: null, amends: 0, beat: null, carried: 0, last: null, ends: { silver: 0, dusk: 0, truth: 0 } });
function of(player) {
  const had = player.getAttribute(KEY); if (had?.ends) return had;
  const made = fresh(); player.setAttribute(KEY, made); return made;
}
const change = (player, more) => { const now = { ...of(player), ...more }; player.setAttribute(KEY, now); return now; };
const knows = (player, clue) => of(player).clues.includes(clue), heard = (player) => VERSIONS.every((clue) => knows(player, clue));
const tell = (player, text) => player.sendMessage(`<col=2a5a4a>${text}</col>`);
function learn(player, clue) {
  if (knows(player, clue)) return false; change(player, { clues: [...of(player).clues, clue] }); tell(player, CLUES[clue]);
  if (VERSIONS.includes(clue) && heard(player)) tell(player, "Both sides tell it, and they can't both be right. The ones who were there are on top of the citadel, killing each other. The elves at its door will let you by now: you have listened to both of them.");
  if (PROOF.includes(clue) && PROOF.every((c) => knows(player, c))) learn(player, "truth"); return true;
}
const ended = (story) => ENDS.some((end) => story.ends[end] > 0);
/** What there is to do, in a line. */
function next(player) {
  const s = of(player), { silver, dusk } = s.respect;
  if (s.amends) return `You broke the truce. Carry ${s.amends} more of the dead to the biers in the Quiet Field, on either side, and both armies will let you be. Nobody will touch you in the field itself.`;
  if (s.beat) return "It is decided on the crown of the citadel, and it hasn't been said yet. Climb up, and talk to them.";
  if (!heard(player)) {
    const [who, where] = !knows(player, "silver") && (knows(player, "dusk") || silver >= dusk) ? ["silver", "Old Halewin, in the long hall of Argenlas, in the west"] : ["dusk", "Loremistress Ennoveth, in the library of Nocthalas, in the east"];
    return s.respect[who] >= TRUST ? `${where}, will tell you how the war began.` : `Nobody here trusts you. The gate of the ${S.SIDES[who]} opens at ${TRUST} respect, and you have ${s.respect[who]}. Carry their dead to the biers in the Quiet Field, or ask the captain at their gate for something to do.`;
  }
  const left = PROOF.filter((c) => !knows(player, c));
  if (left.length) return `You may climb the citadel now, and take a side. Or you may ask who is lying. (What you haven't found: ${left.map((c) => ({ letter: "a letter in a hollow root", note: "the page that was cut out, in the library of Nocthalas", grave: "the grave in the pass, among the peaks in the north", pool: "what Seren is standing on" })[c]).join("; ")})`;
  return "You know what happened. They won't hear you while they can still stand: beat both of them at once, on the crown of the citadel, and then tell them.";
}
/** It begins again from the beginning. What they think of you, and what has been won, stays. */
function again(player) { change(player, { clues: [], task: null, beat: null, last: null }); }
const STEPS = {
  start: (s) => ({ ...fresh(), ends: s.ends }), trusted: (s) => ({ ...fresh(), ends: s.ends, respect: { silver: 30, dusk: 30 } }), citadel: (s) => ({ ...fresh(), ends: s.ends, respect: { silver: 30, dusk: 30 }, clues: [...VERSIONS] }),
  truth: (s) => ({ ...fresh(), ends: s.ends, respect: { silver: 60, dusk: 60 }, clues: Object.keys(CLUES) }), broken: (s) => ({ ...s, amends: AMENDS }), beatsilver: (s) => ({ ...s, clues: [...VERSIONS], beat: "silver" }), beatdusk: (s) => ({ ...s, clues: [...VERSIONS], beat: "dusk" }), beatboth: (s) => ({ ...s, clues: Object.keys(CLUES), beat: "both" }),
};
function command({ player, parts }) {
  const step = STEPS[String(parts?.[1] ?? "").toLowerCase()];
  if (step && player.getRights() !== S.core().PlayerRights.NONE) { player.setAttribute(KEY, step(of(player))); player.sendMessage(`Your story in Faelwyn now stands at '${parts[1]}'.`); }
  tell(player, next(player)); for (const clue of of(player).clues) player.sendMessage(`- ${CLUES[clue]}`); return true;
}
function register(api) { api.persistAttribute(KEY, null); api.registerCommand("faelstory", command, api.core.PlayerRights.NONE, "What you know in Faelwyn, and what to do next"); }
module.exports = { KEY, TRUST, HONOUR, AMENDS, CLUES, VERSIONS, PROOF, ENDS, STEPS, of, change, knows, heard, learn, ended, next, again, tell, register };

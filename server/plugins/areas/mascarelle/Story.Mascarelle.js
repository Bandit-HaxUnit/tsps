"use strict";

/**
 * One player's story in Mascarelle, kept with the player. Death came to the ball a hundred years ago and was tricked into a dance
 * that never ends; four guests could be the one, and which it is differs from player to player. Three papers each say one thing
 * about that guest, and any two of them leave only one name. Then the Count, and what is to become of his music.
 */
const S = require("./Shared.Mascarelle");
const KEY = "mascarelle.story";
/** The four, and what can be seen of them or heard from them. They look the part: forge/library/creatures/maskfolk.py. */
const SUSPECTS = {
  isaura: { name: "Contessa Isaura", hand: "left", flower: "lily", way: "water" },
  bellino: { name: "Bellino", hand: "left", flower: "rose", way: "land" },
  orsello: { name: "Cardinal Orsello", hand: "right", flower: "lily", way: "land" },
  falena: { name: "Madame Falena", hand: "right", flower: "rose", way: "water" },
};
const SAYS = {
  hand: { left: "The guest who shouldn't be here wears one long black glove, on the left hand.", right: "The guest who shouldn't be here wears one long black glove, on the right hand." },
  flower: { lily: "Whoever walked out of the Low Quarter that night was carrying a white lily.", rose: "Whoever walked out of the Low Quarter that night was carrying a black rose." },
  way: { water: "The last guest came to the ball by water.", land: "The last guest came to the ball on foot, over the causeway." },
};
/** What else there is to know: clue: what it told them. */
const CLUES = {
  ball: "The ball has lasted a hundred years, and nobody in the city can leave it.",
  gate: "When the plague came, the rich locked the poor quarter from the outside, and danced.",
  nobody: "Nobody in Mascarelle can die. It isn't a mercy.",
  corvane: "Doctor Corvane stayed with the sick. Death came to the ball as a guest, and hasn't been let off the floor.",
  count: "Count Valcorin asked Death for one dance, and never let the music end.",
};
const PROOFS = Object.keys(SAYS), ROOMS = ["mask", "mirror", "smoke", "dance", "bells", "lab"];
const fresh = () => ({ death: S.pick(Object.keys(SUSPECTS)), riddle: S.random(0, 3), clues: [], doors: [], key: false, corvane: false, accused: false, count: false, ends: { stop: 0, play: 0 } });
function of(player) {
  const had = player.getAttribute(KEY); if (had?.death) return had;
  const made = fresh(); player.setAttribute(KEY, made); return made;
}
const change = (player, more) => { const now = { ...of(player), ...more }; player.setAttribute(KEY, now); return now; };
const knows = (player, clue) => of(player).clues.includes(clue);
const proofs = (player) => PROOFS.filter((clue) => knows(player, clue));
/** What a paper says about this player's Death. */
const proof = (player, clue) => SAYS[clue][SUSPECTS[of(player).death][clue]];
/** needs: a clue, a list of clues, or a question about the player's story. */
const meets = (player, needs) => needs === undefined || (typeof needs === "function" ? Boolean(needs(of(player), player)) : [].concat(needs).every((clue) => knows(player, clue)));
const tell = (player, text) => player.sendMessage(`<col=7a1f1f>${text}</col>`);
function learn(player, clue) {
  if (knows(player, clue)) return false;
  change(player, { clues: [...of(player).clues, clue] }); tell(player, SAYS[clue] ? proof(player, clue) : CLUES[clue]); return true;
}
const opened = (player, room) => of(player).doors.includes(room);
function open(player, room) { if (opened(player, room)) return false; change(player, { doors: [...of(player).doors, room] }); return true; }
/** Who it could still be, from the papers they have read. */
const left = (player) => Object.keys(SUSPECTS).filter((who) => proofs(player).every((clue) => SUSPECTS[who][clue] === SUSPECTS[of(player).death][clue]));
const ended = (story) => story.ends.stop + story.ends.play > 0;
/** What there is to do, in a line. */
function next(player) {
  const s = of(player);
  if (s.count) return "The Count is beaten. The great orchestrion in the ballroom is still turning. It is up to you.";
  if (s.accused) return "Death can't leave while the music plays. Go up to the ballroom and see Count Valcorin.";
  if (s.corvane) return proofs(player).length < 2 ? "One of the guests is Death. Find out how they came, which hand is gloved and what flower they brought: a guest book, a portrait, a plague ledger." : `Ask Death for the last dance. It could be ${left(player).map((who) => SUSPECTS[who].name).join(" or ")}.`;
  if (s.key) return "Doctor Corvane is somewhere at the end of the Low Quarter, behind the plague gate in the north-east.";
  if (!knows(player, "ball")) return "Nonna Perla, at the landing, is the only one here without a mask.";
  return "Sister Agnese, by the chapel in the east, has the key to the plague gate.";
}
/** The last night, once more from where the guests are asked: another guest is Death, and it may end the other way. */
function again(player) { const s = of(player); change(player, { death: S.pick(Object.keys(SUSPECTS).filter((who) => who !== s.death)), clues: s.clues.filter((clue) => !SAYS[clue]), accused: false, count: false }); }
const STEPS = { start: () => fresh(), low: (s) => ({ ...s, clues: ["ball", "gate", "nobody"], key: true }), corvane: (s) => ({ ...s, key: true, doors: ROOMS }), accuse: (s) => ({ ...s, key: true, doors: ROOMS, corvane: true, accused: false, count: false, clues: [...new Set([...s.clues, "corvane", ...PROOFS])] }), count: (s) => ({ ...s, key: true, doors: ROOMS, corvane: true, accused: true, count: false }), choice: (s) => ({ ...s, key: true, doors: ROOMS, corvane: true, accused: true, count: true }) };
function command({ player, parts }) {
  const step = STEPS[String(parts?.[1] ?? "").toLowerCase()];
  if (step && player.getRights() !== S.core().PlayerRights.NONE) { player.setAttribute(KEY, step(of(player))); player.sendMessage(`Your story in Mascarelle now stands at '${parts[1]}'.`); }
  tell(player, next(player)); const s = of(player);
  for (const clue of s.clues) player.sendMessage(`- ${SAYS[clue] ? proof(player, clue) : CLUES[clue]}`);
  return true;
}
function register(api) { api.persistAttribute(KEY, null); api.registerCommand("maskstory", command, api.core.PlayerRights.NONE, "What you know in Mascarelle, and what to do next"); }
module.exports = { KEY, SUSPECTS, SAYS, CLUES, PROOFS, ROOMS, STEPS, of, change, knows, proofs, proof, meets, learn, opened, open, left, ended, next, again, tell, register };

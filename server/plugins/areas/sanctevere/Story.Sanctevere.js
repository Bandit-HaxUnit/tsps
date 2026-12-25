"use strict";

/**
 * One player's story in Sanctevere, kept with the player. Forty-three Hierarchs have ruled the city, and all of them were one: the
 * First, who never died. People who ask are taken below and used up to keep it so. Whoever has proof enough can get under the
 * cathedral, face Hierarch Ansgar, who truly doesn't know, and then the First; and then has to say what becomes of the peace.
 */
const S = require("./Shared.Sanctevere");
const KEY = "sanctevere.story";
/** What there is to find out: clue: what it told them. The first eight are proof, and three of those will do. */
const CLUES = {
  candles: "Tobias the candlemaker sends seven hundred candles a year down to the crypts. He says the dead don't use that many.",
  denied: "Tobias is gone. His house is empty, and everybody you ask says there never was a candlemaker.",
  faces: "The portraits of the Hierarchs. Two thousand years, and it is one face, with the same pale eyes.",
  roll: "The Roll of Hierarchs: every one of them died in their sleep on the same night of the year, and every one was measured for the same robe.",
  rest: "People who 'go to rest' go into the House of Rest by the front door. There is no list of anybody who came out.",
  gardener: "Old Fennick has buried three Hierarchs. 'Light, they were. I've carried heavier wreaths.'",
  hand: "The arm of the Hierarch's seat is worn down in one place, by one hand, over two thousand years.",
  orders: "Captain Roswitha has written down every order she was ever given. Most of them are the names of people who asked where somebody was.",
  tombs: "The tombs of the Hierarchs are solid stone. There was never room in them for anybody.",
  cells: "Tobias is alive, in the cells. The others who were there before him went through the iron door, one at a time.",
  works: "Under the cathedral people are laid down on padded tables, and what comes out of them is kept in glass. It is done very gently.",
  masks: "In the laboratory stand a hundred wax faces. They are all the same face.",
  ledger: "The great ledger: two thousand years of names, a few every month. Beside each one stands how many days it was worth.",
  truth: "Hierarch Ansgar didn't know. They have ruled in good faith for thirty years, for somebody who was standing behind the wall.",
};
const PROOF = ["candles", "denied", "faces", "roll", "rest", "gardener", "hand", "orders"], ENOUGH = 3, ROOMS = ["crypts", "bones", "cells", "works", "laboratory"], ENDS = ["expose", "keep", "seat"];
/** gone: who has disappeared for this player. taken: who has since the player took the seat. */
const fresh = () => ({ clues: [], doors: [], gone: [], taken: [], key: false, tomb: false, ansgar: false, first: false, ends: { expose: 0, keep: 0, seat: 0 }, last: null, tithe: 0 });
function of(player) {
  const had = player.getAttribute(KEY); if (had?.ends) return had;
  const made = fresh(); player.setAttribute(KEY, made); return made;
}
const change = (player, more) => { const now = { ...of(player), ...more }; player.setAttribute(KEY, now); return now; };
const knows = (player, clue) => of(player).clues.includes(clue), proof = (player) => PROOF.filter((clue) => knows(player, clue)).length;
/** needs: a clue, a list of clues, or a question about the player's story. */
const meets = (player, needs) => needs === undefined || (typeof needs === "function" ? Boolean(needs(of(player), player)) : [].concat(needs).every((clue) => knows(player, clue)));
const tell = (player, text) => player.sendMessage(`<col=7a5a10>${text}</col>`);
function learn(player, clue) {
  if (knows(player, clue)) return false; change(player, { clues: [...of(player).clues, clue] }); tell(player, CLUES[clue]);
  if (PROOF.includes(clue) && proof(player) === ENOUGH && !of(player).key) tell(player, "That is enough to be sure that something is under the cathedral. Somebody must have a key: somebody who has been carrying flowers down there for sixty years."); return true;
}
const opened = (player, room) => of(player).doors.includes(room);
function open(player, room) { if (opened(player, room)) return false; change(player, { doors: [...of(player).doors, room] }); return true; }
const gone = (player, who) => of(player).gone.includes(who) || of(player).taken.includes(who);
function vanish(player, who) { if (!of(player).gone.includes(who)) change(player, { gone: [...of(player).gone, who] }); }
const ended = (story) => ENDS.reduce((n, end) => n + story.ends[end], 0) > 0;
/** What there is to do, in a line. */
function next(player) {
  const s = of(player);
  if (s.first) return "The First lies on the floor of the hall, and is waiting to hear what you will do. Go down to them.";
  if (s.ansgar) return "Ansgar has opened the way behind the altar of the chapel. The First Hierarch is at the bottom of it.";
  if (s.last && !s.clues.length) return "It has ended. Keeper Odile, in the gallery of portraits, will tell it to you again if you would like it to end some other way.";
  if (opened(player, "laboratory")) return "Hierarch Ansgar prays in the chapel behind the last door of the undercroft. They don't know what they are praying next to. The box on the left in the cathedral goes straight down.";
  if (s.key || s.doors.length) return "The crypt stair is in the sacristy, west of the choir. The clergy go in and out of there; nobody else does, unless they are dressed like it.";
  if (proof(player) >= ENOUGH) return "Old Fennick, in the Hierarch's garden, has carried flowers down to the crypts for sixty years. He must have a key.";
  if (s.clues.length) return `You have ${proof(player)} of the ${ENOUGH} proofs you would need. Look at the portraits in the gallery, at the Roll in the archive, at the Hierarch's seat; and talk to people who have been here for long enough. Mind who is listening.`;
  return "Tobias the candlemaker lives west of the market. He talks to everybody.";
}
/** It begins again from the beginning; what has been won stays won. */
function again(player) { const s = of(player); change(player, { ...fresh(), ends: s.ends, tithe: s.tithe }); }
const all = Object.keys(CLUES);
const STEPS = { start: () => fresh(), proof: (s) => ({ ...fresh(), ends: s.ends, clues: ["candles", "denied", "faces"], gone: ["tobias"] }), under: (s) => ({ ...fresh(), ends: s.ends, clues: PROOF, gone: ["tobias"], key: true }), ansgar: (s) => ({ ...fresh(), ends: s.ends, clues: all.filter((c) => c !== "truth"), doors: ROOMS, gone: ["tobias", "hob"], key: true }), first: (s) => ({ ...fresh(), ends: s.ends, clues: all, doors: ROOMS, gone: ["tobias", "hob"], key: true, ansgar: true }), choice: (s) => ({ ...fresh(), ends: s.ends, clues: all, doors: ROOMS, gone: ["tobias", "hob"], key: true, ansgar: true, first: true }) };
function command({ player, parts }) {
  const step = STEPS[String(parts?.[1] ?? "").toLowerCase()];
  if (step && player.getRights() !== S.core().PlayerRights.NONE) { player.setAttribute(KEY, step(of(player))); player.sendMessage(`Your story in Sanctevere now stands at '${parts[1]}'.`); }
  tell(player, next(player)); for (const clue of of(player).clues) player.sendMessage(`- ${CLUES[clue]}`); return true;
}
function register(api) { api.persistAttribute(KEY, null); api.registerCommand("sanctstory", command, api.core.PlayerRights.NONE, "What you know in Sanctevere, and what to do next"); }
module.exports = { KEY, CLUES, PROOF, ENOUGH, ROOMS, ENDS, STEPS, of, change, knows, proof, meets, learn, opened, open, gone, vanish, ended, next, again, tell, register };

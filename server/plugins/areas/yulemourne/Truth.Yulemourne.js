"use strict";

/**
 * What a player has pieced together about the list. Everybody in Yulemourne says the old man writes it; papers, stones and beds
 * say something else, and people talk differently to somebody who has read them. Kept with the player.
 */
const S = require("./Shared.Yulemourne");
const KEY = "yulemourne.truth";
/** clue: what it told them. */
const CLUES = {
  giver: "Forty years ago Yulemourne was starving, and something came down the mountain with food.",
  board: "The list of names is new every night, and every night the handwriting is different.",
  graves: "Nobody has been buried here for forty years. They are 'away for Christmas'.",
  desk: "The mayor keeps the old lists. The names are written by the neighbours.",
  toys: "There are names sewn into the toys. They are the names on the lists.",
  letter: "People have climbed the mountain to ask for somebody back.",
  bed: "Pip has been practising how to write one word: Pip.",
  edda: "Edda Linde wrote her own husband's name. Everybody here has written one.",
  pip: "Nobody would write a name tonight. So Pip did.",
  yule: "Old Father Yule kept his side of the bargain. Now nobody has to keep theirs.",
};
const known = (player) => { const list = player.getAttribute(KEY); return Array.isArray(list) ? list : []; };
const knows = (player, clue) => known(player).includes(clue);
/** needs: a clue, a number of clues, or a list of them that must all be known. */
const meets = (player, needs) => needs === undefined || (typeof needs === "number" ? known(player).length >= needs : [].concat(needs).every((clue) => knows(player, clue)));
function learn(player, clue) {
  if (knows(player, clue)) return false;
  const now = [...known(player), clue];
  player.setAttribute(KEY, now);
  player.sendMessage(`<col=7a1f1f>${CLUES[clue]}</col> (${now.length} of ${Object.keys(CLUES).length})`);
  return true;
}
const register = (api) => api.persistAttribute(KEY, []);
module.exports = { KEY, CLUES, known, knows, meets, learn, register };

"use strict";

/**
 * What a player has pieced together about the night of the Homeward. The town tells everybody it was a storm; stones, papers and
 * a drowned ship say something else, and people talk differently to somebody who has read them. Kept with the player.
 */
const S = require("./Shared.Saltmourn");
const KEY = "saltmourn.truth";
/** clue: what it told them. */
const CLUES = {
  monument: "A hundred and twelve people drowned in one night, all on one ship: the Homeward.",
  desk: "The harbour master cut one night out of the tide tables.",
  graves: "The people of the Homeward were not strangers. They were from here.",
  falselight: "Somebody on this coast hangs up false lights to bring ships onto the rocks.",
  loot: "The wreckers keep children's shoes.",
  log: "The Homeward steered by the church bell. The lighthouse was dark.",
  maren: "Maren Holt put out the light. The whole town was in it.",
  osric: "Osric has stopped ringing.",
};
const known = (player) => { const list = player.getAttribute(KEY); return Array.isArray(list) ? list : []; };
const knows = (player, clue) => known(player).includes(clue);
/** needs: a clue, a number of clues, or a list of them that must all be known. */
const meets = (player, needs) => needs === undefined || (typeof needs === "number" ? known(player).length >= needs : [].concat(needs).every((clue) => knows(player, clue)));
function learn(player, clue) {
  if (knows(player, clue)) return false;
  const now = [...known(player), clue];
  player.setAttribute(KEY, now);
  player.sendMessage(`<col=2f6f78>${CLUES[clue]}</col> (${now.length} of ${Object.keys(CLUES).length})`);
  return true;
}
const register = (api) => api.persistAttribute(KEY, []);
module.exports = { KEY, CLUES, known, knows, meets, learn, register };

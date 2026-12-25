"use strict";

/** The air over Faelwyn: pale mornings under the leaves, violet in the east, a white stillness for the truce, and Seren's rain. */
const S = require("./Shared.Faelwyn");

const MOODS = {
  wood: { sky: 0xb4ccc8, fog: [30, 78], view: 80, tint: [22, 40, 14], weather: "Clear" },
  silver: { sky: 0xa8ccb8, fog: [30, 78], view: 80, tint: [22, 60, 14], weather: "Clear" },
  dusk: { sky: 0xb0a4cc, fog: [28, 74], view: 78, tint: [49, 60, 18], weather: "Clear" },
  peaks: { sky: 0xc4d0dc, fog: [22, 70], view: 76, tint: [38, 30, 12], weather: "Clear" },
  crown: { sky: 0xd0d4e4, fog: [40, 88], view: 90, tint: [40, 20, 6], weather: "Clear" },
  storm: { sky: 0x5c5a78, fog: [30, 80], view: 88, tint: [46, 50, 26], weather: "Clear" },
  truce: { sky: 0xe4e0d4, fog: [16, 60], view: 66, tint: [10, 60, 14], weather: "Clear" },
  rain: { sky: 0x8c9ca8, fog: [18, 58], view: 62, tint: [38, 40, 22], weather: "Rain" },
  hunted: { sky: 0x8c5048, fog: [18, 56], view: 60, tint: [0, 60, 24], weather: "Clear" },
  none: { off: true },
};
/** The war, the truce and the fights may say how it is; each answers null for no opinion. The first that has one is heard. */
const voices = [], setVoice = (answer) => { voices.push(answer); };
const given = new WeakMap();
/** How it looks where a player is: a key of MOODS. */
function moodOf(player) {
  const l = player.getLocation(), at = S.local(l); if (!at) return "none";
  for (const voice of voices) { const mood = voice(player, at); if (mood) return mood; }
  if (S.onCrown(l)) return "crown";
  return at[1] > 138 ? "peaks" : at[0] < 72 ? "silver" : at[0] > 120 ? "dusk" : "wood";
}
const send = (player, mood) => player.getSession?.()?.sendClientPacket?.(S.core().encodePluginMessage("mood", MOODS[mood]));
function tick() {
  for (const player of S.present()) {
    const mood = moodOf(player);
    if ((given.get(player) ?? "none") === mood) continue;
    given.set(player, mood); send(player, mood);
  }
}
module.exports = { MOODS, moodOf, setVoice, tick };

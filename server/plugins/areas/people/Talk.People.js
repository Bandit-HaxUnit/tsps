"use strict";

/**
 * Conversation out loud, for every custom area: a page of a dialogue is spoken when there is a recording of it, and silent otherwise.
 * A recording is named after who says it and its words (nameOf), so changed words never say the old ones. They are made once, by
 * forge/harrowfield/voice.py --area people --talk, from what forge/people/talk.cjs lists. The player has two voices, one for each body.
 */
const crypto = require("crypto"), path = require("path");
const Voice = require("../tour/Voice.Tour");

const FOLDER = path.join(__dirname, "talk"), PLAYER = { a: "pm", b: "pf" };
/** Who has a voice: the NPC's number -> the beginning of the names of their recordings. */
const SPEAKERS = { harrowfield: ["reeve"], saltmourn: ["maren"], yulemourne: ["yf_mayor"], mascarelle: ["m_isaura"], asterfell: ["st_tam"], sanctevere: ["sv_odile"], faelwyn: ["fw_orrivane", "fw_vespine"] };
const voices = new Map(Object.entries(SPEAKERS).flatMap(([area, keys]) => { const { npcs } = require(`../${area}/ids.json`); return keys.map((key) => [npcs[key], key]); }));
const nameOf = (who, text) => `${who}-${crypto.createHash("sha1").update(text).digest("hex").slice(0, 10)}`;
const ownVoice = (player) => (player.getAppearance?.()?.isMale?.() === false ? PLAYER.b : PLAYER.a);
const voiceOf = (player, who) => (who === "player" ? ownVoice(player) : voices.get(who?.id));
/** Whose voice belongs to a chatbox, and is cut off when that is closed. */
const talking = new Set();
const hush = (player) => { if (talking.delete(player)) Voice.stop(player); };

/** The dialogues of `said` ([who, text] pages), made by lineOf(index, who, text), each saying its recording when it is shown. */
function voiced(player, said, lineOf) {
  const partner = said.some(([who]) => voices.has(who?.id)) || talking.has(player), names = said.map(([who, text]) => { const voice = partner ? voiceOf(player, who) : undefined; return voice && nameOf(voice, text); });
  if (partner) Voice.load(player, names.filter(Boolean)); let shown = -1;
  return said.map(([who, text], index) => {
    const line = lineOf(index, who, text), send = line.send.bind(line);
    line.send = (to) => { send(to); if (shown === index) return; shown = index; if (!names[index]) { hush(to); return; } talking.add(to); Voice.play(to, names[index]); };   // a redrawn chatbox doesn't say it again
    return line;
  });
}
/** Whoever walks away in the middle of a sentence doesn't hear the rest. */
function tick() { for (const player of [...talking]) if (player.isRegistered?.() === false) talking.delete(player); else if (!player.getDialogueManager().isActive()) hush(player); }
const start = () => Voice.add(FOLDER);

module.exports = { FOLDER, SPEAKERS, PLAYER, nameOf, ownVoice, voices, voiced, hush, tick, start };

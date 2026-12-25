"use strict";

/**
 * Conversation out loud: each page of the Lamplighter's and the player's own words has a recording in talk/, made once by
 * forge/harrowfield/voice.py --area lampholm --talk. A recording is named after its words, so changed words are silent until they
 * are recorded and never say the old ones. The player has two voices, one for each body type.
 */
const crypto = require("crypto"), path = require("path");
const S = require("./Shared.Lampholm");
const { pages } = require("../faelwyn/Shared.Faelwyn");
const Voice = require("../tour/Voice.Tour");

const KEEPER = "lk", PLAYER = { a: "lm", b: "lf" }, HEAD = 588;
const nameOf = (who, text) => `${who}-${crypto.createHash("sha1").update(text).digest("hex").slice(0, 10)}`;
const ownVoice = (player) => (player.getAppearance().isMale() ? PLAYER.a : PLAYER.b);
const voiceOf = (player, who) => (who === "player" ? ownVoice(player) : KEEPER);
/** Whose voice belongs to a chatbox, and is cut off when that is closed. */
const talking = new Map();
const hush = (player) => { if (talking.delete(player)) Voice.stop(player); };

/** Like Shared's say, with a voice: [who, text] lines, then `then`. who: "player" or { id, name }. */
function say(player, lines, then = null) {
  const { DialogueChainBuilder, ActionDialogue, NpcDialogue, PlayerDialogue } = S.core(), builder = new DialogueChainBuilder(), said = lines.flatMap(pages), names = said.map(([who, text]) => nameOf(voiceOf(player, who), text));
  Voice.load(player, names); let shown = -1;
  said.forEach(([who, text], k) => {
    const line = who === "player" ? new PlayerDialogue(k, text, HEAD) : new NpcDialogue(k, who.id, text, who.name, HEAD), send = line.send.bind(line);
    line.send = (to) => { send(to); if (shown === k) return; shown = k; talking.set(to, true); Voice.play(to, names[k]); };   // a redrawn chatbox doesn't say it again
    builder.add(line);
  });
  if (then) builder.add(new ActionDialogue(said.length, { execute: () => { hush(player); player.getPacketSender().sendInterfaceRemoval(); then(); } }));
  player.getDialogueManager().startDialogues(builder);
}
/** An answer that is only picked, with no page of its own. */
const pick = (player, text) => { talking.delete(player); Voice.play(player, nameOf(ownVoice(player), text)); };
/** Whoever walks away in the middle of a sentence doesn't hear the rest. */
function tick() { for (const player of [...talking.keys()]) if (player.isRegistered?.() === false) talking.delete(player); else if (!player.getDialogueManager().isActive()) hush(player); }

/** Everything there is to record: { name: [who, words] }. */
function script({ keeper, player }) {
  const out = {}; for (const [who, texts] of [[KEEPER, keeper], [PLAYER.a, player], [PLAYER.b, player]]) for (const text of texts) for (const [, page] of pages([who, text])) out[nameOf(who, page)] = [who, page]; return out;
}
module.exports = { FOLDER: path.join(__dirname, "talk"), nameOf, say, pick, tick, script, start: () => Voice.add(path.join(__dirname, "talk")) };

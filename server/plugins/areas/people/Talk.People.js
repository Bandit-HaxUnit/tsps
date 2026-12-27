"use strict";

/**
 * Conversation out loud, for every custom area: a page of a dialogue is spoken when there is a recording of it, and silent otherwise.
 * A recording is named after who says it and its words (nameOf), so changed words never say the old ones. They are made once, by
 * forge/harrowfield/voice.py --area people --talk, from what forge/people/talk.cjs lists. The player has two voices, one for each body.
 */
const crypto = require("crypto"), path = require("path");
const Voice = require("../tour/Voice.Tour");

const FOLDER = path.join(__dirname, "talk"), PLAYER = { a: "pm", b: "pf" };
/** Who has a voice: area -> the beginnings of the names of their recordings, which are the NPCs' own keys; or { voice: [NPCs who share it] } for a crowd. */
const SPEAKERS = {
  harrowfield: ["reeve", "innkeeper", "village_smith", "harvest_priest", "miller", "tithe_keeper", "farmer", "goodwife", "herbwife", "village_child", "fisher", "carter", "gravedigger", "hedge_witch_twin", "skep_keeper_twin"],
  saltmourn: ["maren", "pell", "isla", "corwin", "nan_tully", "dunstan", "vane_girl", "purser", "bess", "salt_fisher", "salt_fisherwife", "dockhand", "harpooner", "finch"],
  yulemourne: ["yf_mayor", "yf_toymaker", "yf_baker", "yf_innkeeper", "yf_priest", "yf_stablehand", "yf_widow", "yf_child", "yf_watch_old", "yf_watch_young", { yf_carol_f: ["yf_carol_lamp", "yf_carol_bell"], yf_carol_m: ["yf_carol_book"] }],
  mascarelle: ["m_perla", "m_ottone", "m_ginevra", "m_agnese", "m_isaura", "m_bellino", "m_orsello", "m_falena", "m_corvane", "m_death", "m_gondolier", { m_guest_m: ["m_guest_red", "m_guest_bauta"], m_guest_f: ["m_guest_teal", "m_guest_cat"] }],
  asterfell: ["st_tam", "st_rosa", "st_wenna", "st_corin", "st_hesper", "st_ysolde", "st_pim", "st_harl", "st_aldith", "st_oriel", { st_folk_m: ["st_v0", "st_v2", "st_v5"], st_folk_f: ["st_v1", "st_v3", "st_v4"] }],
  sanctevere: ["sv_tobias", "sv_wren", "sv_jessamy", "sv_odile", "sv_isaure", "sv_fennick", "sv_hob", "sv_garrick", "sv_bettany", "sv_roswitha", "sv_ansgar", "sv_azrekhan", "sv_first",
    { sv_citizen_m: ["sv_c0", "sv_c2", "sv_c5", "sv_c7"], sv_citizen_f: ["sv_c1", "sv_c3", "sv_c4", "sv_c6"], sv_keeper_f: ["sv_keeper"], sv_keeper_m: ["sv_keeper2"], sv_knight: ["sv_knight", "sv_knight2"] }],
  faelwyn: ["fw_pell", "fw_aspen", "fw_orrivane", "fw_vespine", "fw_tessaly", "fw_quillon", "fw_halewin", "fw_ennoveth", "fw_mender", "fw_keeper", "fw_ithrenn", "fw_maevara", { fw_silver: ["fw_restsilver", "fw_restbow"], fw_dusk: ["fw_restdusk", "fw_restnight"] }],
  gildedclaw: [...["pip", "dunstan", "celestine", "fizzwick", "biscuit", "marlow", "vermeil", "guard", "guard2", "captain", "dealer", "dealer2", "waiter", "teller", "prizes", "cook", "piano", "noodle", "noodler", "hotel", "hatter", "grocer", "lamp"].map((key) => `gc_${key}`), { gc_guest_m: ["gc_guest0", "gc_guest2", "gc_guest4"], gc_guest_f: ["gc_guest1", "gc_guest3", "gc_guest5"] }],
};
/** The same person in another state: at midnight, standing still, off guard. */
const STATES = ["", "_hollow", "_still", "_free"];
const voices = new Map();
for (const [area, all] of Object.entries(SPEAKERS)) {
  const { npcs } = require(`../${area}/ids.json`), shared = all.flatMap((one) => (typeof one === "string" ? [[one, [one]]] : Object.entries(one)));
  for (const [voice, keys] of shared) for (const key of keys) for (const state of STATES) if (npcs[key + state] !== undefined) voices.set(npcs[key + state], voice);
}
/** Text with something in it that changes (a clock, a needle, what is in a bowl) is spoken in general, by one recording. */
const VARIES = [
  [/^\d+ bags? in .* Your share is [\d,]+ chips\.$/, "That's the last of the bags, counted twice. Your share is waiting for you."], [/^You have [\d,]+ chips\.$/, "These are your chips. They're worth exactly as much as he says they are."],
  [/\d+:\d\d/g, "0:00"], [/^So far there is only .* in your bowl\.$/, "That isn't all of it yet."], [/^A bowl, and .* cut into the stone/, "A bowl, and a sign cut into the stone"],
  [/^The needle stands at \d+\. The red line is at \d+\. Above \d+ somebody/, "There is a needle, and a red line. Above that somebody"], [/^There is a small brass '\d+' on the wheel, and an arrow/, "There is a small brass number on the wheel, and an arrow"],
];
const general = (text) => VARIES.reduce((said, [what, how]) => said.replace(what, how), text);
const nameOf = (who, text) => `${who}-${crypto.createHash("sha1").update(general(text)).digest("hex").slice(0, 10)}`;
const ownVoice = (player) => (player.getAppearance?.()?.isMale?.() === false ? PLAYER.b : PLAYER.a);
/** Message boxes are read by whoever tells the tour of that area. */
const NARRATOR = "nar", NARRATORS = { harrowfield: "narf", saltmourn: "narf", gildedclaw: "narg" };
const voiceOf = (player, who, narrator) => (who === "player" ? ownVoice(player) : who === "box" ? narrator : voices.get(who?.id));
/** Whose voice belongs to a chatbox, and is cut off when that is closed. */
const talking = new Set();
const hush = (player) => { if (talking.delete(player)) Voice.stop(player); };

/** The dialogues of `said` ([who, text] pages), made by lineOf(index, who, text), each saying its recording when it is shown. */
function voiced(player, said, lineOf, narrator = NARRATOR) {
  const partner = said.some(([who]) => who === "box" || voices.has(who?.id)) || talking.has(player), names = said.map(([who, text]) => { const voice = partner ? voiceOf(player, who, narrator) : undefined; return voice && nameOf(voice, text); });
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

module.exports = { FOLDER, SPEAKERS, PLAYER, NARRATOR, NARRATORS, general, nameOf, ownVoice, voices, voiced, hush, tick, start };

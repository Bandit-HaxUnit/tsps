"use strict";

/**
 * Spoken lines. <area>/voice/<name>.mp3 are recordings made once by forge/harrowfield/voice.py (nothing is generated while
 * people play) and <area>/voice/lines.json is how long each lasts, in seconds. The client fetches them from /api/voice/<name>,
 * so a name belongs to one area only.
 */
const fs = require("fs"), path = require("path");
const TICK_SECONDS = 0.6;
let api = null, lengths = {};
const recordings = new Map();

/** Forgets everything and offers the recordings: called once for each start of the server. */
function register(pluginApi) {
  api = pluginApi; recordings.clear(); lengths = {};
  api.registerContentEndpoint("voice", (_query, [name]) => recordings.get(name));
}
/** Reads the recordings in a folder; without any, that tour is silent. */
function add(folder) {
  let found = {};
  try { found = JSON.parse(fs.readFileSync(path.join(folder, "lines.json"), "utf8")); } catch { return; }
  for (const [name, seconds] of Object.entries(found)) {
    const file = path.join(folder, `${name}.mp3`); if (!fs.existsSync(file)) continue;
    if (recordings.has(name)) throw new Error(`two spoken lines are called ${name}`);
    recordings.set(name, { get audio() { return fs.readFileSync(file).toString("base64"); } });   // read when it is asked for: there are a great many
    lengths[name] = seconds;
  }
}
const send = (player, data) => { player.getSession?.()?.sendClientPacket?.(api.core.encodePluginMessage("voice", data)); };
/** How long a line lasts in ticks, 0 without a recording. */
const ticks = (name) => Math.ceil((lengths[name] ?? 0) / TICK_SECONDS);
const load = (player, names) => { const known = names.filter((name) => recordings.has(name)); if (known.length) send(player, { load: known }); };
const stop = (player) => { if (recordings.size) send(player, { stop: true }); };
/** Says a line; one without a recording only ends the line before it. */
const play = (player, name) => { if (recordings.has(name)) send(player, { play: name }); else stop(player); };

module.exports = { register, add, ticks, load, play, stop };

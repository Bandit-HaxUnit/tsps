"use strict";

/**
 * The still minute. Every few minutes the orchestra stops in the middle of a bar, everybody in Mascarelle stands as they stood,
 * and every mask is turned to whoever is not wearing one. The gold and the candlelight go grey, from the square outwards; then
 * the music picks up again. Only what is seen changes: every piece that is swapped stands on the same tiles as its twin and stops
 * the same steps, and players are never held, so nobody can be shut in and nothing they own is touched.
 * When somebody has stopped the music for good, the city is silent and empty for a while instead.
 */
const S = require("./Shared.Mascarelle");

/** Ticks each part lasts. */
const LASTS = { dance: 400, hush: 6, still: 100, silence: 300 };
const NEXT = { dance: "hush", hush: "still", still: "dance", silence: "dance" };
const CENTRE = [96, 101], REACH = 14;                        // the grey runs out this many tiles further every tick
/** The game's own Masquerade, and nothing. */
const MUSIC = { ball: 340, none: 147 }, CUT = { fadeOutDelay: 0, fadeOutSpeed: 6, fadeInDelay: 0, fadeInSpeed: 0 }, SWELL = { fadeOutDelay: 0, fadeOutSpeed: 60, fadeInDelay: 0, fadeInSpeed: 60 };

/** Everything gilded, nearest to the square first. */
const TWINS = S.PLACE.twins.map(([name, x, y, z, shape, face]) => ({ name, x, y, z, shape, face, far: Math.hypot(x - CENTRE[0], y - CENTRE[1]), shown: null, grey: false })).sort((a, b) => a.far - b.far);
const state = { phase: "dance", clock: 0, wave: null };
const listeners = [];
const phase = () => state.phase, isStill = () => state.phase === "still", isSilent = () => state.phase === "silence";
/** Called with the new part, whenever it changes. */
const onChange = (listener) => { listeners.push(listener); };
const tell = (text) => { for (const p of S.outdoors()) p.sendMessage(`<col=7a1f1f>${text}</col>`); };

function swap(twin, grey) {
  if (twin.grey === grey) return;
  const { GameObject, ObjectManager, Location } = S.core(), t = S.world(twin.x, twin.y);
  const next = new GameObject(S.LOC[grey ? `${twin.name}_still` : twin.name], new Location(t.x, t.y, twin.z), twin.shape, twin.face, null);
  if (twin.shown) ObjectManager.replaceInPlace(twin.shown, next); else ObjectManager.register(next, true);
  twin.shown = next; twin.grey = grey;
}
/** Moves the edge between gold and grey outwards, a ring a tick. */
function spread() {
  if (!state.wave) return;
  state.wave.reach += REACH;
  for (const twin of TWINS) if (twin.far <= state.wave.reach) swap(twin, state.wave.grey);
  if (state.wave.reach > (TWINS.at(-1)?.far ?? 0)) state.wave = null;
}

function enter(next) {
  const before = state.phase, grey = next === "still" || next === "silence", was = before === "still" || before === "silence";
  state.phase = next; state.clock = 0;
  if (grey !== was) state.wave = { grey, reach: 0 };
  if (next === "hush") tell("The orchestra misses a note.");
  if (next === "still") tell("The music stops. Nobody lowers their glass. Every mask in Mascarelle is turned to you.");
  if (next === "silence") tell("The last note goes out over the water and doesn't come back. The city is empty.");
  if (next === "dance" && before === "still") tell("One, two, three. The music picks up where it left off, and nobody seems to have noticed.");
  if (next === "dance" && before === "silence") tell("Far away, on the water, somebody tunes a violin.");
  for (const listener of listeners) listener(next, before);
}
/** What plays where somebody is, or null where it is none of ours. The ballroom's fight may say otherwise. */
let song = () => null;
const setSong = (answer) => { song = answer; };
const heard = new WeakMap();
function play() {
  for (const p of S.present()) {
    const here = !p.getPrivateArea?.() && (S.local(p.getLocation()) || S.roomAt(p.getLocation()) === "ballroom");
    const want = here ? song(p) ?? (isStill() || isSilent() ? MUSIC.none : MUSIC.ball) : null, had = heard.get(p) ?? null;
    if (want === had) continue;
    heard.set(p, want); if (want !== null) p.getPacketSender().sendSong(want, want === MUSIC.none ? CUT : SWELL);
  }
}
function tick() {
  state.clock++; spread();
  if (state.clock >= LASTS[state.phase]) enter(NEXT[state.phase]);
  play();
}
/** Goes to a part at once. */
function turn(next) { if (next !== state.phase) enter(next); else state.clock = 0; }
/** The ticks until the music stops; 0 when it isn't playing. */
const wait = () => (state.phase === "dance" ? LASTS.dance - state.clock : 0);

function command({ player, parts }) {
  const next = { dance: "dance", hush: "hush", still: "still", freeze: "still", silence: "silence" }[String(parts?.[1] ?? "").toLowerCase()];
  if (next && player.getRights() !== S.core().PlayerRights.NONE) { turn(next); return true; }
  const seconds = Math.round(wait() * 0.6);
  player.sendMessage(state.phase === "dance" ? `The music in Mascarelle stops in about ${seconds >= 90 ? `${Math.round(seconds / 60)} minutes` : `${seconds} seconds`}.` : isSilent() ? "Mascarelle is silent. The guests have gone." : "The music in Mascarelle has stopped.");
  return true;
}
function register(api) { api.registerCommand("stillness", command, api.core.PlayerRights.NONE, "When the music stops in Mascarelle"); }

module.exports = { LASTS, MUSIC, TWINS, phase, isStill, isSilent, onChange, setSong, tick, turn, wait, register };

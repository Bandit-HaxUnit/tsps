"use strict";

/**
 * Midnight. For some minutes Yulemourne is what it wants to be; then the bells ring, the lights go out from the great tree
 * outwards, and for a minute the village shows its real face. Only what is seen changes: every piece that is swapped stands
 * on the same tiles as its twin and stops the same steps, so nobody can be shut in and nothing on the ground is touched.
 * After Old Father Yule's death it is Christmas morning for a while instead, and then the evening again.
 */
const S = require("./Shared.Yulemourne");

/** Ticks each part lasts. */
const LASTS = { eve: 400, toll: 9, night: 100, morning: 300 };
const NEXT = { eve: "toll", toll: "night", night: "eve", morning: "eve" };
const CENTRE = [92, 88], REACH = 16;                         // the lights go out this many tiles further every tick
const BELL = 1959, WIND = 2453;

/** Everything with a real face, nearest to the tree first. */
const TWINS = S.PLACE.twins.map(([name, x, y, z, shape, face]) => ({ name, x, y, z, shape, face, far: Math.hypot(x - CENTRE[0], y - CENTRE[1]), shown: null, dark: false })).sort((a, b) => a.far - b.far);
const state = { phase: "eve", clock: 0, wave: null };
const listeners = [];
const phase = () => state.phase, isNight = () => state.phase === "night", isMorning = () => state.phase === "morning";
/** Called with the new part of the night, whenever it changes. */
const onChange = (listener) => { listeners.push(listener); };

const tell = (text) => { for (const p of S.outdoors()) p.sendMessage(`<col=7a1f1f>${text}</col>`); };
const ring = () => { for (const p of S.outdoors()) p.getPacketSender().sendSound(BELL, 1, 0); };

function swap(twin, dark) {
  if (twin.dark === dark) return;
  const { GameObject, ObjectManager, Location } = S.core(), t = S.world(twin.x, twin.y);
  const next = new GameObject(S.LOC[dark ? `${twin.name}_dark` : twin.name], new Location(t.x, t.y, twin.z), twin.shape, twin.face, null);
  if (twin.shown) ObjectManager.replaceInPlace(twin.shown, next); else ObjectManager.register(next, true);
  twin.shown = next; twin.dark = dark;
}
/** Moves the edge between the two villages outwards, a ring a tick. */
function spread() {
  if (!state.wave) return;
  state.wave.reach += REACH;
  for (const twin of TWINS) if (twin.far <= state.wave.reach) swap(twin, state.wave.dark);
  if (state.wave.reach > (TWINS.at(-1)?.far ?? 0)) state.wave = null;
}

function enter(next) {
  const before = state.phase;
  state.phase = next; state.clock = 0;
  if (next === "toll") tell("The chapel bell begins to toll. All over Yulemourne people stop talking.");
  if (next === "night") { state.wave = { dark: true, reach: 0 }; tell("Midnight. The lights go out, and Yulemourne takes off its face."); for (const p of S.outdoors()) p.getPacketSender().sendSound(WIND, 1, 0); }
  if (before === "night") { state.wave = { dark: false, reach: 0 }; if (next === "eve") tell("The windows light up again. Somebody laughs. It is Christmas Eve."); }
  if (next === "morning") tell("The sky turns pink over the mountain. It is Christmas morning, for the first time in forty years.");
  if (before === "morning") tell("The sun slips back behind the mountain it came from. It is Christmas Eve.");
  for (const listener of listeners) listener(next, before);
}
function tick() {
  state.clock++; spread();
  if (state.phase === "toll" && state.clock % 3 === 1) ring();
  if (state.clock >= LASTS[state.phase]) enter(NEXT[state.phase]);
}
/** Goes to a part of the night at once. */
function turn(next) { if (next !== state.phase) enter(next); else state.clock = 0; }
/** The ticks until the bells ring; 0 when it is no longer evening. */
const wait = () => (state.phase === "eve" ? LASTS.eve - state.clock : 0);

function command({ player, parts }) {
  const next = { eve: "eve", toll: "toll", bells: "toll", night: "night", midnight: "night", morning: "morning" }[String(parts?.[1] ?? "").toLowerCase()];
  if (next && player.getRights() !== S.core().PlayerRights.NONE) { turn(next); return true; }
  const seconds = Math.round(wait() * 0.6);
  player.sendMessage(state.phase === "eve" ? `The bells of Yulemourne ring in about ${seconds >= 90 ? `${Math.round(seconds / 60)} minutes` : `${seconds} seconds`}.` : isMorning() ? "It is Christmas morning in Yulemourne." : "It is midnight in Yulemourne.");
  return true;
}
function register(api) { api.registerCommand("midnight", command, api.core.PlayerRights.NONE, "When midnight comes to Yulemourne"); }

module.exports = { LASTS, TWINS, phase, isNight, isMorning, onChange, tick, turn, wait, register };

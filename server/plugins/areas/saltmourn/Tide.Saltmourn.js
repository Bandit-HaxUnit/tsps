"use strict";

/**
 * The tide. Low Saltmourn lies dry for a while, the bell gives warning, the sea comes in over it and goes out again.
 * forge/saltmourn writes tide.json: how high the sea stands, the sheets of water, what floats on them, and the height of
 * every tile that goes under. Whoever is caught is washed up on the nearest dry steps, with everything they had; so is
 * whatever lies on the ground, and so is a grave.
 */
const S = require("./Shared.Saltmourn");
const PLAN = require("./tide.json");

const FLOOD = Buffer.from(PLAN.flood, "base64"), SIZE = PLAN.size;
/** Ticks each part lasts. The two moves are as long as their animation (`moves` seconds). */
const LASTS = { low: 600, rise: Math.round(PLAN.moves / 0.6), high: 300, fall: Math.round(PLAN.moves / 0.6) };
const ORDER = ["low", "rise", "high", "fall"];
const WARNINGS = [[60, "The drowned bell tolls, far out. The tide is turning: leave the low streets."], [20, "The bell tolls again, faster. Water runs in the gutters of Low Saltmourn!"]];
const CHEST = 13;                                            // the depth, in height units (16 are a tile), that carries somebody off
const BLOCK = 0x200000;                                      // ground nobody walks on
/** Dry places by the water: whoever is washed up lands around the nearest. */
const SHORES = [[64, 92], [101, 116], [44, 66]], SPREAD = [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, 2], [1, 2], [-1, 1]];

const state = { phase: "low", clock: 0, blocked: false, sheets: new Map() };
const listeners = [];
const phase = () => state.phase, isLow = () => state.phase === "low";
/** Called with the new part of the tide, whenever it changes. */
const onChange = (listener) => { listeners.push(listener); };

const local = (location) => [location.getX() - S.BASE.x, location.getY() - S.BASE.y];
/** How high the ground is at a tile the sea reaches; 0 where it doesn't. */
function floodAt(location) {
  const [x, y] = local(location);
  return location.getZ() === 0 && x >= 0 && y >= 0 && x < SIZE && y < SIZE ? FLOOD[y * SIZE + x] : 0;
}
const smooth = (t) => t * t * (3 - 2 * t);
/** Where the water stands now, in height units. */
function level() {
  if (state.phase === "low") return PLAN.low;
  if (state.phase === "high") return PLAN.sea;
  const part = smooth(Math.min(1, state.clock / LASTS[state.phase]));
  return PLAN.low + (PLAN.sea - PLAN.low) * (state.phase === "rise" ? part : 1 - part);
}
/** Whether somebody standing at `location` is out of their depth. In the outgoing tide nobody goes back in before it is over. */
function drowns(location) {
  const ground = floodAt(location);
  return ground > 0 && (state.blocked || level() - ground > CHEST);
}
function shoreFor(location, n = 0) {
  const [x, y] = local(location), [sx, sy] = SHORES.reduce((best, s) => Math.hypot(s[0] - x, s[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? s : best), [a, b] = SPREAD[n % SPREAD.length];
  return S.at(sx + a, sy + b);
}

// ---------------------------------------------------------------- what is seen of it
/** Swaps everything that rides on the water for its next move. */
function show(move) {
  const { GameObject, ObjectManager } = S.core();
  const change = (key, name, x, y, face, still) => {
    const id = move ? S.LOC[`${name}_${move}`] : still, before = state.sheets.get(key);
    const next = id === undefined ? null : new GameObject(id, S.at(x, y), 10, face, null);
    if (next && before) ObjectManager.replaceInPlace(before, next);
    if (next) ObjectManager.register(next, true); else if (before) ObjectManager.deregister(before, true);
    if (next) state.sheets.set(key, next); else state.sheets.delete(key);
  };
  for (const [name, x, y] of PLAN.sheets) change(name, name, x, y, 0, undefined);
  PLAN.floats.forEach(([name, x, y, face], k) => change(`${name}:${k}`, name, x, y, face, S.LOC[name]));
}

/** Every piece of the sea that is out there now, for a scene that must be without it. */
const sheets = () => [...state.sheets].filter(([key]) => key.startsWith("sea_")).map(([, object]) => object);

// ---------------------------------------------------------------- what it does
function block(on) {
  if (state.blocked === on) return;
  state.blocked = on;
  const { RegionManager } = S.core();
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (FLOOD[y * SIZE + x]) RegionManager[on ? "addClipping" : "removeClipping"](S.BASE.x + x, S.BASE.y + y, 0, BLOCK, null);
}
const near = (player) => { const [x, y] = local(player.getLocation()); return x >= 0 && y >= 0 && x < SIZE && y < SIZE; };
const present = () => [...S.core().World.getPlayers()].filter((p) => p && p.isRegistered?.() !== false && !p.getPrivateArea?.() && near(p) && !S.watching(p));
const tell = (text) => { for (const p of present()) p.sendMessage(`<col=2f6f78>${text}</col>`); };

function washUp(player, n) {
  player.getMovementQueue().reset();
  player.getCombat().reset();
  player.moveTo(shoreFor(player.getLocation(), n));
  player.sendMessage("The sea lifts you off your feet and sets you down, soaked, above the water.");
}
/** Moves what lies in the water to the shore, still its owner's and no older for it. */
function washItems() {
  const { World, ItemOnGroundManager } = S.core();
  [...World.getItems()].filter((item) => item && !item.getPrivateArea?.() && !item.isPendingRemoval?.() && drowns(item.getPosition())).forEach((item, n) => ItemOnGroundManager.relocate(item, shoreFor(item.getPosition(), n)));
}
function enter(next) {
  state.phase = next; state.clock = 0;
  show(next === "low" ? null : next);
  if (next === "rise") tell("The sea comes in over Low Saltmourn.");
  if (next === "high") block(true);
  if (next === "fall") tell("The sea begins to draw back. Roofs come up out of the water.");
  if (next === "low") { block(false); tell("The tide is out. The streets of Low Saltmourn lie open."); }
  for (const listener of listeners) listener(next);
}
function tick() {
  state.clock++;
  if (state.phase === "low") for (const [left, text] of WARNINGS) if (LASTS.low - state.clock === left) { tell(text); for (const listener of listeners) listener("warning"); }
  if (state.clock >= LASTS[state.phase]) enter(ORDER[(ORDER.indexOf(state.phase) + 1) % ORDER.length]);
  if (state.phase === "low") return;
  present().filter((p) => p.getHitpoints() > 0 && drowns(p.getLocation())).forEach(washUp);
  washItems();
}
/** Goes to a part of the tide at once (::tide). */
function turn(next) { if (next !== state.phase) enter(next); }
/** The ticks until the low town is open (or, at low tide, until the water comes). */
function wait() {
  if (state.phase === "low") return LASTS.low - state.clock;
  return ORDER.slice(ORDER.indexOf(state.phase)).reduce((n, part) => n + LASTS[part], 0) - state.clock;
}

function command({ player, parts }) {
  const word = String(parts?.[1] ?? "").toLowerCase(), next = { out: "low", low: "low", in: "rise", rise: "rise", high: "high", fall: "fall" }[word];
  if (next && player.getRights() !== S.core().PlayerRights.NONE) { turn(next); return true; }
  const seconds = Math.round(wait() * 0.6), said = seconds >= 90 ? `${Math.round(seconds / 60)} minutes` : `${seconds} seconds`;
  player.sendMessage(isLow() ? `The tide is out. The sea comes back in about ${said}.` : `The sea is over the low town. It will be out in about ${said}.`);
  return true;
}
/** A grave, or what falls on the floor instead of into one, is put above the water, whatever the tide does now. */
function graveAbove(request) {
  if (!request.tile && request.location && !request.player?.getPrivateArea?.() && floodAt(request.location) > 0) { const t = shoreFor(request.location); request.tile = { x: t.getX(), y: t.getY(), z: 0 }; }
}

function register(api) {
  api.onServerStartup(() => {
    const { Task, TaskManager } = S.core();
    TaskManager.submit(new (class extends Task { constructor() { super(1, null, false); } execute() { tick(); } })());
  });
  api.onCustomEvent("gravestones:grave-location", graveAbove);
  api.onCustomEvent("player-death:floor-location", graveAbove);
  api.registerCommand("tide", command, api.core.PlayerRights.NONE, "When the tide turns at Saltmourn");
}

module.exports = { LASTS, SHORES, phase, isLow, level, floodAt, drowns, wait, turn, onChange, sheets, register, shoreFor };

// Runs: one per player who is auto-skilling. A run is an async script that drives the player's
// own character with ordinary client clicks, a tick at a time.
//
//   - Every click goes through click(), which remembers the packet. A world click that is not
//     one of ours is the player's own, and pauses the run.
//   - sleep() is the only way a script waits. It ends a paused or stopped run by throwing, so a
//     script never acts after the player took over.
//   - Scripts are written to start from wherever the player is (see Gather.AutoSkill), so
//     resuming is just running the script's next step.
const { createScene } = require("../../world/travel/Scene.Travel");

const STOP = Symbol("stop");
const PAUSE = Symbol("pause");
// Skilling plugins replay their animation every 4-5 ticks, so one this recent means still at it.
const ANIMATION_TICKS = 5;

let api = null;
let core = null;
let scene = null;
let clock = null;
/** player -> run */
const runs = new Map();
/** Packets this plugin injected: every other world click is the player's own. */
const ownPackets = new WeakSet();
/** Interface groups of ours that may stay open while a run goes on. */
const ownInterfaces = new Set();
const listeners = { changed: [], closing: [], tick: [] };
// The cursor the player sees make the run's clicks (the client's "pointer" channel):
// (player) => "fast" | "natural" | "off".
let pointerMode = () => "off";
const POINTER_CHANNEL = "pointer";
// With the natural mouse a click waits until the player's client says the cursor has arrived, at
// the speed of the recorded hand. A client that never says so (none is watching) holds a click
// this many ticks at most.
const NATURAL_WAIT_TICKS = 3;
const INVENTORY_UID = 149 << 16;
// A loc or a ground item is pointed at a little above the ground it stands on, in tiles.
const LOC_UP = 0.4;

const cycle = () => core.World.getProcessCycle();
const tileOf = (player) => scene.tile(player.getLocation());
const chebyshev = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

function changed(run) {
  for (const listener of listeners.changed) listener(run);
}

/** Wakes the sleepers of every run; a paused or stopped run's sleepers are thrown out of their wait. */
function tick() {
  const now = cycle();
  for (const run of runs.values()) {
    if (run.state === "running" && core.Wilderness.isInLocation(run.player.getLocation())) {
      end(run, "Auto-skill stopped: it doesn't work in the Wilderness.");
    }
    if (run.state === "running" && run.stopAt && Date.now() >= run.stopAt) end(run, "Auto-skill finished: the time you set is up.");
    if (run.state === "running") {
      // Clicks the cursor has reached (or has had long enough to), in the order they were made.
      while (run.clicks.length && run.state === "running" && (run.clicks[0].id <= run.arrived || now >= run.clicks[0].by)) {
        dispatch(run, run.clicks.shift().packet);
      }
      // A script waits on its click: its time stands still until the click is made.
      if (run.clicks.length) {
        for (const sleeper of run.sleepers) sleeper.at++;
        continue;
      }
    }
    if (run.state !== "running") {
      const reason = run.state === "paused" ? PAUSE : STOP;
      for (const sleeper of run.sleepers.splice(0)) sleeper.reject(reason);
      continue;
    }
    for (let i = run.sleepers.length - 1; i >= 0; i--) {
      if (run.sleepers[i].at > now) continue;
      run.sleepers.splice(i, 1)[0].resolve();
    }
  }
  for (const listener of listeners.tick) listener(now);
  if (!runs.size) clock.stop();
}

function startClock() {
  if (clock?.isRunning()) return;
  class AutoSkillClock extends core.Task {
    execute() { tick(); }
  }
  clock = new AutoSkillClock(1);
  core.TaskManager.submit(clock);
}

// While a run goes on, the player's animations are timed, so a script can tell skilling from idle.
function watchAnimations(run) {
  const { player } = run;
  const original = player.performAnimation;
  player.performAnimation = function performAnimation(animation) {
    // Standing still again (the reset a stopped skill sends) is not work.
    if (animation && animation !== core.Animation?.DEFAULT_RESET_ANIMATION) run.animatedAt = cycle();
    return original.call(this, animation);
  };
  run.restore = () => { player.performAnimation = original; };
}

function messagePlayer(player, text) {
  if (text && player.isRegistered?.() !== false) player.getPacketSender().sendMessage(text);
}

/**
 * Starts a run. `script` is `async (run) => void`, one step of the activity; it is called
 * again and again until the run stops. Returns the run, or a string saying why it can't start.
 */
function start(player, { activity, script, title }) {
  if (runs.has(player)) stop(player, null);
  const run = {
    player, activity, title, script,
    state: "running", status: "Starting", reason: null,
    startedAt: Date.now(), startedCycle: cycle(), animatedAt: -Infinity,
    sleepers: [], travel: null, resumed: null, restore: null,
    xp: new Map(), items: new Map(), trips: 0, kills: 0,
    // Time spent running, pauses left out: `activeMs` up to the last pause, `activeSince` the running stretch.
    activeMs: 0, activeSince: Date.now(),
    // Clicks waiting for the cursor to reach them (natural mouse): [{ packet, id, by }]; `arrived`
    // is the last one the client's cursor got to.
    clicks: [], pointerId: 0, arrived: 0,
  };
  runs.set(player, run);
  watchAnimations(run);
  startClock();
  messagePlayer(player, `Auto-skill: ${title}. Click anywhere to take over.`);
  changed(run);
  drive(run);
  return run;
}

async function drive(run) {
  try {
    for (;;) {
      try {
        await run.script(run);
      } catch (error) {
        if (error !== PAUSE) throw error;
        await new Promise((resolve, reject) => { run.resumed = { resolve, reject }; });
      }
    }
  } catch (error) {
    if (error !== STOP) {
      api.log("run failed", { player: run.player.getUsername?.(), activity: run.activity?.id, error: String(error?.stack ?? error) });
      end(run, "Auto-skill stopped: something went wrong.");
    }
  }
}

function end(run, reason) {
  if (run.state === "stopped") return;
  run.state = "stopped";
  run.reason = reason;
  if (run.travel) run.travel.cancelled = true;
  run.clicks.length = 0;
  point(run.player, { op: "hide" });
  for (const sleeper of run.sleepers.splice(0)) sleeper.reject(STOP);
  run.resumed?.reject(STOP);
  run.resumed = null;
  run.restore?.();
  if (runs.get(run.player) === run) runs.delete(run.player);
  messagePlayer(run.player, reason);
  changed(run);
}

function stop(player, reason = "You stop auto-skilling.") {
  const run = runs.get(player);
  if (run) end(run, reason);
  return !!run;
}

function pause(player, reason = "Auto-skill is paused.") {
  const run = runs.get(player);
  if (!run || run.state !== "running") return false;
  run.state = "paused";
  run.reason = reason;
  run.activeMs += Date.now() - run.activeSince;
  if (run.travel) run.travel.cancelled = true;
  // The mouse is the player's again.
  run.clicks.length = 0;
  point(player, { op: "hide" });
  messagePlayer(player, `${reason} Press Resume or type ::autoskill resume to carry on.`);
  changed(run);
  return true;
}

function resume(player) {
  const run = runs.get(player);
  if (!run || run.state !== "paused") return false;
  run.state = "running";
  run.reason = null;
  run.activeSince = Date.now();
  run.resumed?.resolve();
  run.resumed = null;
  messagePlayer(player, "Auto-skill carries on.");
  changed(run);
  return true;
}

/** Waits `ticks` game ticks; throws out of the script when the run was paused or stopped. */
function sleep(run, ticks = 1) {
  if (run.state !== "running") return Promise.reject(run.state === "paused" ? PAUSE : STOP);
  return new Promise((resolve, reject) => run.sleepers.push({ at: cycle() + Math.max(1, ticks), resolve, reject }));
}

/** Ends the run from inside its script, saying why. */
function finish(run, reason) {
  end(run, reason);
  throw STOP;
}

function setStatus(run, status) {
  if (run.status === status) return;
  run.status = status;
  changed(run);
}

function point(player, data) {
  if (typeof core.encodePluginMessage !== "function" || player.isRegistered?.() === false) return;
  player.getSession?.()?.sendClientPacket?.(core.encodePluginMessage(POINTER_CHANNEL, data));
}

/** The middle of a loc, a little off the ground: where the cursor goes for it. */
function locTarget(player, id, x, y) {
  const definition = core.ObjectDefinition?.forId?.(id);
  const middle = (size) => Math.max(1, Number(size) || 1) / 2;
  return { kind: "tile", x: x + middle(definition?.getSizeX?.()), y: y + middle(definition?.getSizeY?.()), plane: tileOf(player).z, up: LOC_UP };
}

/**
 * With the natural mouse, the cursor goes and waits over the loc that will be clicked next (the
 * next tree while this one falls), as a player's does. Once per loc.
 */
function hover(run, object) {
  const key = `${object.id},${object.x},${object.y}`;
  if (run.hovered === key || run.state !== "running" || run.clicks.length || pointerMode(run.player) !== "natural") return;
  run.hovered = key;
  point(run.player, { op: "hover", target: locTarget(run.player, object.id, object.x, object.y) });
}

/** What a click is on, for the cursor: [{ target, colour }], in the order a hand would visit them. */
function pointerMoves(player, packet) {
  const plane = tileOf(player).z;
  const widget = (uid, child) => ({ target: { kind: "widget", uid, ...(child >= 0 ? { child } : {}) }, colour: "red" });
  const loc = (id, x, y) => ({ target: locTarget(player, id, x, y), colour: "red" });
  switch (packet.type) {
    case "move": return [{ target: { kind: "tile", x: packet.worldX + 0.5, y: packet.worldY + 0.5, plane }, colour: "yellow" }];
    case "object_option": return [loc(packet.id, packet.x, packet.y)];
    case "ground_item_action": return [{ target: { kind: "tile", x: packet.x + 0.5, y: packet.y + 0.5, plane }, colour: "red" }];
    case "npc_option": return [{ target: { kind: "npc", index: packet.index }, colour: "red" }];
    case "inventory_action": return [widget(INVENTORY_UID, packet.slot)];
    case "inventory_use_on": return [
      widget(INVENTORY_UID, packet.slot),
      packet.target?.kind === "inventory" ? widget(INVENTORY_UID, packet.target.slot) : loc(packet.target.id, packet.target.x, packet.target.y),
    ];
    case "widget_action": return [widget(packet.widgetId, packet.slot ?? -1)];
    case "dialogue_continue": return [widget(packet.widgetId, packet.childIndex ?? -1)];
    // Esc, the space bar: no mouse in it.
    default: return [];
  }
}

function dispatch(run, packet) {
  ownPackets.add(packet);
  if (!core.dispatchClientMessages(run.player, [packet])) end(run, null);
}

/**
 * One click as the player. The cursor is shown making it; with the natural mouse the cursor is
 * sent first and the click follows at the next tick, in the order the script made them.
 */
function click(run, packet) {
  if (run.state !== "running") throw run.state === "paused" ? PAUSE : STOP;
  const mode = pointerMode(run.player);
  const moves = mode === "off" ? [] : pointerMoves(run.player, packet);
  const wait = mode === "natural" && moves.length > 0;
  // The natural mouse also shifts about a little while it waits (idle), and says when it has
  // arrived (`id`, on the last of a click's moves).
  const id = wait ? ++run.pointerId : 0;
  moves.forEach((move, index) => point(run.player, {
    op: "move", ...move, ...(wait ? { idle: true } : {}), ...(wait && index === moves.length - 1 ? { id } : {}),
  }));
  if (moves.length) run.hovered = null;
  if (wait || run.clicks.length) {
    run.clicks.push({ packet, id, by: cycle() + NATURAL_WAIT_TICKS });
    return;
  }
  dispatch(run, packet);
  if (run.state !== "running") throw STOP;
}

/** Closes the open interface (the bank, a shop), like pressing Esc. */
function closeInterface(run) {
  for (const listener of listeners.closing) listener(run.player);
  click(run, { type: "interface_close" });
}

/**
 * In the middle of something the next click would cut short: moving, walking up to a target, or
 * skilling. Being attacked is not that: a player goes on chopping with a rat at their heels.
 */
function busy(run) {
  const { player } = run;
  return scene.activity(player).some((what) => what !== "combat") || cycle() - run.animatedAt <= ANIMATION_TICKS || gathering(player);
}

/**
 * At work on a rock, tree or fishing spot, as its skill plugin has it. The animation alone does not
 * say: a bronze pickaxe swings every 8 ticks.
 */
function gathering(player) {
  const request = { player, active: false };
  api.emitCustomEvent("skills:gathering", request);
  return request.active === true;
}

/** An open dialogue or interface that isn't one of ours. */
function waitingOn(player) {
  const open = scene.waitingOn(player);
  return open === "interface" && ownInterfaces.has(player.getInterfaceId?.()) ? null : open;
}

// Routes keep out of the Wilderness, and off anything that asks for a fare at the door (a toll
// gate's guard would stop the run with his question).
const inWilderness = (x, y, z) => core.Wilderness.isInLocation(new core.Location(x, y, z));
const freeOfCharge = (transport) => !/^pay-/i.test(transport.menu);

/**
 * Travels to within a tile of `goal` with the Travel plugin, every click the run's own. Returns
 * its report; `arrived` is the result a script wants.
 */
async function travel(run, goal, options = {}) {
  const request = {
    player: run.player, goal, exact: options.exact === true,
    send: (_player, packet) => click(run, packet),
    avoid: inWilderness, allow: freeOfCharge,
    host: { waitingOn },
  };
  api.emitCustomEvent("travel:go", request);
  if (!request.done) finish(run, "Auto-skill needs this server's Travel plugin to get there.");
  run.travel = request;
  let report;
  try {
    report = await request.done;
  } finally {
    run.travel = null;
  }
  if (run.state !== "running") throw run.state === "paused" ? PAUSE : STOP;
  return report;
}

/**
 * The way between two tiles for this player: { cost } (null when there is none) and `cutOff` when
 * that took no search. Without the Travel plugin, the straight line to somewhere close by.
 * options: { exact, maxTiles }, as travel:estimate has them.
 */
async function estimate(player, from, to, options = {}) {
  const request = { player, from, to, avoid: inWilderness, allow: freeOfCharge, ...options };
  api.emitCustomEvent("travel:estimate", request);
  if (!request.done) return { cost: straight(to, from) <= WALK_ONLY_REACH ? straight(to, from) : null, cutOff: false };
  const route = await request.done;
  return { cost: route?.cost ?? null, cutOff: request.cutOff === true };
}

// At startup: has the mainland read before the first run asks for a way.
const MAINLAND = { x: 3222, y: 3218, z: 0 };
function prepareTravel() {
  api.emitCustomEvent("travel:prepare", { at: MAINLAND, avoid: inWilderness });
}

/** For each tile, whether nobody can walk there (inside a cage); undefined without the Travel plugin. */
function cutOff(tiles) {
  const request = { tiles, avoid: inWilderness };
  api.emitCustomEvent("travel:cut-off", request);
  return request.done;
}

// Another floor is a staircase away, not a different place.
const straight = (a, b) => Math.abs(a.z - b.z) * 15 + chebyshev(a, b);
// Without the Travel plugin only somewhere close by on the same floor can be walked to.
const WALK_ONLY_REACH = 60;

/**
 * The place with the shortest way to it from `from`, or null when none can be reached. The
 * `candidates` nearest in a straight line are routed, nearest first, and the search ends as soon
 * as the best route is no longer than the straight line to the next one.
 */
async function nearestByRoute(player, from, places, candidates = 4) {
  let best = null;
  let left = candidates;
  for (const place of [...places].sort((a, b) => straight(a, from) - straight(b, from))) {
    if (best && best.cost <= straight(place, from)) break;
    const { cost, cutOff: closed } = await estimate(player, from, place);
    if (cost !== null && (!best || cost < best.cost)) best = { ...place, cost };
    // A place that is simply cut off took no search: it is not one of the candidates.
    if (!closed && --left <= 0) break;
  }
  return best;
}

/**
 * Where to do something: the place the player chose (`where`, a site key), else the nearest in a
 * straight line that can be reached. One route is planned in the common case, not one per
 * candidate: a second is only tried when the first is cut off or a long way round.
 * Returns the site, or a sentence saying why there is none.
 */
const siteKey = (site) => `${site.x},${site.y},${site.z}`;
async function pickSite(player, places, where, candidates = 3) {
  const from = tileOf(player);
  const chosen = where ? places.find((place) => (place.key ?? siteKey(place)) === where) : null;
  let best = null;
  let left = candidates;
  for (const place of chosen ? [chosen] : [...places].sort((a, b) => straight(a, from) - straight(b, from))) {
    const { cost, cutOff: closed } = await estimate(player, from, place, { exact: place.exact === true });
    if (cost !== null && (!best || cost < best.cost)) best = { ...place, cost };
    if (best && best.cost <= straight(place, from) * 3 + 50) break;
    if (!closed && --left <= 0) break;
  }
  return best ?? (chosen ? "You can't get to that place from here." : null);
}

// The client's cursor reached a click's target.
function pointerArrived(event) {
  if (event.channel !== POINTER_CHANNEL) return;
  event.handled = true;
  const run = runs.get(event.player);
  const id = Number(event.data?.id);
  if (run && event.data?.op === "arrived" && Number.isSafeInteger(id) && id <= run.pointerId) run.arrived = Math.max(run.arrived, id);
}

function ownInput({ player, packet }) {
  const run = runs.get(player);
  if (run?.state === "running" && !ownPackets.has(packet)) pause(player, "You took over.");
}

function countExperience({ player, skill, experience }) {
  const run = runs.get(player);
  if (!run || !(experience > 0)) return;
  const name = skill?.getName?.() ?? String(skill);
  run.xp.set(name, (run.xp.get(name) ?? 0) + experience);
  run.gainedAt = cycle();
  changed(run);
}

// A kill is the run's when its player landed the last hit.
function countKill({ killer, lastDamager }) {
  const run = runs.get(lastDamager ?? killer);
  if (!run || run.state !== "running") return;
  run.kills++;
  changed(run);
}

// What the run brought in: only this is ever banked or dropped, never what the player carried.
function countItem({ player, itemId, amount }) {
  const run = runs.get(player);
  if (!run || !(amount > 0)) return;
  run.items.set(itemId, (run.items.get(itemId) ?? 0) + amount);
  run.gainedAt = cycle();
  changed(run);
}

// No random event turns up beside a character that is working by itself.
function noRandomEvents(event) {
  if (runs.has(event.player)) event.allowed = false;
}

function left({ player }) {
  const run = runs.get(player);
  if (run) end(run, null);
}

function died({ player }) {
  pause(player, "You died, so auto-skill is paused.");
}

function attach(pluginApi) {
  api = pluginApi;
  core = api.core;
  scene = createScene(core);
  api.onCustomEvent("player:world-input", ownInput);
  api.onCustomEvent("network:plugin-message", pointerArrived);
  api.onCustomEvent("skills:experience-gained", countExperience);
  api.onCustomEvent("inventory:acquired", countItem);
  api.onNpcDeath?.(countKill);
  api.onCustomEvent("player:died", died);
  api.onCustomEvent("random-events:eligibility", noRandomEvents);
  api.onPlayerLogout(left);
}

module.exports = {
  attach, start, stop, pause, resume, sleep, finish, click, busy, gathering, waitingOn, travel, estimate, cutOff, prepareTravel, setStatus,
  tileOf, chebyshev, cycle, nearestByRoute, pickSite, siteKey,
  get: (player) => runs.get(player) ?? null,
  all: () => [...runs.values()],
  scene: () => scene,
  ownInterface: (groupId) => ownInterfaces.add(groupId),
  setPointerMode: (read) => { pointerMode = read; },
  hover,
  pointerMoves,
  onChanged: (listener) => listeners.changed.push(listener),
  onClosing: (listener) => listeners.closing.push(listener),
  onTick: (listener) => listeners.tick.push(listener),
  closeInterface,
  STOP, PAUSE,
};

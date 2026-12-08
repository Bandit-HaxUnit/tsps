// From server/: node --test tests/autoskill-driver.test.cjs
// Auto Skill's run driver on a fake core: which clicks are the run's own, what pauses, resumes
// and ends a run, and that a script never acts after the player took over.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const Runtime = require('../plugins/tools/autoskill/Runtime.AutoSkill');
const Gather = require('../plugins/tools/autoskill/Gather.AutoSkill');

let cycle = 0;
const tasks = new Set();
const handlers = new Map();
const logout = [];
const emit = (name, event) => { for (const handler of handlers.get(name) ?? []) handler(event); };
class Task {
  constructor() { this.running = false; }
  isRunning() { return this.running; }
  stop() { this.running = false; tasks.delete(this); }
}
const wilderness = new Set();
const core = {
  World: { getProcessCycle: () => cycle },
  Task,
  TaskManager: { submit: (task) => { task.running = true; tasks.add(task); }, hasActiveTask: () => false },
  Wilderness: { isInLocation: (location) => wilderness.has(location.player ?? location) },
  Location: class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } },
  // The server hands a world click to player:world-input as the same object it was given.
  dispatchClientMessages: (player, [packet]) => { player.received.push(packet); emit('player:world-input', { player, packet, handled: false }); return true; },
};
const api = {
  core,
  log: () => {},
  emitCustomEvent: emit,
  onCustomEvent: (name, handler) => { if (!handlers.has(name)) handlers.set(name, []); handlers.get(name).push(handler); },
  onPlayerLogout: (handler) => logout.push(handler),
};
Runtime.attach(api);
Gather.attach(api);
require("../plugins/tools/autoskill/Steps.AutoSkill").attach(api);
const WOODCUTTING = { getName: () => 'Woodcutting' };
core.Skill = { values: () => [WOODCUTTING] };
core.ItemDefinition = { forId: (id) => ({ getName: () => `Item ${id}` }) };

const item = (id, amount = 1) => ({ getId: () => id, getAmount: () => amount });
// A player with a 28-slot inventory; a Drop click empties its slot, as the server would.
function withInventory(player, items) {
  const slots = [...items, ...Array(28 - items.length).fill(null)];
  const container = { getItems: () => slots, getFreeSlots: () => slots.filter((slot) => !slot).length };
  player.getInventory = () => container;
  player.getEquipment = () => ({ getItems: () => [] });
  player.getSkillManager = () => ({ getCurrentLevel: () => 50 });
  player.drop = (slot) => { slots[slot] = null; };
  return player;
}

function newPlayer() {
  const player = {
    received: [], messages: [],
    getLocation: () => ({ player, getX: () => 3200, getY: () => 3200, getZ: () => 0 }),
    getPacketSender: () => ({ sendMessage: (text) => player.messages.push(text) }),
    isRegistered: () => true,
    performAnimation() {},
  };
  return player;
}

// A game tick, then the promise jobs it woke.
async function tick(count = 1) {
  for (let i = 0; i < count; i++) {
    cycle++;
    for (const task of [...tasks]) task.execute();
    await new Promise(setImmediate);
  }
}

// A script that clicks once a tick.
const clicker = (label) => async (run) => {
  Runtime.click(run, { type: 'move', label });
  await Runtime.sleep(run, 1);
};

test('the run\'s own clicks do not pause it; the player\'s click does, and nothing is clicked after', async () => {
  const player = newPlayer();
  Runtime.start(player, { title: 'Test', script: clicker('own') });
  await tick(3);
  assert.equal(Runtime.get(player).state, 'running');
  const before = player.received.length;
  assert.ok(before >= 3, `the run clicks each tick (${before})`);

  emit('player:world-input', { player, packet: { type: 'move', label: 'player' }, handled: false });
  assert.equal(Runtime.get(player).state, 'paused');
  await tick(5);
  assert.equal(player.received.length, before, 'a paused run sends no clicks');
  assert.ok(player.messages.some((text) => /took over/.test(text)));

  assert.equal(Runtime.resume(player), true);
  await tick(3);
  assert.ok(player.received.length > before, 'a resumed run carries on');

  assert.equal(Runtime.stop(player), true);
  const after = player.received.length;
  await tick(3);
  assert.equal(player.received.length, after, 'a stopped run sends no clicks');
  assert.equal(Runtime.get(player), null);
});

test('a click identical to one of the run\'s, but another object, is the player\'s', async () => {
  const player = newPlayer();
  Runtime.start(player, { title: 'Test', script: clicker('same') });
  await tick(2);
  emit('player:world-input', { player, packet: { ...player.received[0] }, handled: false });
  assert.equal(Runtime.get(player).state, 'paused');
  Runtime.stop(player);
});

test('dying pauses, logging out ends, and the clock stops with the last run', async () => {
  const player = newPlayer();
  Runtime.start(player, { title: 'Test', script: clicker('a') });
  await tick(2);
  emit('player:died', { player });
  assert.equal(Runtime.get(player).state, 'paused');
  assert.ok(player.messages.some((text) => /You died/.test(text)));
  for (const handler of logout) handler({ player });
  assert.equal(Runtime.get(player), null);
  await tick(2);
  assert.equal(tasks.size, 0, 'no task ticks without a run');
});

test('no random event while a run goes on, and no say otherwise', async () => {
  const player = newPlayer();
  const idle = { player, allowed: null };
  emit('random-events:eligibility', idle);
  assert.equal(idle.allowed, null);
  Runtime.start(player, { title: 'Test', script: clicker('a') });
  const working = { player, allowed: null };
  emit('random-events:eligibility', working);
  assert.equal(working.allowed, false);
  Runtime.stop(player);
});

test('a run ends on entering the Wilderness', async () => {
  const player = newPlayer();
  Runtime.start(player, { title: 'Test', script: clicker('a') });
  await tick(2);
  wilderness.add(player);
  await tick(2);
  assert.equal(Runtime.get(player), null);
  assert.ok(player.messages.some((text) => /Wilderness/.test(text)));
  wilderness.delete(player);
});

test('the run counts what it gained, and a script error ends it with a message', async () => {
  const player = newPlayer();
  let steps = 0;
  const run = Runtime.start(player, { title: 'Test', script: async (r) => { await Runtime.sleep(r, 1); if (++steps === 3) throw new Error('boom'); } });
  emit('inventory:acquired', { player, itemId: 1519, amount: 2 });
  emit('skills:experience-gained', { player, skill: { getName: () => 'Woodcutting' }, experience: 67.5 });
  assert.equal(run.items.get(1519), 2);
  assert.equal(run.xp.get('Woodcutting'), 67.5);
  await tick(5);
  assert.equal(Runtime.get(player), null);
  assert.ok(player.messages.some((text) => /something went wrong/.test(text)));
  assert.equal(player.performAnimation.name, 'performAnimation', 'the player is left as it was');
});

test('a full inventory drops only what the run gathered: never tools, coins or food the player carried', async () => {
  const AXE = 1351, LOGS = 1511, COINS = 995, BREAD = 2309, NEST = 5070;
  const row = { skill: 'Woodcutting', name: 'Trees', verb: 'Chopping', level: 1, kind: 'object', names: ['tree'], options: ['Chop down'],
    tools: [{ id: AXE, level: 1 }], toolName: 'an axe', supplies: [], product: LOGS };
  const held = [item(AXE), item(COINS, 500), item(BREAD), item(BREAD), item(NEST), ...Array(23).fill(0).map(() => item(LOGS))];
  const player = withInventory(newPlayer(), held);
  const dispatch = core.dispatchClientMessages;
  core.dispatchClientMessages = (target, [packet]) => { if (packet.option === 'Drop') target.drop(packet.slot); return dispatch(target, [packet]); };
  const run = Runtime.start(player, { title: 'Trees', activity: row, script: Gather.script(row, { whenFull: 'drop' }) });
  Object.assign(run, { site: { x: 3200, y: 3200, z: 0 } });
  // The nest fell out of a tree during the run; the bread and coins were the player's.
  emit('inventory:acquired', { player, itemId: NEST, amount: 1 });
  await tick(40);
  core.dispatchClientMessages = dispatch;
  const dropped = player.received.filter((packet) => packet.option === 'Drop').map((packet) => packet.itemId);
  assert.equal(dropped.filter((id) => id === LOGS).length, 23, 'every log is dropped');
  assert.equal(dropped.filter((id) => id === NEST).length, 1, 'and what else the run picked up');
  assert.deepEqual(dropped.filter((id) => id !== LOGS && id !== NEST), [], 'nothing of the player\'s own');
  Runtime.stop(player);
});

test('a run stops when the inventory is full of the player\'s own things, or the tool is gone', async () => {
  const row = { skill: 'Woodcutting', name: 'Trees', verb: 'Chopping', level: 1, kind: 'object', names: ['tree'], options: ['Chop down'],
    tools: [{ id: 1351, level: 1 }], toolName: 'an axe', supplies: [], product: 1511 };
  const full = withInventory(newPlayer(), [item(1351), ...Array(27).fill(0).map(() => item(2309))]);
  Object.assign(Runtime.start(full, { title: 'Trees', activity: row, script: Gather.script(row, { whenFull: 'drop' }) }), { site: { x: 3200, y: 3200, z: 0 } });
  await tick(3);
  assert.equal(Runtime.get(full), null);
  assert.ok(full.messages.some((text) => /full of your own things/.test(text)));
  assert.equal(full.received.length, 0, 'nothing was dropped');

  const noAxe = withInventory(newPlayer(), [item(2309)]);
  Object.assign(Runtime.start(noAxe, { title: 'Trees', activity: row, script: Gather.script(row, { whenFull: 'drop' }) }), { site: { x: 3200, y: 3200, z: 0 } });
  await tick(3);
  assert.equal(Runtime.get(noAxe), null);
  assert.ok(noAxe.messages.some((text) => /you need an axe/.test(text)));
});

test('loot: everything but what was unticked, unless it is worth the "always loot over" value; bones follow Bury', () => {
  const Fight = require('../plugins/tools/autoskill/Fight.AutoSkill');
  Fight.attach({ ...api, emitCustomEvent: (name, event) => {
    if (name === 'prayer:describe') event.source = { bones: [{ itemId: 526, option: 'Bury' }], ashes: [{ itemId: 592, option: 'Scatter' }] };
  } });
  const values = { 995: 1, 1617: 20000, 314: 2 };
  core.ItemDefinition = { forId: (id) => ({ getName: () => `Item ${id}`, getValue: () => values[id] ?? 0 }) };
  const settings = { bury: true, scatter: false, lootOver: 10000, skip: new Set([314, 1617, 526, 592]) };
  const drop = (id, amount = 1) => ({ id, amount });
  assert.equal(Fight.wanted(drop(995, 30), settings), true, 'a ticked drop is taken');
  assert.equal(Fight.wanted(drop(314, 15), settings), false, 'an unticked drop is left');
  assert.equal(Fight.wanted(drop(1617), settings), true, 'an unticked drop worth the limit is taken');
  assert.equal(Fight.wanted(drop(1617), { ...settings, lootOver: 0 }), false, 'with the limit off it is left');
  assert.equal(Fight.wanted(drop(526), settings), true, 'bones are picked up to bury though unticked');
  assert.equal(Fight.wanted(drop(592), settings), false, 'ashes are left when not scattered and unticked');
});

test('eating: at or under the chosen share of health the run eats; with no food it says so; never with the setting off', async () => {
  const Steps = require('../plugins/tools/autoskill/Steps.AutoSkill');
  Steps.attach({ ...api, emitCustomEvent: (name, event) => { if (name === 'food:describe') event.source = { foods: [{ itemId: 379 }] }; } });
  core.Skill.HITPOINTS = { getName: () => 'Hitpoints' };
  const player = withInventory(newPlayer(), [item(1351), item(379)]);
  player.getSkillManager = () => ({ getCurrentLevel: () => 50, getMaxLevel: () => 40 });
  let health = 30;
  player.getHitpoints = () => health;
  const run = Runtime.start(player, { title: 'Cows', activity: {}, script: () => new Promise(() => {}) });
  assert.equal(await Steps.eat(run, 50), null, 'above half health nothing is eaten');
  health = 20;
  assert.equal(await Steps.eat(run, 0), null, 'the setting off never eats');
  const eating = Steps.eat(run, 50);
  await tick(4);
  assert.equal(await eating, 'ate');
  assert.deepEqual(player.received.at(-1), { type: 'inventory_action', slot: 1, itemId: 379, widgetId: 3214, option: 'Eat' });
  player.drop(1);
  assert.equal(await Steps.eat(run, 50), 'none', 'hungry with nothing to eat');
  Runtime.stop(player, null);
});

test('the mouse: each click is shown to the player\'s client; the natural mouse gets there a tick before the click', async () => {
  const sent = [];
  core.encodePluginMessage = (channel, data) => ({ channel, data });
  core.ObjectDefinition = { forId: (id) => (id === 10820 ? { getSizeX: () => 2, getSizeY: () => 2 } : null) };
  const player = withInventory(newPlayer(), [item(1351)]);
  player.getSession = () => ({ sendClientPacket: (packet) => sent.push(packet) });
  let mode = 'fast';
  Runtime.setPointerMode(() => mode);
  const run = Runtime.start(player, { title: 'Trees', activity: {}, script: () => new Promise(() => {}) });

  // Fast: the cursor is told and the click is made at once.
  const chop = { type: 'object_option', id: 10820, x: 3190, y: 3200, action: 'Chop down' };
  Runtime.click(run, chop);
  assert.deepEqual(sent.splice(0), [{ channel: 'pointer', data: { op: 'move', target: { kind: 'tile', x: 3191, y: 3201, plane: 0, up: 0.4 }, colour: 'red' } }]);
  assert.equal(player.received.at(-1), chop);

  // What each kind of click points at.
  const targets = (packet) => Runtime.pointerMoves(player, packet).map((move) => [move.target, move.colour]);
  assert.deepEqual(targets({ type: 'move', worldX: 3200, worldY: 3210 }), [[{ kind: 'tile', x: 3200.5, y: 3210.5, plane: 0 }, 'yellow']]);
  assert.deepEqual(targets({ type: 'npc_option', index: 77 }), [[{ kind: 'npc', index: 77 }, 'red']]);
  assert.deepEqual(targets({ type: 'inventory_action', slot: 5, itemId: 379, widgetId: 3214, option: 'Eat' }), [[{ kind: 'widget', uid: 149 << 16, child: 5 }, 'red']]);
  assert.deepEqual(targets({ type: 'inventory_use_on', slot: 0, itemId: 1755, target: { kind: 'inventory', slot: 9, itemId: 1623 } }),
    [[{ kind: 'widget', uid: 149 << 16, child: 0 }, 'red'], [{ kind: 'widget', uid: 149 << 16, child: 9 }, 'red']]);
  assert.deepEqual(targets({ type: 'widget_action', widgetId: (12 << 16) | 13, slot: 40 }), [[{ kind: 'widget', uid: (12 << 16) | 13, child: 40 }, 'red']]);
  assert.deepEqual(targets({ type: 'widget_action', widgetId: (593 << 16) | 6, buttonNum: 1 }), [[{ kind: 'widget', uid: (593 << 16) | 6 }, 'red']]);
  assert.deepEqual(targets({ type: 'interface_close' }), [], 'Esc is not a click');

  // Natural: the cursor first; the click when the client says it has arrived, in order.
  mode = 'natural';
  const before = player.received.length;
  const eat = { type: 'inventory_action', slot: 0, itemId: 1351, widgetId: 3214, option: 'Wield' };
  const close = { type: 'interface_close' };
  Runtime.click(run, eat);
  Runtime.click(run, close);
  assert.deepEqual(sent.splice(0).map((packet) => packet.data), [{ op: 'move', target: { kind: 'widget', uid: 149 << 16, child: 0 }, colour: 'red', idle: true, id: 1 }]);
  let woke = false;
  Runtime.sleep(run, 1).then(() => { woke = true; }, () => {});
  await tick(2);
  assert.equal(player.received.length, before, 'nothing is clicked while the cursor is on its way');
  assert.equal(woke, false, 'and the script waits with it');
  const arrival = { player, channel: 'pointer', data: { op: 'arrived', id: 1 }, handled: false };
  emit('network:plugin-message', arrival);
  assert.equal(arrival.handled, true);
  await tick();
  assert.deepEqual(player.received.slice(before), [eat, close]);
  assert.equal(run.state, 'running', 'its own delayed clicks do not pause it');
  await tick();
  assert.equal(woke, true);
  // A client that never answers (nobody watching) holds a click three ticks at most.
  const unanswered = player.received.length;
  Runtime.click(run, eat);
  sent.length = 0;
  await tick(2);
  assert.equal(player.received.length, unanswered);
  await tick();
  assert.equal(player.received.at(-1), eat);

  // Natural only: the cursor waits over what comes next, once for each thing.
  const nextTree = { id: 10820, x: 3196, y: 3204 };
  Runtime.hover(run, nextTree);
  Runtime.hover(run, nextTree);
  assert.deepEqual(sent.splice(0).map((packet) => packet.data), [{ op: 'hover', target: { kind: 'tile', x: 3197, y: 3205, plane: 0, up: 0.4 } }]);
  mode = 'fast';
  Runtime.hover(run, { id: 10820, x: 3180, y: 3204 });
  assert.equal(sent.length, 0, 'the fast mouse only shows clicks');
  mode = 'natural';

  // Taking over drops the clicks still waiting and takes the cursor away.
  Runtime.click(run, eat);
  sent.length = 0;
  emit('player:world-input', { player, packet: { type: 'move' }, handled: false });
  assert.equal(run.state, 'paused');
  assert.deepEqual(sent.map((packet) => packet.data), [{ op: 'hide' }]);
  const count = player.received.length;
  await tick();
  assert.equal(player.received.length, count, 'the waiting click is never made');
  mode = 'off';
  Runtime.resume(player);
  Runtime.click(run, chop);
  assert.equal(sent.filter((packet) => packet.data.op === 'move').length, 0, 'off shows no cursor');
  Runtime.stop(player, null);
  Runtime.setPointerMode(() => 'off');
});

test('a typed request finds the activity it spells out, with or without its skill or what it does', () => {
  const { searchRows } = require('../plugins/tools/autoskill/Catalogue.AutoSkill');
  const row = (skill, verb, name, level = 1) => ({ skill, verb, name, level });
  const rows = [
    row('Prayer', 'Burying', "Alan's bones"), row('Prayer', 'Burying', 'Bones'), row('Prayer', 'Burying', 'Big bones'), row('Prayer', 'Scattering', 'Fiendish ashes'),
    row('Combat', 'Fighting', 'Gnome'), row('Combat', 'Fighting', 'Gnome child'), row('Agility', 'Running', 'Gnome Stronghold course'),
    row('Woodcutting', 'Chopping', 'Normal trees'), row('Woodcutting', 'Chopping', 'Willow trees', 30), row('Firemaking', 'Burning', 'Willow logs', 30),
    row('Mining', 'Mining', 'Iron rocks', 15), row('Smithing', 'Smelting', 'Iron bar', 15), row('Smithing', 'Smithing', 'Iron dagger', 15),
    row('Cooking', 'Cooking', 'Shrimps'), row('Fishing', 'Fishing', 'Shrimps'), row('Slayer', 'Slaying', 'Tasks from Turael'),
  ];
  const first = (query) => { const found = searchRows(rows, query)[0]; return found ? `${found.skill}: ${found.name}` : null; };
  assert.equal(first('bury bones'), 'Prayer: Bones');
  assert.equal(first('prayer bones'), 'Prayer: Bones');
  assert.equal(first('bones'), 'Prayer: Bones');
  assert.equal(first('big bones'), 'Prayer: Big bones');
  assert.equal(first("alan's bones"), "Prayer: Alan's bones");
  assert.equal(first('gnome'), 'Combat: Gnome');
  assert.equal(first('agility gnome'), 'Agility: Gnome Stronghold course');
  assert.equal(first('gnome course'), 'Agility: Gnome Stronghold course');
  assert.equal(first('fight gnome child'), 'Combat: Gnome child');
  assert.equal(first('chop willow'), 'Woodcutting: Willow trees');
  assert.deepEqual(searchRows(rows, 'willow').map((found) => found.skill).sort(), ['Firemaking', 'Woodcutting'], 'one word, two skills: both are offered');
  assert.equal(first('burn willow'), 'Firemaking: Willow logs');
  assert.equal(first('chop normal trees'), 'Woodcutting: Normal trees');
  assert.equal(first('mine iron'), 'Mining: Iron rocks');
  assert.equal(first('smelt iron'), 'Smithing: Iron bar');
  assert.equal(first('smelting iron bar'), 'Smithing: Iron bar');
  assert.equal(first('cook shrimps'), 'Cooking: Shrimps');
  assert.equal(first('fish shrimp'), 'Fishing: Shrimps');
  assert.equal(first('tasks from turael'), 'Slayer: Tasks from Turael');
  assert.equal(first('turael'), 'Slayer: Tasks from Turael');
  assert.equal(first('dragon'), null);
  assert.deepEqual(searchRows(rows, 'gnome').map((found) => found.skill), ['Combat', 'Combat', 'Agility'], 'the other meanings follow');
});

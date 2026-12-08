// From server/: node --test tests/autoskill-reach.test.cjs (after yarn build).
// Auto Skill on the real map: which places of a slayer task can be walked to, which monsters a
// fight picks with a fence about, and how long a gathering run waits on a slow rock.
const assert = require('node:assert/strict');
const path = require('node:path');
const { test, before } = require('node:test');
const { Server } = require('../dist/Server'); Server.installProductionPathResolver();
const { CachePipeline } = require('../dist/game/cache/CachePipeline');
const { PluginManager } = require('../dist/plugins/PluginManager');
const { Player } = require('../dist/game/entity/impl/player/Player');
const { PlayerSession } = require('../dist/net/PlayerSession');
const { NPC } = require('../dist/game/entity/impl/npc/NPC');
const { ObjectActionPacketListener } = require('../dist/net/packet/impl/ObjectActionPacketListener');
const unit = (name) => require(`../plugins/tools/autoskill/${name}.AutoSkill`);
const [Runtime, WorldIndex, Steps, Grounds, Fight, Slayer, Gather] = ['Runtime', 'WorldIndex', 'Steps', 'Grounds', 'Fight', 'Slayer', 'Gather'].map(unit);
const Data = require('../plugins/skills/slayer/Data.Slayer');
const State = require('../plugins/skills/slayer/State.Slayer');

const KARAMJA = { x: 2800, y: 3170, z: 0 };
const BURTHORPE = { x: 2931, y: 3536, z: 0 };
const inZoo = (tile) => Runtime.chebyshev(tile, { x: 2602, y: 3278 }) <= 12;
let core; let api; let nextIndex = 1700;
const npcs = [];

before(async () => {
  await CachePipeline.initialize(path.resolve(__dirname, '..'));
  core = PluginManager.getCoreApi(); core.RegionManager.init();
  for (const name of ['world/Travel', 'skills/Slayer', 'skills/Mining']) require(`../plugins/${name}.plugin`).register(PluginManager.createApi(`Reach${name}`));
  // Which items others may take once they are public.
  require('../plugins/items/ItemDefinitionLoader.plugin').register({ log() {}, onPlayerLogin() {}, registerContentEndpoint() {} });
  // Clicks go straight to the server's listeners; the test keeps them.
  const dispatchClientMessages = (player, [packet]) => {
    player.clicks.push(packet);
    if (packet.type === 'object_option') new ObjectActionPacketListener().executeAction(player, packet.id, packet.x, packet.y, undefined, packet.action);
    return true;
  };
  const real = PluginManager.createApi('ReachAutoSkill');
  api = Object.create(real, { core: { value: Object.create(core, { dispatchClientMessages: { value: dispatchClientMessages } }) } });
  for (const each of [Runtime, WorldIndex, Steps, Grounds, Fight, Slayer, Gather]) each.attach(api);
  WorldIndex.start(core, true);
});

function newPlayer(at) {
  const p = new Player(new PlayerSession({ kind: 'test', isOpen: () => true, send: () => true, close() {}, onData() {}, onError() {}, onClose() {} }));
  p.setUsername(`reach${nextIndex}`).setIndex(nextIndex++); p.setRegistered(true); p.setLocation(new core.Location(at.x, at.y, at.z));
  p.clicks = [];
  return p;
}

async function tick(p) {
  core.World.processCycle++; core.TaskManager.process();
  if (p) { p.getMovementQueue().process(); core.TaskManager.processRemainingWalkTo(); p.resetUpdating(); }
  for (let i = 0; i < 3; i++) await new Promise(setImmediate);
}

/** The promise's value and how many ticks it took. */
async function pump(promise, max = 2000) {
  let settled = null;
  promise.then((value) => { settled = { value }; }, (error) => { settled = { error }; });
  let ticks = 0;
  for (; ticks < max; ticks++) {
    await new Promise(setImmediate);
    if (settled) break;
    await tick();
  }
  assert.ok(settled, `still running after ${max} ticks`);
  if (settled.error) throw settled.error;
  return { value: settled.value, ticks };
}

const monkeyTask = () => [...Data.get().taskById.values()].find((task) => task.name === 'monkeys');

// A player with the task, as the Slayer plugin tells it.
function assigned(at) {
  const player = newPlayer(at);
  State.update(player, { slayer_master: 1, slayer_target_bossid: 0 }, { slayer_count: 20, slayer_count_original: 20, slayer_target: monkeyTask().id, slayer_area: 0 });
  return player;
}

test('a monkeys task: the caged ones in Ardougne zoo are no place, and the list is made once for everyone', async () => {
  const task = Slayer.currentTask(assigned(KARAMJA));
  assert.equal(task.name, 'monkeys');
  const { value: list } = await pump(Grounds.ofTask(task));
  const places = [...list.prefer, ...list.others];
  assert.ok(places.length > 10);
  assert.deepEqual(places.filter(inZoo), []);
  assert.deepEqual(places.filter((site) => site.locs.some(inZoo)), []);
  assert.deepEqual(places.filter((site) => Runtime.chebyshev(site, { x: 2755, y: 2750 }) <= 75), [], 'nor is Ape Atoll (slayer-places.json)');
  assert.equal(Grounds.ofTask(task), Grounds.ofTask(Slayer.currentTask(assigned(BURTHORPE))), 'a second player gets the same list');

  const { value: there } = await pump(Slayer.pickTarget({ player: newPlayer(KARAMJA) }, task));
  assert.ok(Runtime.chebyshev(there.site, KARAMJA) < 60, 'on Karamja the monkeys there are picked');
  assert.equal(there.site.exact, true);
});

test('a place this player has no way to is answered without a route search, and passed over', async () => {
  const player = newPlayer(BURTHORPE);
  const goal = { x: 2812, y: 3182, z: 0 };
  await pump(Runtime.estimate(player, BURTHORPE, goal));
  // The map is read now: the next player's answer takes no time.
  const { value, ticks } = await pump(Runtime.estimate(newPlayer(BURTHORPE), BURTHORPE, goal));
  assert.deepEqual(value, { cost: null, cutOff: true }, 'the ship to Karamja asks a fare');
  assert.ok(ticks <= 3, `${ticks} ticks`);
  // Five such places nearer than the one that can be reached, and only one try allowed.
  const islands = Array.from({ length: 5 }, (_, i) => ({ x: goal.x, y: goal.y + i, z: 0 }));
  const scorpions = { x: 3298, y: 3299, z: 0 };
  const far = (tile) => Runtime.chebyshev(tile, BURTHORPE);
  assert.ok(islands.every((island) => far(island) < far(scorpions)));
  const { value: site } = await pump(Runtime.pickSite(player, [...islands, scorpions], null, 1));
  assert.deepEqual([site?.x, site?.y], [scorpions.x, scorpions.y]);
});

test('a dungeon is reached by its ladder, though its tiles lie thousands away', async () => {
  const { value } = await pump(Runtime.estimate(newPlayer(BURTHORPE), BURTHORPE, { x: 3153, y: 9546, z: 0 }, { exact: true }), 300);
  assert.ok(value.cost > 0 && value.cost < 700, `Lumbridge Swamp Caves from Burthorpe: ${value.cost}`);
});

test('a task in one of Konar\'s areas has only the spawns in it', async () => {
  const brimhaven = (x, y) => x >= 2620 && x <= 2760 && y >= 9400 && y <= 9600;
  const task = { master: 8, name: 'moss giants', area: 'in Brimhaven Dungeon', counts: (id, at) => core.NpcDefinition.forId(id).getName() === 'Moss giant' && brimhaven(at.getX(), at.getY()) };
  const { value } = await pump(Grounds.ofTask(task));
  assert.ok(value.others.length > 0);
  assert.ok(value.others.every((site) => brimhaven(site.x, site.y)));
});

test('slayer-places.json: an excluded place is dropped, a preferred one tried first', () => {
  const sites = [{ x: 100, y: 100, z: 0 }, { x: 200, y: 200, z: 0 }, { x: 200, y: 200, z: 1 }];
  assert.deepEqual(Grounds.arrange(sites), { prefer: [], others: sites });
  const rules = { exclude: [{ x: 105, y: 100, z: 0, radius: 5 }], prefer: [{ x: 200, y: 201, z: 1, radius: 2 }] };
  assert.deepEqual(Grounds.arrange(sites, rules), { prefer: [sites[2]], others: [sites[1]] });
});

const CHICKEN = 1174;
function chicken(x, y) {
  const npc = NPC.create(CHICKEN, new core.Location(x, y, 0));
  core.World.getNpcs().add(npc);
  npc.setRegistered?.(true);
  npcs.push(npc);
  return npc;
}

// The farm east of the Lum: a fence along x 3236 with its gate (3236, 3295) shut.
const OUTSIDE = { x: 3238, y: 3298, z: 0 };

test('a chicken behind the fence is not attacked: a farther one that can be walked up to is', async () => {
  const penned = chicken(3235, 3298);
  const player = newPlayer(OUTSIDE);
  const run = { player, site: OUTSIDE, unreachable: new WeakMap() };
  const ids = new Set([CHICKEN]);
  assert.deepEqual(Fight.target(run, ids), { npc: null, behind: penned });
  const free = chicken(3240, 3291);
  assert.deepEqual(Fight.target(run, ids), { npc: free, behind: null });
  // From inside the pen it is the other way round.
  player.setLocation(new core.Location(3233, 3298, 0));
  assert.equal(Fight.target(run, ids).npc, penned);
  player.setLocation(new core.Location(OUTSIDE.x, OUTSIDE.y, 0));
  core.World.getNpcs().remove(free);

  // Loot behind the fence is left lying too.
  assert.equal(Grounds.reachOf(player).item({ x: 3235, y: 3298, z: 0 }), false);
  assert.equal(Grounds.reachOf(player).item({ x: 3240, y: 3291, z: 0 }), true);

  // With only the penned one left: no Attack click, but a way round through the gate.
  const started = Runtime.start(player, { title: 'Chickens', activity: {}, script: async (r) => { await Runtime.sleep(r, 1); await Fight.fightStep(r, ids, 'chickens'); } });
  Fight.prepare(started, player, {});
  Object.assign(started, { site: OUTSIDE, bank: null });
  for (let i = 0; i < 60 && !player.clicks.length; i++) await tick(player);
  Runtime.stop(player, null);
  assert.ok(player.clicks.length > 0, 'it sets off');
  assert.deepEqual(player.clicks.filter((packet) => packet.type === 'npc_option'), []);
  for (const npc of npcs) core.World.getNpcs().remove(npc);
});

test('loot is the player\'s own: not item spawns, others\' drops or what they dropped themselves', () => {
  const { ItemOnGround, State: Seen } = require('../dist/game/entity/impl/grounditem/ItemOnGround');
  const { ItemOnGroundManager, Item, Location, ItemIdentifiers: { FEATHER, BONES, EGG } } = core;
  const at = new Location(3240, 3291, 0);
  const [player, other] = [newPlayer({ x: 3240, y: 3291, z: 0 }), newPlayer({ x: 3240, y: 3291, z: 0 })];
  const lay = (owner, id, amount = 1) => ItemOnGroundManager.registerLocation(owner, new Item(id, amount), at.clone(), undefined, { public: true, despawnDelay: 200 }).getId();
  lay(player, BONES);
  const run = Runtime.start(player, { title: 'Chickens', activity: {}, script: () => new Promise(() => {}) });
  Fight.prepare(run, player, {});
  ItemOnGroundManager.register(new ItemOnGround(Seen.SEEN_BY_EVERYONE, null, at.clone(), new Item(EGG, 1), true, 50, null, true));
  lay(other, FEATHER, 5);
  lay(other, BONES);
  assert.ok(Steps.groundItems(player, 10).length >= 4, 'all of it can be seen and taken');
  assert.deepEqual(Fight.ownLoot(run), []);

  ItemOnGroundManager.registers(player, new Item(EGG, 1));
  PluginManager.emitCustomEvent('item:discarded', { player, item: new Item(EGG, 1) });
  assert.deepEqual(Fight.ownLoot(run), [], 'dropped by hand during the run');

  const feathers = lay(player, FEATHER, 3);
  const bones = lay(player, BONES);
  assert.deepEqual(Fight.ownLoot(run).map((item) => item.stackId), [feathers, bones], 'the kill\'s drops, though others\' lie on the tile');
  Steps.take(run, Fight.ownLoot(run)[0]);
  assert.deepEqual(player.clicks.at(-1), { type: 'ground_item_action', itemId: FEATHER, x: 3240, y: 3291, stackId: feathers, option: 'Take' });
  Runtime.stop(player, null);
});

test('a slow rock is clicked once and waited for, with a bronze pickaxe\'s 8 ticks between swings', async () => {
  const stand = { x: 3285, y: 3365, z: 0 };
  const player = newPlayer(stand);
  player.getInventory().adds(core.ItemIdentifiers.BRONZE_PICKAXE, 1);
  const row = { skill: 'Mining', name: 'Tin rocks', verb: 'Mining', level: 1, kind: 'object', names: ['Tin rocks', 'Copper rocks'], options: ['Mine'],
    tools: [{ id: core.ItemIdentifiers.BRONZE_PICKAXE, level: 1 }], toolName: 'a pickaxe', supplies: [], product: core.ItemIdentifiers.TIN_ORE };
  const random = Math.random;
  Math.random = () => 0.999;
  try {
    const run = Runtime.start(player, { title: 'Tin', activity: row, script: Gather.script(row, { whenFull: 'drop' }) });
    Object.assign(run, { site: stand });
    for (let i = 0; i < 80; i++) await tick(player);
    const mined = player.clicks.filter((packet) => packet.type === 'object_option');
    assert.equal(mined.length, 1, 'one click in 80 ticks of missing');
    assert.equal(Runtime.gathering(player), true);
    assert.equal(run.unreachable?.size ?? 0, 0, 'and the rock is not called unreachable');

    // Something stops the character: the same rock is clicked again.
    PluginManager.emitCustomEvent('player:interaction-cleared', { player });
    assert.equal(Runtime.gathering(player), false);
    for (let i = 0; i < 12; i++) await tick(player);
    const again = player.clicks.filter((packet) => packet.type === 'object_option');
    assert.equal(again.length, 2);
    assert.deepEqual([again[1].x, again[1].y], [mined[0].x, mined[0].y]);

    // Mined out: on to the next rock.
    Math.random = () => 0.1;
    for (let i = 0; i < 25; i++) await tick(player);
    const next = player.clicks.filter((packet) => packet.type === 'object_option')[2];
    assert.ok(next && (next.x !== mined[0].x || next.y !== mined[0].y));
    assert.equal(run.unreachable?.size ?? 0, 0);
  } finally {
    Math.random = random;
    Runtime.stop(player, null);
  }
});

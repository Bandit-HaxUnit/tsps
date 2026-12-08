// From server/: node --test tests/autoskill-stats.test.cjs
// What the Auto Skill status box says about a run: rates over running time only, the way to the
// next level, the line that fits the activity, and the box's own drawing of them.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const Stats = require('../plugins/tools/autoskill/Stats.AutoSkill');
const Steps = require('../plugins/tools/autoskill/Steps.AutoSkill');

const SKILLS = ['Attack', 'Hitpoints', 'Woodcutting', 'Slayer'].map((name, index) => ({ getName: () => name, getIndex: () => index }));
// Level n begins at (n - 1) * 1000 xp.
const SkillManager = { getLevelForExperience: (xp) => Math.min(99, Math.floor(xp / 1000) + 1), getExperienceForLevel: (level) => (level - 1) * 1000 };
const core = { Skill: { values: () => SKILLS }, SkillManager, ItemDefinition: { forId: (id) => ({ getValue: () => (id === 995 ? 1 : 50), getName: () => `Item ${id}` }) } };
Stats.attach({ core });
Steps.attach({ core, emitCustomEvent() {}, onCustomEvent() {} });

const START = 1_000_000_000_000;
const MINUTE = 60000;
function newRun(kind, extra = {}) {
  const xp = new Map();
  const player = { getSkillManager: () => ({ getExperience: (skill) => 41500 + (xp.get(skill.getName()) ?? 0) }), getInventory: () => ({ getItems: () => [] }), getEquipment: () => ({ getItems: () => [] }) };
  return { player, activity: { kind }, state: 'running', startedAt: START, activeMs: 0, activeSince: START, xp, items: new Map(), trips: 0, kills: 0, ...extra };
}

test('a rate waits for enough running time, and leaves paused time out', () => {
  const run = newRun('object');
  run.xp.set('Woodcutting', 300);
  run.items.set(1519, 12);
  let stats = Stats.of(run, START + MINUTE);
  assert.equal(stats.xp, 'Woodcutting 300 xp | -', 'one minute in, a rate would be a guess');
  assert.equal(stats.activity, '12 items (-)');
  assert.equal(stats.time, '1m');
  // Ten minutes running, then paused for an hour.
  Object.assign(run, { state: 'paused', activeMs: 10 * MINUTE });
  run.xp.set('Woodcutting', 5000);
  run.items.set(1519, 200);
  run.trips = 2;
  stats = Stats.of(run, START + 70 * MINUTE);
  assert.equal(stats.xp, 'Woodcutting 5,000 xp | 30.0k/h');
  assert.equal(stats.rate, '30.0k/h');
  assert.equal(stats.activity, '200 items (1,200/h) | 2 trips');
  assert.equal(stats.time, '10m', 'the clock is the running time');
  assert.equal(stats.skill, 'Woodcutting');
});

test('the bar and the line under it are the way to the next level', () => {
  const run = newRun('object', { activeMs: 30 * MINUTE, state: 'paused' });
  run.xp.set('Woodcutting', 1000); // 41,500 -> 42,500: half way through level 43, at 2,000 xp an hour
  const stats = Stats.of(run, START);
  assert.equal(stats.bar, 0.5);
  assert.equal(stats.level, '500 xp to 44 | 15m');
  const fresh = Stats.of(newRun('object'), START + MINUTE);
  assert.deepEqual([fresh.skill, fresh.xp, fresh.bar, fresh.level], [null, 'No xp yet', 0, '']);
});

test('a fight shows its skills in turn, kills, loot value and food; slayer what is left of the task', () => {
  const run = newRun('slayer', { activeMs: 60 * MINUTE, state: 'paused', kills: 30 });
  run.xp.set('Attack', 4000).set('Hitpoints', 1300).set('Slayer', 900);
  run.items.set(526, 10).set(995, 250);
  const seen = new Set();
  for (let turn = 0; turn < 3; turn++) seen.add(Stats.of(run, START + turn * Stats.ROTATE_MS).skill);
  assert.deepEqual([...seen].sort(), ['Attack', 'Slayer'], 'Hitpoints comes with every fight and is left out');
  const emit = (name, request) => { if (name === 'slayer:current-task') request.task = { count: 31 }; };
  assert.equal(Stats.of(run, START, emit).activity, '31 left (30/h) | 750 gp | food 0');
  run.activity.kind = 'fight';
  assert.equal(Stats.of(run, START, emit).activity, '30 kills (30/h) | 750 gp | food 0');
});

test('a course counts laps and marks; a timed run counts down', () => {
  const run = newRun('course', { activeMs: 30 * MINUTE, state: 'paused', trips: 20, stopAt: START + 42 * MINUTE });
  run.items.set(11849, 3);
  const stats = Stats.of(run, START);
  assert.equal(stats.activity, '20 laps (40/h) | 3 marks');
  assert.equal(stats.time, '42m left');
});

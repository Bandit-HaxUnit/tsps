// The Fractured Archive as the boss fighter plays it: what each room tells it, and where it stands for that.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot } = require("./helpers/scenario.cjs");
const Ocellus = require("../plugins/bots/bot-scripts/boss-fighter/archive/Ocellus.BotScripts");
const Ezekiel = require("../plugins/bots/bot-scripts/boss-fighter/archive/Ezekiel.BotScripts");
const Guardian = require("../plugins/bots/bot-scripts/boss-fighter/archive/Guardian.BotScripts");
const Shop = require("../plugins/bots/bot-scripts/boss-fighter/raid/Shop.BotScripts");

let core;
let Room;
let archive;
const at = (x, y, z = 1) => new core.Location(x, y, z);
const body = (tile, size = 1) => ({ getLocation: () => at(tile.x, tile.y), getSize: () => size, setMobileInteraction() {}, performAnimation() {}, isNpc: () => size > 1, isPlayer: () => size === 1 });
const keys = (tiles) => [...tiles].map((tile) => (typeof tile === "string" ? tile : `${tile.x},${tile.y}`)).sort();

test.before(async () => {
  core = await boot();
  require("../plugins/minigames/tfa/Shared.FracturedArchive").bind({ core, emitCustomEvent() {} });
  Room = require("../plugins/minigames/tfa/Ocellus.FracturedArchive");
  ({ archive } = require("../plugins/minigames/tfa/Facts.FracturedArchive").bossFight(core));
});

/** The tiles one of his swings hits, by the content itself. */
function struck(swing, him, target) {
  let hit = null;
  const room = {
    boss: body(him, 3), current: Room.p3Quadrant({ x: him.x + 1, y: him.y + 1 }), tankOf: () => body(target), bossCentre: () => ({ x: him.x + 1, y: him.y + 1 }), addDegen() {},
    at: (_ticks, run) => { if (/hitOn/.test(String(run))) run(); }, hitOn: (tiles) => { hit = tiles; },
  };
  Room.OcellusRoom.prototype[swing].call(room, body(target));
  return keys(hit);
}

test("the tiles of Ocellus' cut and of his wave are the content's own", () => {
  const him = { x: 4132, y: 5666, size: 3 };
  const here = (id) => {
    const [x, y] = id.split(",").map(Number);
    return Room.inArena({ x, y }) && Room.p3Quadrant({ x, y }) === Room.p3Quadrant({ x: him.x + 1, y: him.y + 1 });
  };
  for (const target of [{ x: 4131, y: 5667 }, { x: 4135, y: 5667 }, { x: 4133, y: 5669 }, { x: 4133, y: 5665 }, { x: 4131, y: 5669 }, { x: 4136, y: 5670 }]) {
    assert.deepEqual(keys(Ocellus.cut(him, target, archive.rooms.ocellus.slash.deep)).filter(here), struck("slash", him, target), `cut at ${target.x},${target.y}`);
    const wave = keys(Ocellus.wave(him, target, archive.rooms.ocellus.wave.steps)).filter(here);
    for (const tile of struck("superiorSlash", him, target)) assert.ok(wave.includes(tile), `wave at ${target.x},${target.y} hits ${tile}`);
  }
});

test("each quarter of his floor is the content's", () => {
  for (const name of archive.rooms.ocellus.clockwise) {
    const { minX, maxX, minY, maxY } = Ocellus.quarter(archive.rooms.ocellus, name);
    for (const x of [minX, maxX]) for (const y of [minY, maxY]) assert.equal(Room.p3Quadrant({ x, y }), name, `${name}: ${x},${y}`);
  }
});

test("behind Ezekiel is where his cleave does not reach, whoever he is after", () => {
  const { EzekielRoom } = require("../plugins/minigames/tfa/Ezekiel.FracturedArchive");
  const him = { x: 4060, y: 5534, size: 3 };
  const ring = [];
  for (let x = him.x - 1; x <= him.x + 3; x++) for (let y = him.y - 1; y <= him.y + 3; y++) if (x < him.x || x > him.x + 2 || y < him.y || y > him.y + 2) ring.push({ x, y });
  for (const toward of ring) {
    const cut = keys(EzekielRoom.prototype.cleaveTiles.call({ ezekiel: body(him, 3) }, toward));
    assert.deepEqual(keys(ring.filter(({ x, y }) => !Ezekiel.behind(him, toward, x, y))), cut, `after ${toward.x},${toward.y}`);
  }
});

test("a battery out of sight is remembered until it is seen to be gone", () => {
  const { battery } = archive.rooms.guardian;
  const known = {};
  const one = { id: battery.npc, x: 4139, y: 5592, size: 1 };
  const look = (me, npcs) => Guardian.batteries({ room: { battery }, known, npcs, me }).length;
  assert.equal(look({ x: 4130, y: 5592 }, [one]), 1);
  assert.equal(look({ x: 4119, y: 5592 }, []), 1, "too far to see it");
  assert.equal(look({ x: 4130, y: 5592 }, []), 0, "it is not there any more");
});

test("the Quartermaster's list is read as the shop that is open shows it, and only what is short is bought", () => {
  const { stocks, items, buy, interface: screen } = archive.supplies;
  const [before, after] = Object.keys(stocks);
  const buys = (row, restores) => {
    const clicks = [];
    const bag = Array.from({ length: restores }, () => ({ id: 3024 }));
    const sdk = {
      data: { server: { potionName: (id) => ({ 3024: "Super restore", 6685: "Saradomin brew" })[id] ?? null, isFood: () => false } },
      client: { read: { getInventory: () => bag, getVarbit: () => 10, getVarp: () => Number(row), isInterfaceOpen: (id) => id === screen }, write: { clickComponentWithOption: (...click) => clicks.push(click) } },
    };
    assert.equal(Shop.buys({ sdk }, archive.supplies, {}, 1, () => assert.fail("it is open")), true);
    return clicks[0];
  };
  const slot = (row, id) => stocks[row].find((entry) => entry.id === id).slot;
  assert.notEqual(slot(before, 3024), slot(after, 3024), "once somebody has died everything is one place on");
  for (const row of [before, after]) {
    assert.deepEqual(buys(row, 2), [items, buy, slot(row, 3024), 3024]);
    assert.deepEqual(buys(row, 9), [items, buy, slot(row, 6685), 6685]);
  }
});

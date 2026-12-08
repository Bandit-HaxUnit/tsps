// From server/: node --test tests/autoskill-window.test.cjs
// The Auto Skill window on a fake core: its dropdowns as the client's runtime is told of them,
// where each setting's list opens, what a choice changes, and the names its places get.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const Window = require('../plugins/tools/autoskill/Window.AutoSkill');
const Options = require('../plugins/tools/autoskill/Options.AutoSkill');
const Places = require('../plugins/tools/autoskill/Places.AutoSkill');
const Runtime = require('../plugins/tools/autoskill/Runtime.AutoSkill');
const Catalogue = require('../plugins/tools/autoskill/Catalogue.AutoSkill');

const buttons = new Map();
let declaration = null;
const SKILLS = ['Attack', 'Slayer', 'Thieving', 'Agility', 'Woodcutting', 'Mining', 'Fishing', 'Cooking', 'Firemaking', 'Smithing', 'Crafting', 'Fletching', 'Herblore', 'Prayer', 'Runecrafting']
  .map((name, index) => ({ getName: () => name, getIndex: () => index }));
const LABELS = [
  { text: 'Varrock', x: 3212, y: 3424, plane: 0, size: 1 }, { text: 'Lumbridge', x: 3222, y: 3218, plane: 0, size: 1 },
  { text: 'Mining Guild', x: 3046, y: 3340, plane: 0, size: 0 }, { text: 'Falador', x: 2964, y: 3378, plane: 0, size: 1 },
  { text: 'Kingdom of Misthalin', x: 3230, y: 3300, plane: 0, size: 2 }, { text: 'River Lum', x: 3240, y: 3260, plane: 0, size: 0 },
  { text: 'Beware of the scorpions', x: 3290, y: 3300, plane: 0, size: 0 },
];
const core = {
  World: { getProcessCycle: () => 0 }, Task: class {}, TaskManager: { submit() {} },
  Skill: { values: () => SKILLS },
  CacheDefinitions: { getEnumValues: () => new Map(SKILLS.map((_, index) => [index, 200 + index])) },
  worldMapLabels: () => LABELS,
};
const api = {
  core, log() {}, emitCustomEvent() {}, onCustomEvent() {}, onPlayerLogout() {}, persistAttribute() {},
  registerCustomInterface: (value) => { declaration = value; },
  onInterfaceActionButton: (uids, handler) => { for (const id of uids) buttons.set(id, handler); },
};
Runtime.attach(api);
Places.attach(api);
Window.attach(api, { ready: async () => {} });

const GROUP = Window.GROUP_ID;
const widget = (component) => declaration.widgets.find((entry) => entry.uid === Window.uid(component));
const order = (component) => declaration.widgets.findIndex((entry) => entry.uid === Window.uid(component));

function newPlayer() {
  const attributes = new Map();
  const player = {
    texts: new Map(), hiddenStates: new Map(), positions: new Map(), messages: [],
    getAttribute: (key) => attributes.get(key), setAttribute: (key, value) => attributes.set(key, value),
    getInterfaceId: () => GROUP, setInterfaceId() {},
    getLocation: () => ({ getX: () => 3222, getY: () => 3218, getZ: () => 0 }),
    getFrameUpdater: () => ({ clear() {} }),
    getSkillManager: () => ({ getCombatLevel: () => 50, getMaxLevel: () => 50 }),
    getInventory: () => ({ getItems: () => [] }),
    getPacketSender: () => sender,
  };
  const sender = {
    sendInterfaceRemoval() {}, sendSubInterface() {}, sendItemOnInterfaces() {}, sendMessage: (text) => player.messages.push(text),
    sendString: (text, id) => player.texts.set(id, text),
    sendInterfaceDisplayState: (id, hide) => player.hiddenStates.set(id, hide),
    sendInterfacePosition: (id, x, y) => player.positions.set(id, { x, y }),
  };
  return player;
}
const press = (player, component, slot = 0) => buttons.get(Window.uid(component))({ player, slot });

test('each dropdown is declared with a box, a label and a list of its options, drawn last', () => {
  assert.equal(declaration.dropdowns.length, 8);
  const lastPlain = Math.max(order(Window.C.GO_LABEL), order(Window.C.STATUS));
  for (const dropdown of declaration.dropdowns) {
    const [box] = dropdown.components;
    assert.deepEqual(widget(box).actions, ['Select'], 'the box is what is clicked');
    assert.equal(widget(dropdown.layer).hidden, true, 'the list starts closed');
    assert.ok(order(dropdown.layer) > lastPlain, 'a list is drawn over the rest of the window');
    assert.ok(dropdown.optionCount >= 2 && dropdown.optionCount <= 6);
    for (let option = 0; option < dropdown.optionCount; option++) {
      assert.deepEqual(widget(dropdown.optionStart + option).actions, ['Select']);
      assert.ok(widget(dropdown.optionLabelStart + option).text, 'every option has its text');
    }
    if (dropdown.optionCount < 6) assert.equal(widget(dropdown.optionStart + dropdown.optionCount), undefined, 'and no more than its options');
    assert.equal(widget(dropdown.label).text, widget(dropdown.optionLabelStart).text, 'the box shows an option\'s own text');
    const list = widget(dropdown.layer);
    assert.ok(list.rawY >= 0 && list.rawY + list.height <= 316 && list.rawX + list.width <= 494, 'a list opens inside the window');
  }
  assert.equal(declaration.toggles.length, 7, 'the tick boxes flip on the client');
});

test('a choice is kept, shown, and a click on the box steps to the next for a client without dropdowns', () => {
  const player = newPlayer();
  Window.open(player);
  const mouse = declaration.dropdowns[6];
  assert.equal(player.texts.get(Window.uid(mouse.label)), 'Fast');
  press(player, mouse.optionStart + 1);
  assert.equal(Options.of(player).mouse, 'natural');
  assert.equal(player.texts.get(Window.uid(mouse.label)), 'Natural');
  assert.match(player.texts.get(Window.uid(Window.C.MOUSE_NOTE)), /gets there first/);
  press(player, mouse.components[0]);
  assert.equal(Options.of(player).mouse, 'off');
  press(player, mouse.components[0]);
  assert.equal(Options.of(player).mouse, 'fast', 'and round again');
  const over = declaration.dropdowns[7];
  press(player, over.optionStart + 2);
  assert.equal(Options.of(player).lootOver, 5000);
});

test('a place is named by the map label beside it, else by the way from the nearest town', () => {
  assert.equal(Places.nameOf({ x: 3040, y: 3335, z: 0 }), 'Mining Guild');
  assert.equal(Places.nameOf({ x: 3224, y: 3225, z: 0 }), 'Lumbridge');
  assert.equal(Places.nameOf({ x: 3285, y: 3365, z: 0 }), 'South-east of Varrock');
  assert.equal(Places.nameOf({ x: 3290, y: 3302, z: 0 }), 'North-east of Lumbridge', 'a remark on the map names nothing');
  assert.equal(Places.nameOf({ x: 2960, y: 3380 + 6400, z: 0 }), 'Falador', 'a cave is named for the town over it');
  assert.equal(Places.nameOf({ x: 3040, y: 3335 + 6400, z: 0 }), 'South-east of Falador', 'and not for a building over it');
  assert.equal(Places.nameOf({ x: 9000, y: 9000, z: 0 }), 'Unmapped place');
  assert.equal(Places.short('South-east of Varrock'), 'SE of Varrock');
  assert.equal(Places.short('Northern Tundras'), 'Northern Tundras');
  const site = (x, y) => ({ x, y, z: 0, count: 3 });
  const listed = Places.list([site(3285, 3365), site(3290, 3370), site(3140, 3500), site(3290, 3480)]);
  assert.deepEqual(listed.map((place) => place.name), ['South-east of Varrock', 'North-west of Varrock', 'North-east of Varrock'],
    'a place the grid cut in two is listed once');
});

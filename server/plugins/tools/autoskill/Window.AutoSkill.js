// The Auto Skill window, on the main modal. Three views in one frame:
//
//   skills    a grid of skill tiles; a click opens that skill's activities
//   browse    search, sort and filters over the list on the left; the picked activity's details
//             on the right, one row a setting: a dropdown for a choice of a few, a row that
//             opens its own view for the long ones ("Loot  Takes 28 of 39 drops  >")
//   loot      in place of the detail rows: tick boxes for bones, ashes and each drop
//   where     in place of the detail rows: the places the activity can be done at
//
// Dropdowns and tick boxes answer on the client at once (the runtime's `dropdowns` and
// `toggles`); the server hears the choice. A client without them sends the click on a
// dropdown's box, which steps to the next value.
//
// Along the bottom: what the character is doing, and the Start / Stop button.
//
// It stays open while the character works (lifecycle below), and its clicks are widget actions,
// which never count as the player taking over. The list is the shared custom-interface
// runtime's: it filters as the player types and shows the picked row's title at once; the
// server fills in the detail rows a moment later, since they depend on the player.
const { FLAG_OP1, TYPE_GRAPHIC, TYPE_RECTANGLE, TYPE_TEXT, createWidgetGroup } = require("../../interface/widgetGroup");
const Runtime = require("./Runtime.AutoSkill");
const Catalogue = require("./Catalogue.AutoSkill");
const WorldIndex = require("./WorldIndex.AutoSkill");
const Activities = require("./Activities.AutoSkill");
const Options = require("./Options.AutoSkill");
const Places = require("./Places.AutoSkill");

const GROUP_ID = 30640;
const MAIN_MODAL_UID = (161 << 16) | 16;
const FRAME_TITLE_SCRIPT = 227;
const CLOSE_ON_INTERFACE_CLOSE_ATTRIBUTE = "interface:close-on-interface-close";
const SKILL_ICON_ENUM = 255;
const TICK_EMPTY_SPRITE = 697;
const TICK_SET_SPRITE = 699;
// The Settings interface's dropdown: its backing, its two border lines and the arrow at its right.
const DROPDOWN_BACKING_SPRITE = 297;
const DROPDOWN_ARROW_SPRITE = 788;
const DROPDOWN_EDGE = 0x0e0e0c;
const DROPDOWN_INNER = 0x474745;
const DROPDOWN_TEXT = 0xff981f;
const DROPDOWN_HEIGHT = 19;
const OPTION_HEIGHT = 15;

// The tiles of the skills view, in reading order. `icon` is the skill whose icon the tile shows.
const TILES = [
  { skill: "Combat", icon: "Attack" }, { skill: "Slayer" }, { skill: "Thieving" }, { skill: "Agility" },
  { skill: "Woodcutting" }, { skill: "Mining" }, { skill: "Fishing" }, { skill: "Cooking" },
  { skill: "Firemaking" }, { skill: "Smithing" }, { skill: "Crafting" }, { skill: "Fletching" },
  { skill: "Herblore" }, { skill: "Prayer" }, { skill: "Runecrafting", label: "Runecraft" },
];
const SORTS = [{ key: "level", label: "Level" }, { key: "name", label: "Name" }];

// Every choice of a few: the values it may have and what each is called. `then` redraws what the choice changes.
const CHOICES = {
  train: { values: ["", "accurate", "aggressive", "defensive", "controlled"], labels: ["As you have it set", "Attack (accurate)", "Strength (aggressive)", "Defence (defensive)", "Shared (controlled)"] },
  eatAt: { values: [50, 70, 30, 0], labels: ["Eat below 50%", "Eat below 70%", "Eat below 30%", "Never eat"] },
  whenFull: { values: ["bank", "drop"], labels: ["Bank by itself", "Drop it"] },
  fullLoot: { values: ["bank", "stay"], labels: ["Bank by itself", "Stop looting"] },
  stopAfter: { values: [0, 30, 60, 120, 240], labels: ["Until I stop", "After 30 minutes", "After 1 hour", "After 2 hours", "After 4 hours"] },
  sort: { values: SORTS.map((_, index) => index), labels: SORTS.map((sort) => sort.label) },
  mouse: { values: ["fast", "natural", "off"], labels: ["Fast", "Natural", "Off"] },
  lootOver: { values: Options.OVER_STEPS, labels: Options.OVER_STEPS.map(Options.overLabel) },
};
const CHOICE_KEYS = Object.keys(CHOICES);
// A dropdown's components, from its own base: the box in the window, and the list it opens.
const D = { CONTROL: 0, BOX: 1, EDGE: 2, INNER: 3, LABEL: 4, ARROW: 5, LIST: 6, LIST_BACK: 7, LIST_EDGE: 8, LIST_INNER: 9, OPTION: 10, OPTION_LABEL: 16, SIZE: 24 };
const MAX_OPTIONS = D.OPTION_LABEL - D.OPTION;
const DROPDOWN_START = 300;
const dropdownBase = (key) => DROPDOWN_START + CHOICE_KEYS.indexOf(key) * D.SIZE;
const listHeight = (key) => CHOICES[key].labels.length * OPTION_HEIGHT + 4;

const ROW_SLOTS = 9;
const ROW_HEIGHT = 22;
const DETAIL_SLOTS = 8;
const DETAIL_HEIGHT = 21;
const DETAIL_VALUE_X = 66;
const DROP_SLOTS = 4;
const PLACE_SLOTS = 4;
// Rows of details that leave room under them for the note.
const NOTE_UNDER_ROWS = 6;
const PLACE_HEIGHT = 36;
const WINDOW_HEIGHT = 316;
const LIST = { x: 12, y: 96, width: 222, height: 176 };
const PANEL = { x: 258, y: 54, width: 224, height: 218 };
const FOOTER_Y = 280;
// A widget text carries 64 KB at most, so a long skill's rows go out in parts.
const DATA_PART_BYTES = 48000;

const C = {
  ROOT: 0, FRAME: 1, SKILLS: 2, BROWSE: 3, STATUS: 4, GO_EDGE: 5, GO: 6, GO_LABEL: 7, HALT: 8, HALT_LABEL: 9,
  SKILLS_TITLE: 10, MOUSE_CAPTION: 11, MOUSE_NOTE: 14, TILE: 20, TILE_ICON: 50, TILE_LABEL: 80,
  SEARCH_BOX: 110, SEARCH_INPUT: 111, DATA: 112, DATA_2: 113, DATA_3: 114, DATA_4: 115,
  BACK: 117, BACK_LABEL: 118, SKILL_NAME: 119,
  NEAR: 122, NEAR_LABEL: 123, TASK: 124, TASK_LABEL: 125, HIDE_EMPTY: 126, HIDE_SET: 127, HIDE_LABEL: 128,
  LIST_BACK: 129, LIST_VIEW: 130, LIST_SCROLLBAR: 131, COUNT: 132,
  ROW_BACK: 140, ROW_ICON: 150, ROW_LABEL: 160, ROW_RIGHT: 170,
  PANEL: 180, PANEL_ICON: 181, PANEL_TITLE: 182, PANEL_SUBTITLE: 183, PANEL_LINE: 184, PANEL_HINT: 185,
  DETAILS: 186, LOOT: 187, NOTE: 188,
  DETAIL_BACK: 190, DETAIL_CAPTION: 200, DETAIL_VALUE: 210, DETAIL_ARROW: 220,
  LOOT_BACK: 232, LOOT_BACK_LABEL: 233, LOOT_TITLE: 234, PAGE_PREV: 235, PAGE: 236, PAGE_NEXT: 237,
  OVER_CAPTION: 238,
  BURY_EMPTY: 242, BURY_SET: 243, BURY_LABEL: 244, SCATTER_EMPTY: 245, SCATTER_SET: 246, SCATTER_LABEL: 247,
  DROP_BACK: 250, DROP_EMPTY: 255, DROP_SET: 260, DROP_ICON: 265, DROP_NAME: 270, DROP_RARITY: 275,
  // 300-491: the dropdowns (DROPDOWN_START)
  WHERE: 540, WHERE_BACK: 541, WHERE_BACK_LABEL: 542, WHERE_TITLE: 543, WHERE_PREV: 544, WHERE_PAGE: 545, WHERE_NEXT: 546,
  PLACE_BACK: 550, PLACE_NAME: 555, PLACE_INFO: 560, PLACE_TICK: 565,
};
const DATA_COMPONENTS = [C.DATA, C.DATA_2, C.DATA_3, C.DATA_4];

const uid = (component) => (GROUP_ID << 16) | component;
const uids = (...components) => components.map(uid);
const hidden = { hidden: true, isHidden: true };
const press = (action) => ({ flags: FLAG_OP1, actions: [action] });
const text = (x, y, width, height, extra = {}) => ({ type: TYPE_TEXT, rawX: x, rawY: y, rawWidth: width, rawHeight: height,
  width, height, text: "", fontId: 495, textColor: 0xd8ccb4, textShadowed: true, lineHeight: 13, yTextAlignment: 1, ...extra });
const box = (x, y, width, height, extra = {}) => ({ type: TYPE_RECTANGLE, rawX: x, rawY: y, rawWidth: width, rawHeight: height,
  width, height, filled: true, color: 0x2e271e, ...extra });
const sprite = (x, y, size, spriteId, extra = {}) => ({ type: TYPE_GRAPHIC, rawX: x, rawY: y, rawWidth: size, rawHeight: size,
  width: size, height: size, spriteId, ...extra });
const item = (x, y, extra = {}) => ({ type: TYPE_GRAPHIC, rawX: x, rawY: y, rawWidth: 36, rawHeight: 34, width: 36, height: 34, itemQuantityMode: 0,
  npcPortraitFit: true, ...extra });

/** player -> { view, skill, selected: row | null, lootPage, drops } while the window is open */
const sessions = new WeakMap();
let api = null;
let ensureBuilt = async () => {};

function build() {
  const { widgets, add } = createWidgetGroup(GROUP_ID);
  const root = add(C.ROOT, -1, { rawWidth: 18, rawHeight: 18, widthMode: 1, heightMode: 1, width: 494, height: 316,
    xPositionMode: 1, yPositionMode: 1 });
  add(C.FRAME, root, { widthMode: 1, heightMode: 1, width: 494, height: 316 });
  const layer = (component, extra = {}) => add(component, root, { rawWidth: 494, rawHeight: 316, width: 494, height: 316, ...extra });
  // A plain button: a dark plate that lights under the cursor, its caption over it.
  const button = (parent, plate, label, x, y, width, height, caption, action, extra = {}) => {
    add(plate, parent, box(x, y, width, height, { color: 0x2e271e, mouseOverColor: 0x4a3f30, ...press(action), ...extra }));
    add(label, parent, text(x, y, width, height, { text: caption, textColor: 0xffd27f, xTextAlignment: 1, ...extra }));
  };
  const tick = (parent, empty, set, label, x, y, width, caption, action, extra = {}) => {
    add(empty, parent, sprite(x, y + 1, 16, TICK_EMPTY_SPRITE, { ...press(action), ...extra }));
    add(set, parent, sprite(x, y + 1, 16, TICK_SET_SPRITE, { ...press(action), ...hidden }));
    add(label, parent, text(x + 20, y, width - 20, 18, { text: caption, ...press(action), ...extra }));
  };

  // A dropdown as the Settings interface draws it: the box with the value and an arrow, and its
  // list, which sits on the window itself so that it opens over whatever is below the box.
  const lists = [];
  const dropdown = (key, parent, x, y, width, listX, listY) => {
    const base = dropdownBase(key);
    const { labels } = CHOICES[key];
    const control = add(base + D.CONTROL, parent, { rawX: x, rawY: y, rawWidth: width, rawHeight: DROPDOWN_HEIGHT, width, height: DROPDOWN_HEIGHT });
    add(base + D.BOX, control, { type: TYPE_GRAPHIC, rawWidth: width, rawHeight: DROPDOWN_HEIGHT, width, height: DROPDOWN_HEIGHT,
      spriteId: DROPDOWN_BACKING_SPRITE, spriteTiling: true, ...press("Select") });
    add(base + D.EDGE, control, box(0, 0, width, DROPDOWN_HEIGHT, { filled: false, color: DROPDOWN_EDGE }));
    add(base + D.INNER, control, box(1, 1, width - 2, DROPDOWN_HEIGHT - 2, { filled: false, color: DROPDOWN_INNER }));
    add(base + D.LABEL, control, text(2, 1, width - 20, DROPDOWN_HEIGHT - 2, { fontId: 494, textColor: DROPDOWN_TEXT, xTextAlignment: 1, text: labels[0] }));
    add(base + D.ARROW, control, sprite(width - 18, 1, 16, DROPDOWN_ARROW_SPRITE));
    lists.push(() => {
      const height = listHeight(key);
      const list = add(base + D.LIST, root, { rawX: listX, rawY: listY, rawWidth: width, rawHeight: height, width, height, noClickThrough: true, ...hidden });
      add(base + D.LIST_BACK, list, { type: TYPE_GRAPHIC, rawWidth: width, rawHeight: height, width, height, spriteId: DROPDOWN_BACKING_SPRITE, spriteTiling: true, noClickThrough: true });
      add(base + D.LIST_EDGE, list, box(0, 0, width, height, { filled: false, color: DROPDOWN_EDGE }));
      add(base + D.LIST_INNER, list, box(1, 1, width - 2, height - 2, { filled: false, color: DROPDOWN_INNER }));
      labels.forEach((label, index) => {
        add(base + D.OPTION + index, list, box(2, 2 + index * OPTION_HEIGHT, width - 4, OPTION_HEIGHT, { color: 0x3b3226, mouseOverColor: 0x5c5040, ...press("Select") }));
      });
      labels.forEach((label, index) => {
        add(base + D.OPTION_LABEL + index, list, text(2, 2 + index * OPTION_HEIGHT, width - 4, OPTION_HEIGHT, { fontId: 494, textColor: DROPDOWN_TEXT, xTextAlignment: 1, text: label }));
      });
    });
  };
  // Under its box when there is room down to the window's foot, else over it.
  const under = (key, top) => (top + DROPDOWN_HEIGHT + listHeight(key) <= WINDOW_HEIGHT - 2 ? top + DROPDOWN_HEIGHT : top - listHeight(key));

  // ---- Skills ----
  const skills = layer(C.SKILLS);
  add(C.SKILLS_TITLE, skills, text(12, 28, 300, 22, { text: "Choose a skill", fontId: 496, textColor: 0xffd27f }));
  const icons = api.core.CacheDefinitions.getEnumValues(SKILL_ICON_ENUM);
  const skillIndex = (name) => api.core.Skill.values().find((skill) => skill.getName() === name)?.getIndex?.();
  TILES.forEach((tile, index) => {
    const x = 12 + (index % 4) * 118;
    const y = 54 + Math.floor(index / 4) * 34;
    add(C.TILE + index, skills, box(x, y, 114, 30, { mouseOverColor: 0x4a3f30, ...press("Open") }));
    add(C.TILE_ICON + index, skills, sprite(x + 6, y + 3, 24, Number(icons.get(skillIndex(tile.icon ?? tile.skill)) ?? -1)));
    add(C.TILE_LABEL + index, skills, text(x + 38, y, 74, 30, { text: tile.label ?? tile.skill }));
  });
  // The cursor that shows what the run clicks.
  add(C.MOUSE_CAPTION, skills, text(12, 236, 44, 20, { text: "Mouse", textColor: 0x9c8f78 }));
  dropdown("mouse", skills, 58, 236, 84, 58, under("mouse", 236));
  add(C.MOUSE_NOTE, skills, text(150, 233, 330, 26, { fontId: 494, textColor: 0x9c8f78, lineHeight: 12 }));

  // ---- Browse: the list ----
  const browse = layer(C.BROWSE, hidden);
  add(C.SEARCH_BOX, browse, box(12, 28, 470, 20, { mouseOverColor: 0x3a3125, ...press("Search") }));
  add(C.SEARCH_INPUT, browse, text(18, 28, 458, 20, press("Search")));
  for (const component of DATA_COMPONENTS) add(component, browse, { type: TYPE_TEXT, ...hidden });
  button(browse, C.BACK, C.BACK_LABEL, 12, 52, 58, 19, "<lt> Skills", "Skills");
  add(C.SKILL_NAME, browse, text(76, 52, 88, 19, { textColor: 0xffd27f }));
  dropdown("sort", browse, 168, 52, 82, 168, under("sort", 52));
  button(browse, C.NEAR, C.NEAR_LABEL, 12, 74, 70, 19, "Near level", "Toggle");
  button(browse, C.TASK, C.TASK_LABEL, 86, 74, 58, 19, "My task", "Toggle");
  tick(browse, C.HIDE_EMPTY, C.HIDE_SET, C.HIDE_LABEL, 152, 74, 98, "Hide locked", "Toggle");
  add(C.LIST_BACK, browse, box(LIST.x, LIST.y, LIST.width + 16, LIST.height, { color: 0x29231b }));
  const list = add(C.LIST_VIEW, browse, { rawX: LIST.x, rawY: LIST.y, rawWidth: LIST.width, rawHeight: LIST.height,
    width: LIST.width, height: LIST.height, scrollWidth: LIST.width, scrollHeight: LIST.height });
  add(C.LIST_SCROLLBAR, browse, { rawX: LIST.x + LIST.width, rawY: LIST.y, rawWidth: 16, rawHeight: LIST.height,
    width: 16, height: LIST.height, noClickThrough: true });
  add(C.COUNT, browse, { type: TYPE_TEXT, ...hidden });
  for (let slot = 0; slot < ROW_SLOTS; slot++) {
    add(C.ROW_BACK + slot, list, box(0, 0, LIST.width, ROW_HEIGHT, { color: 0x29231b, mouseOverColor: 0x3d3326, ...press("Select") }));
  }
  for (let slot = 0; slot < ROW_SLOTS; slot++) {
    add(C.ROW_ICON + slot, list, { type: TYPE_GRAPHIC, rawX: 2, rawY: 0, rawWidth: 26, rawHeight: 22, width: 26, height: 22, itemQuantityMode: 0,
      npcPortraitFit: true });
    add(C.ROW_LABEL + slot, list, text(32, 0, LIST.width - 96, ROW_HEIGHT, press("Select")));
    add(C.ROW_RIGHT + slot, list, text(LIST.width - 66, 0, 62, ROW_HEIGHT, { xTextAlignment: 2 }));
  }

  // ---- Browse: the picked activity ----
  const { x, y, width, height } = PANEL;
  add(C.PANEL, browse, box(x, y, width, height, { color: 0x29231b }));
  add(C.PANEL_HINT, browse, text(x + 10, y + 10, width - 20, 60, { yTextAlignment: 0,
    text: "Pick an activity and press Start. Your character does it by itself; click anywhere in the world to take over." }));
  add(C.PANEL_ICON, browse, item(x + 4, y + 4, hidden));
  add(C.PANEL_TITLE, browse, text(x + 44, y + 3, width - 48, 20, { fontId: 496, textColor: 0xff981f }));
  add(C.PANEL_SUBTITLE, browse, text(x + 44, y + 21, width - 48, 16, { textColor: 0xb8ab94 }));
  add(C.PANEL_LINE, browse, box(x + 4, y + 41, width - 8, 1, { color: 0x5a4e3c, ...hidden }));
  const details = add(C.DETAILS, browse, { rawX: x, rawY: y + 44, rawWidth: width, rawHeight: DETAIL_SLOTS * DETAIL_HEIGHT, width, height: DETAIL_SLOTS * DETAIL_HEIGHT, ...hidden });
  for (let slot = 0; slot < DETAIL_SLOTS; slot++) {
    add(C.DETAIL_BACK + slot, details, box(2, slot * DETAIL_HEIGHT, width - 4, DETAIL_HEIGHT - 1, { color: 0x29231b, mouseOverColor: 0x3d3326, ...press("Open"), ...hidden }));
  }
  for (let slot = 0; slot < DETAIL_SLOTS; slot++) {
    add(C.DETAIL_CAPTION + slot, details, text(8, slot * DETAIL_HEIGHT, 56, DETAIL_HEIGHT - 1, { textColor: 0xb8ab94, ...hidden }));
    add(C.DETAIL_VALUE + slot, details, text(DETAIL_VALUE_X, slot * DETAIL_HEIGHT, width - DETAIL_VALUE_X - 22, DETAIL_HEIGHT - 1, hidden));
    add(C.DETAIL_ARROW + slot, details, text(width - 18, slot * DETAIL_HEIGHT, 12, DETAIL_HEIGHT - 1, { text: "<gt>", textColor: 0xffd27f, xTextAlignment: 1, ...hidden }));
  }
  add(C.NOTE, browse, text(x + 8, y + height - 30, width - 16, 28, { yTextAlignment: 0, fontId: 494, textColor: 0xb8ab94, lineHeight: 12, ...hidden }));
  // A setting's dropdown is moved to the row the picked activity gives it (placeDropdown).
  for (const key of ["train", "eatAt", "whenFull", "fullLoot", "stopAfter"]) dropdown(key, details, DETAIL_VALUE_X, 1, width - DETAIL_VALUE_X - 6, x + DETAIL_VALUE_X, 0);

  // ---- Browse: the loot of the picked monster ----
  const loot = add(C.LOOT, browse, { rawX: x, rawY: y + 44, rawWidth: width, rawHeight: height - 46, width, height: height - 46, ...hidden });
  button(loot, C.LOOT_BACK, C.LOOT_BACK_LABEL, 4, 0, 44, 19, "Back", "Back");
  add(C.LOOT_TITLE, loot, text(54, 0, 60, 19, { text: "Loot", fontId: 496, textColor: 0xffd27f }));
  add(C.PAGE_PREV, loot, text(width - 84, 0, 18, 19, { text: "<lt>", textColor: 0xffd27f, xTextAlignment: 1, ...press("Previous") }));
  add(C.PAGE, loot, text(width - 66, 0, 44, 19, { xTextAlignment: 1 }));
  add(C.PAGE_NEXT, loot, text(width - 22, 0, 18, 19, { text: "<gt>", textColor: 0xffd27f, xTextAlignment: 1, ...press("Next") }));
  add(C.OVER_CAPTION, loot, text(8, 24, 110, 18, { text: "Always loot over" }));
  dropdown("lootOver", loot, width - 76, 23, 70, x + width - 76, under("lootOver", y + 44 + 23));
  tick(loot, C.BURY_EMPTY, C.BURY_SET, C.BURY_LABEL, 8, 46, 150, "Bury bones", "Toggle");
  tick(loot, C.SCATTER_EMPTY, C.SCATTER_SET, C.SCATTER_LABEL, 8, 66, 150, "Scatter ashes", "Toggle");
  for (let slot = 0; slot < DROP_SLOTS; slot++) {
    const top = 88 + slot * 21;
    add(C.DROP_BACK + slot, loot, box(2, top, width - 4, 20, { color: 0x29231b, mouseOverColor: 0x3d3326, ...press("Toggle"), ...hidden }));
    add(C.DROP_EMPTY + slot, loot, sprite(8, top + 2, 16, TICK_EMPTY_SPRITE, hidden));
    add(C.DROP_SET + slot, loot, sprite(8, top + 2, 16, TICK_SET_SPRITE, hidden));
    add(C.DROP_ICON + slot, loot, { type: TYPE_GRAPHIC, rawX: 28, rawY: top - 1, rawWidth: 26, rawHeight: 22, width: 26, height: 22, itemQuantityMode: 0, ...hidden });
    add(C.DROP_NAME + slot, loot, text(58, top, width - 118, 20, hidden));
    add(C.DROP_RARITY + slot, loot, text(width - 62, top, 56, 20, { xTextAlignment: 2, textColor: 0xb8ab94, ...hidden }));
  }

  // ---- Browse: where to do the picked activity ----
  const where = add(C.WHERE, browse, { rawX: x, rawY: y + 44, rawWidth: width, rawHeight: height - 46, width, height: height - 46, ...hidden });
  button(where, C.WHERE_BACK, C.WHERE_BACK_LABEL, 4, 0, 44, 19, "Back", "Back");
  add(C.WHERE_TITLE, where, text(54, 0, 60, 19, { text: "Where", fontId: 496, textColor: 0xffd27f }));
  add(C.WHERE_PREV, where, text(width - 84, 0, 18, 19, { text: "<lt>", textColor: 0xffd27f, xTextAlignment: 1, ...press("Previous") }));
  add(C.WHERE_PAGE, where, text(width - 66, 0, 44, 19, { xTextAlignment: 1 }));
  add(C.WHERE_NEXT, where, text(width - 22, 0, 18, 19, { text: "<gt>", textColor: 0xffd27f, xTextAlignment: 1, ...press("Next") }));
  for (let slot = 0; slot < PLACE_SLOTS; slot++) {
    const top = 24 + slot * PLACE_HEIGHT;
    add(C.PLACE_BACK + slot, where, box(2, top, width - 4, PLACE_HEIGHT - 2, { color: 0x29231b, mouseOverColor: 0x3d3326, ...press("Choose"), ...hidden }));
    add(C.PLACE_NAME + slot, where, text(8, top + 1, width - 36, 17, hidden));
    add(C.PLACE_INFO + slot, where, text(8, top + 17, width - 16, 15, { fontId: 494, textColor: 0xb8ab94, ...hidden }));
    add(C.PLACE_TICK + slot, where, sprite(width - 24, top + 2, 16, TICK_SET_SPRITE, hidden));
  }

  // ---- The foot of the window ----
  add(C.STATUS, root, text(12, FOOTER_Y, 290, 26, { textColor: 0xffd27f }));
  button(root, C.HALT, C.HALT_LABEL, 308, FOOTER_Y + 3, 48, 20, "Stop", "Stop", hidden);
  add(C.GO_EDGE, root, box(362, FOOTER_Y, 120, 26, { color: 0x16200f }));
  add(C.GO, root, box(363, FOOTER_Y + 1, 118, 24, { color: 0x35592c, mouseOverColor: 0x457538, ...press("Start") }));
  add(C.GO_LABEL, root, text(363, FOOTER_Y + 1, 118, 24, { text: "Start", fontId: 496, textColor: 0xffffff, xTextAlignment: 1 }));

  // Last, so that an open list is drawn over everything and takes the clicks on it.
  for (const addList of lists) addList();

  return {
    dropdowns: CHOICE_KEYS.map((key) => {
      const base = dropdownBase(key);
      return { components: [base + D.BOX], label: base + D.LABEL, layer: base + D.LIST, optionStart: base + D.OPTION,
        optionLabelStart: base + D.OPTION_LABEL, optionCount: CHOICES[key].labels.length };
    }),
    toggles: [
      { components: [C.HIDE_EMPTY, C.HIDE_SET, C.HIDE_LABEL], empty: C.HIDE_EMPTY, set: C.HIDE_SET },
      { components: [C.BURY_EMPTY, C.BURY_SET, C.BURY_LABEL], empty: C.BURY_EMPTY, set: C.BURY_SET },
      { components: [C.SCATTER_EMPTY, C.SCATTER_SET, C.SCATTER_LABEL], empty: C.SCATTER_EMPTY, set: C.SCATTER_SET },
      ...Array.from({ length: DROP_SLOTS }, (_, slot) => ({ components: [C.DROP_BACK + slot], empty: C.DROP_EMPTY + slot, set: C.DROP_SET + slot })),
    ],
    groupId: GROUP_ID, widgets, lifecycle: { persistOnWorldInteraction: true, blocksGameplay: false },
    search: { inputComponent: C.SEARCH_INPUT, backgroundComponent: C.SEARCH_BOX, dataComponent: C.DATA,
      extraDataComponents: DATA_COMPONENTS.slice(1), maxLength: 40,
      placeholder: "<col=8f7f66>Search...</col>", caret: "|", textTemplate: "%s", focusColor: 0x3a3125, blurColor: 0x2e271e,
      focusOnOpen: false },
    list: { viewComponent: C.LIST_VIEW, scrollbarComponent: C.LIST_SCROLLBAR, slotCount: ROW_SLOTS, columns: 1, rowHeight: ROW_HEIGHT,
      backgroundStart: C.ROW_BACK, iconStart: C.ROW_ICON, labelStart: C.ROW_LABEL, itemLabel: "%name", textOnly: true, clickable: true,
      // The right-hand column keeps the server's colour: red for a level the player hasn't got.
      textColumns: [{ start: C.ROW_RIGHT, field: "right" }],
      select: { op: 1, backgroundColor: 0x4a3f30, texts: { title: C.PANEL_TITLE, subtitle: C.PANEL_SUBTITLE }, iconComponent: C.PANEL_ICON, autoHideIcon: true,
        showComponents: [C.PANEL_LINE] } },
    status: { component: C.COUNT, matches: "%total", empty: "" },
  };
}

const isOpen = (player) => player.getInterfaceId?.() === GROUP_ID;
const session = (player) => sessions.get(player);
const show = (player, component, visible) => player.getPacketSender().sendInterfaceDisplayState(uid(component), !visible);
const say = (player, component, value) => player.getPacketSender().sendString(String(value ?? ""), uid(component));

function setTick(player, empty, set, on, visible = true) {
  show(player, empty, visible && !on);
  show(player, set, visible && on);
}

const lit = (on, label) => `<col=${on ? "ffffff" : "ffd27f"}>${label}</col>`;

// ---- The list --------------------------------------------------------------------------------

const combatLevel = (player) => player.getSkillManager().getCombatLevel();

// How hard a monster is for this player, by its combat level against theirs.
function difficulty(player, row) {
  const ratio = row.combatLevel / Math.max(3, combatLevel(player));
  return ratio < 0.5 ? "Easy" : ratio < 1 ? "Medium" : ratio < 1.5 ? "Hard" : "Deadly";
}

function levelFor(player, row) {
  const skill = api.core.Skill.values().find((candidate) => candidate.getName() === row.skill);
  return skill ? player.getSkillManager().getMaxLevel(skill) : combatLevel(player);
}

// "Near level": worth doing at the player's level, neither far below it nor out of reach.
function nearLevel(player, row) {
  if (row.kind === "fight") return row.combatLevel <= combatLevel(player) && row.combatLevel * 3 >= combatLevel(player);
  const level = levelFor(player, row);
  return row.level <= level && row.level >= level - 20;
}

function onTask(player, row) {
  if (row.kind !== "fight") return false;
  return row.npcIds.some((npcId) => {
    const request = { player, npcId, onTask: false };
    api.emitCustomEvent("slayer:on-task", request);
    return request.onTask === true;
  });
}

const straight = (a, b) => Runtime.chebyshev(a, b) + Math.abs(a.z - b.z) * 15;
// An activity done at one of several places, which the player may choose between.
const choosable = (row) => !!row.names && ["object", "npc", "fight"].includes(row.kind);

/** The places of the row, nearest the player first: [{ site, name, underground, far }]. */
function placesOf(player, row) {
  const here = Runtime.tileOf(player);
  const sites = [...WorldIndex.sites(row.where)].sort((a, b) => straight(a, here) - straight(b, here));
  return Places.list(sites).map((place) => ({ ...place, far: straight(place.site, here) }));
}

const awayOf = (far) => (far > 3000 ? "far away" : `${far} tiles`);

// Whether the row has anywhere to be done: all the list needs to know of a row's places.
const hasPlace = (row) => !row.where || !WorldIndex.ready() || WorldIndex.sites(row.where).length > 0;

/** Where the row would be done: the place the player chose, else the nearest. */
function whereOf(player, row) {
  if (!row.where) return { text: "", sites: 1 };
  if (!WorldIndex.ready()) return { text: "Reading the map...", sites: 1 };
  const places = placesOf(player, row);
  if (!places.length) return { text: "", sites: 0 };
  const key = choosable(row) ? Options.of(player).where[row.id] : null;
  const chosen = key ? places.find((place) => Runtime.siteKey(place.site) === key) : null;
  const place = chosen ?? places[0];
  return { text: place.name, sites: places.length, nearest: place.site, chosen: !!chosen, places };
}

// How far the nearest bank is from the place, in a straight line: "88 tiles", "far", "none".
function bankFar(site) {
  const banks = WorldIndex.banks();
  if (!banks.length) return "none";
  const nearest = Math.min(...banks.map((bank) => straight(bank, site)));
  return nearest > 400 ? "far" : `${nearest} tiles`;
}
const bankLine = (site) => ({ none: "None", far: "Far from there" })[bankFar(site)] ?? `About ${bankFar(site)} from there`;

const lockedReason = (player, row) => (hasPlace(row) ? Activities.missing(player, row) : "There is nowhere to do this.");

function subtitleOf(player, row) {
  if (row.kind === "fight") return `Lvl ${row.combatLevel} | ${difficulty(player, row)} | Max hit ${row.maxHit}`;
  if (row.kind === "slayer") return "Task after task, by itself";
  return `${row.skill === "Runecrafting" ? "Runecraft" : row.skill} ${row.level}${row.xp ? ` | ${row.xp} xp each` : ""}`;
}

function rowFor(player, row) {
  const reason = lockedReason(player, row);
  const right = row.kind === "fight" ? `${row.combatLevel} | ${difficulty(player, row)}`
    : row.kind === "slayer" ? (row.combat ? `combat ${row.combat}` : "")
      : reason && levelFor(player, row) < row.level ? `<col=ff5f5f>needs ${row.level}</col>` : `lvl ${row.level}`;
  return {
    id: row.number, name: row.name, locked: !!reason,
    ...(row.icon >= 0 ? { icon: row.icon } : {}), ...(row.npcIcon >= 0 ? { npc: row.npcIcon } : {}),
    panel: { right, title: row.name, subtitle: subtitleOf(player, row) },
  };
}

function sendRows(player) {
  const state = session(player);
  const options = Options.of(player);
  const sort = SORTS[options.sort] ?? SORTS[0];
  const level = (row) => (row.kind === "fight" ? row.combatLevel : row.level);
  const rows = Catalogue.all().filter((row) => row.skill === state.skill)
    .filter((row) => !options.nearLevel || nearLevel(player, row))
    .filter((row) => !options.myTask || onTask(player, row))
    .sort((a, b) => (sort.key === "name" ? a.name.localeCompare(b.name) : level(a) - level(b) || a.name.localeCompare(b.name)))
    .map((row) => rowFor(player, row)).filter((row) => !(row.locked && options.hideLocked));
  const parts = DATA_COMPONENTS.map(() => []);
  let part = 0;
  let bytes = 0;
  for (const { locked, ...row } of rows) {
    const size = JSON.stringify(row).length + 1;
    if (bytes + size > DATA_PART_BYTES) {
      if (part === parts.length - 1) break;
      part++;
      bytes = 0;
    }
    parts[part].push(row);
    bytes += size;
  }
  DATA_COMPONENTS.forEach((component, index) => say(player, component, JSON.stringify(parts[index])));
  const fighting = state.skill === "Combat";
  say(player, C.SKILL_NAME, state.skill === "Runecrafting" ? "Runecraft" : state.skill);
  placeDropdown(player, "sort");
  say(player, C.NEAR_LABEL, lit(options.nearLevel, "Near level"));
  say(player, C.TASK_LABEL, lit(options.myTask, "My task"));
  for (const component of [C.TASK, C.TASK_LABEL]) show(player, component, fighting);
  setTick(player, C.HIDE_EMPTY, C.HIDE_SET, options.hideLocked);
}

// ---- The picked activity ---------------------------------------------------------------------

const indexOf = (player, key) => Math.max(0, CHOICES[key].values.indexOf(Options.of(player)[key]));

/** Shows the dropdown's value; `slot` moves a setting's dropdown and its list to that detail row. */
function placeDropdown(player, key, slot) {
  const base = dropdownBase(key);
  say(player, base + D.LABEL, CHOICES[key].labels[indexOf(player, key)]);
  if (slot === undefined) return;
  show(player, base + D.CONTROL, slot >= 0);
  if (slot < 0) return;
  const sender = player.getPacketSender();
  const top = PANEL.y + 44 + slot * DETAIL_HEIGHT + 1;
  const below = top + DROPDOWN_HEIGHT + listHeight(key) <= WINDOW_HEIGHT - 2;
  sender.sendInterfacePosition(uid(base + D.CONTROL), DETAIL_VALUE_X, slot * DETAIL_HEIGHT + 1);
  sender.sendInterfacePosition(uid(base + D.LIST), PANEL.x + DETAIL_VALUE_X, below ? top + DROPDOWN_HEIGHT : top - listHeight(key));
}

// The rows of the picked activity: what it is, where, what it takes, and each setting it has.
function detailsFor(player, row) {
  const where = whereOf(player, row);
  const reason = lockedReason(player, row);
  const rows = [];
  if (row.where) {
    rows.push({ caption: "Where", value: where.text ? Places.short(where.text) : "Nowhere", ...(choosable(row) && where.sites > 1 ? { open: "where" } : {}) });
  }
  if (row.where && where.nearest && row.kind !== "slayer") rows.push({ caption: "Bank", value: bankLine(where.nearest) });
  if (row.kind === "process" && !row.where) rows.push({ caption: "Where", value: "At the bank" });
  if (row.kind === "course") rows.push({ caption: "Where", value: "The course's start" });
  if (row.kind === "altar") rows.push({ caption: "Where", value: "The ruins and the nearest bank" });
  rows.push({ caption: "Needs", value: reason ? `<col=ff5f5f>${reason.replace(/^You need /, "Missing: ").replace(/\.$/, "")}</col>` : "<col=7fdc7f>All set</col>" });
  const food = Options.foodCarried(player).count;
  if (row.settings.includes("train")) rows.push({ caption: "Train", choice: "train" });
  if (row.settings.includes("eatAt")) rows.push({ caption: `Food (${food})`, choice: "eatAt" });
  if (row.settings.includes("loot")) rows.push({ caption: "Loot", value: Options.lootLine(player, row), open: "loot" });
  if (row.settings.includes("whenFull")) rows.push({ caption: "When full", choice: "whenFull" });
  if (row.settings.includes("fullLoot")) rows.push({ caption: "When full", choice: "fullLoot" });
  rows.push({ caption: "Stop", choice: "stopAfter" });
  return rows.slice(0, DETAIL_SLOTS);
}

function showDetails(player) {
  const state = session(player);
  const row = state.selected;
  show(player, C.PANEL_HINT, !row);
  show(player, C.DETAILS, !!row && state.view === "browse");
  show(player, C.LOOT, !!row && state.view === "loot");
  show(player, C.WHERE, !!row && state.view === "where");
  if (!row) return show(player, C.NOTE, false);
  // The client fills the header on a click it sees; this covers the ones it does not (a reopen).
  say(player, C.PANEL_TITLE, row.name);
  say(player, C.PANEL_SUBTITLE, subtitleOf(player, row));
  show(player, C.PANEL_LINE, true);
  state.details = detailsFor(player, row);
  for (let slot = 0; slot < DETAIL_SLOTS; slot++) {
    const detail = state.details[slot];
    show(player, C.DETAIL_BACK + slot, !!detail?.open);
    show(player, C.DETAIL_CAPTION + slot, !!detail);
    show(player, C.DETAIL_VALUE + slot, !!detail && !detail.choice);
    show(player, C.DETAIL_ARROW + slot, !!detail?.open);
    if (!detail) continue;
    say(player, C.DETAIL_CAPTION + slot, detail.caption);
    if (!detail.choice) say(player, C.DETAIL_VALUE + slot, detail.value);
  }
  for (const key of ["train", "eatAt", "whenFull", "fullLoot", "stopAfter"]) {
    placeDropdown(player, key, state.details.findIndex((detail) => detail.choice === key));
  }
  // Under a short list of rows there is room to say what the activity takes, in full.
  const roomy = state.details.length <= NOTE_UNDER_ROWS && state.view === "browse";
  show(player, C.NOTE, roomy);
  if (!roomy) return;
  const reason = lockedReason(player, row);
  say(player, C.NOTE, reason ? `<col=ff5f5f>${reason}</col>` : `Needs ${row.needs}.`);
}

// ---- Where -----------------------------------------------------------------------------------

/** The Where view's entries: "Nearest" first, then each place, nearest the player first. */
function whereEntries(player, row) {
  const { places = [], chosen, nearest } = whereOf(player, row);
  const key = chosen ? Runtime.siteKey(nearest) : null;
  return [{ key: null, name: "Nearest", info: places[0] ? `Now ${places[0].name}` : "", ticked: !key },
    ...places.map((place) => ({
      key: Runtime.siteKey(place.site), name: place.name, ticked: Runtime.siteKey(place.site) === key,
      info: [`${place.site.count} there`, awayOf(place.far), `bank ${bankFar(place.site)}`, place.underground ? "cave" : ""].filter(Boolean).join(" | "),
    }))];
}

function showWhere(player) {
  const state = session(player);
  const row = state.selected;
  if (!row) return;
  const entries = state.places = whereEntries(player, row);
  const pages = Math.max(1, Math.ceil(entries.length / PLACE_SLOTS));
  state.wherePage = Math.min(pages - 1, Math.max(0, state.wherePage ?? 0));
  say(player, C.WHERE_PAGE, `${state.wherePage + 1}/${pages}`);
  for (let slot = 0; slot < PLACE_SLOTS; slot++) {
    const entry = entries[state.wherePage * PLACE_SLOTS + slot];
    for (const start of [C.PLACE_BACK, C.PLACE_NAME, C.PLACE_INFO]) show(player, start + slot, !!entry);
    show(player, C.PLACE_TICK + slot, !!entry?.ticked);
    if (!entry) continue;
    say(player, C.PLACE_NAME + slot, entry.ticked ? `<col=ffffff>${entry.name}</col>` : entry.name);
    say(player, C.PLACE_INFO + slot, entry.info);
  }
}

function clickPlace(player, slot) {
  const state = session(player);
  const entry = state?.places?.[(state.wherePage ?? 0) * PLACE_SLOTS + slot];
  if (!entry || !state.selected) return true;
  const where = { ...Options.of(player).where };
  if (entry.key) where[state.selected.id] = entry.key;
  else delete where[state.selected.id];
  Options.set(player, "where", where);
  showView(player, "browse");
  return true;
}

// ---- Loot ------------------------------------------------------------------------------------

function showLoot(player) {
  const state = session(player);
  const row = state.selected;
  if (!row) return;
  const options = Options.of(player);
  const drops = state.drops ??= Options.drops(player, row);
  const pages = Math.max(1, Math.ceil(drops.length / DROP_SLOTS));
  state.lootPage = Math.min(pages - 1, Math.max(0, state.lootPage ?? 0));
  say(player, C.PAGE, `${state.lootPage + 1}/${pages}`);
  placeDropdown(player, "lootOver");
  setTick(player, C.BURY_EMPTY, C.BURY_SET, options.bury);
  setTick(player, C.SCATTER_EMPTY, C.SCATTER_SET, options.scatter);
  const skipped = Options.skipped(player, row);
  const sender = player.getPacketSender();
  for (let slot = 0; slot < DROP_SLOTS; slot++) {
    const drop = drops[state.lootPage * DROP_SLOTS + slot];
    for (const start of [C.DROP_BACK, C.DROP_ICON, C.DROP_NAME, C.DROP_RARITY]) show(player, start + slot, !!drop);
    setTick(player, C.DROP_EMPTY + slot, C.DROP_SET + slot, !!drop && !skipped.has(drop.id), !!drop);
    if (!drop) continue;
    sender.sendItemOnInterfaces(uid(C.DROP_ICON + slot), drop.id, 1);
    say(player, C.DROP_NAME + slot, drop.name);
    say(player, C.DROP_RARITY + slot, drop.rarity);
  }
}

// ---- The foot --------------------------------------------------------------------------------

const MOUSE_NOTES = {
  fast: "A cursor shows each click as it is made.",
  natural: "The cursor gets there first, then the click: like a hand on the mouse, and a little slower.",
  off: "No cursor is shown.",
};

function refresh(player) {
  if (!isOpen(player)) return;
  const state = session(player);
  const run = Runtime.get(player);
  const row = state?.selected;
  say(player, C.STATUS, run
    ? `${run.title}: ${run.status}${run.state === "paused" ? " <col=ffffff>(paused)</col>" : ""}`
    : state?.starting ? `${row.name}: finding the way there...` : row ? `${row.name}` : "<col=8f7f66>Not running.</col>");
  const paused = run?.state === "paused";
  say(player, C.GO_LABEL, paused ? "Resume" : run ? "Stop" : state?.starting ? "<col=9aa894>Starting</col>" : row && lockedReason(player, row) ? "<col=9aa894>Start</col>" : "Start");
  for (const component of [C.HALT, C.HALT_LABEL]) show(player, component, paused);
  placeDropdown(player, "mouse");
  say(player, C.MOUSE_NOTE, MOUSE_NOTES[Options.of(player).mouse] ?? MOUSE_NOTES.fast);
  // Nothing to start on the skills view; a run can still be stopped from it.
  for (const component of [C.GO_EDGE, C.GO, C.GO_LABEL]) show(player, component, !!run || !!row);
}

function showView(player, view) {
  const state = session(player);
  state.view = view;
  show(player, C.SKILLS, view === "skills");
  show(player, C.BROWSE, view !== "skills");
  if (view !== "skills") showDetails(player);
  if (view === "loot") showLoot(player);
  if (view === "where") showWhere(player);
  refresh(player);
}

function openSkill(player, skill) {
  const state = session(player);
  Object.assign(state, { skill, selected: null, drops: null, lootPage: 0 });
  Options.set(player, "skill", skill);
  player.getFrameUpdater().clear(uid(C.SEARCH_INPUT));
  say(player, C.SEARCH_INPUT, "");
  say(player, C.PANEL_TITLE, "");
  say(player, C.PANEL_SUBTITLE, "");
  for (const component of [C.PANEL_ICON, C.PANEL_LINE]) show(player, component, false);
  sendRows(player);
  showView(player, "browse");
}

function open(player) {
  const sender = player.getPacketSender();
  sender.sendInterfaceRemoval();
  player.setInterfaceId(GROUP_ID);
  player.setAttribute(CLOSE_ON_INTERFACE_CLOSE_ATTRIBUTE, GROUP_ID);
  sender.sendSubInterface(MAIN_MODAL_UID, GROUP_ID, 0, { postScripts: [{ scriptId: FRAME_TITLE_SCRIPT, args: [uid(C.FRAME), "Auto-skill"] }] });
  sessions.set(player, { view: "skills", skill: null, selected: null, drops: null, lootPage: 0 });
  // Back where the player was: the skill they last had open, else the skills.
  const last = Options.of(player).skill;
  if (TILES.some((tile) => tile.skill === last)) openSkill(player, last);
  else showView(player, "skills");
  // Opened before the map was read: the rows fill in where things are once it has been.
  if (!WorldIndex.ready()) ensureBuilt().then(() => { if (isOpen(player) && session(player)?.skill) sendRows(player); });
}

// ---- Clicks ----------------------------------------------------------------------------------

function clickRow({ player, slot }) {
  const state = session(player);
  if (!state) return true;
  Object.assign(state, { selected: Catalogue.byNumber(slot), drops: null, lootPage: 0, places: null, wherePage: 0 });
  showView(player, "browse");
  return true;
}

function clickDetail(player, slot) {
  const state = session(player);
  const detail = state?.details?.[slot];
  if (!detail) return true;
  if (detail.open) showView(player, detail.open);
  return true;
}

// What a choice changes on the screen besides its own dropdown.
const AFTER_CHOICE = { sort: sendRows, mouse: refresh, lootOver: showLoot };

/** The player chose the option at `index`; with none, the next (a client that has no dropdowns). */
function choose(player, key, index) {
  if (!session(player)) return true;
  const { values } = CHOICES[key];
  Options.set(player, key, values[index ?? (indexOf(player, key) + 1) % values.length]);
  placeDropdown(player, key);
  AFTER_CHOICE[key]?.(player);
  return true;
}

function toggle(player, key, then) {
  Options.set(player, key, !Options.of(player)[key]);
  then(player);
  return true;
}

async function clickGo({ player }) {
  const run = Runtime.get(player);
  if (run) {
    if (!Runtime.resume(player)) Runtime.stop(player);
    return;
  }
  const state = session(player);
  const row = state?.selected;
  // Finding the way can take a while: say so, and let a second click do nothing.
  if (!row || state.starting) return;
  state.starting = true;
  refresh(player);
  try {
    const outcome = await Activities.begin(player, row, Options.settings(player, row));
    if (typeof outcome === "string") player.getPacketSender().sendMessage(outcome);
  } catch (error) {
    api.log("start failed", { activity: row.id, error: String(error?.stack ?? error) });
    player.getPacketSender().sendMessage("Auto-skill couldn't start that.");
  }
  state.starting = false;
  refresh(player);
}

function clickDrop(player, slot) {
  const state = session(player);
  const drop = state?.drops?.[(state.lootPage ?? 0) * DROP_SLOTS + slot];
  if (!drop || !state.selected) return true;
  Options.toggleDrop(player, state.selected, drop.id);
  showLoot(player);
  return true;
}

function turnPage(player, page, by, redraw) {
  const state = session(player);
  if (!state) return true;
  state[page] = (state[page] ?? 0) + by;
  redraw(player);
  return true;
}

// Esc closes the interface named by the close attribute. Once something else (the bank) has
// taken the modal from this window, the name is stale and would swallow that Esc.
function release(player) {
  if (isOpen(player) || player.getAttribute?.(CLOSE_ON_INTERFACE_CLOSE_ATTRIBUTE) !== GROUP_ID) return;
  player.setAttribute(CLOSE_ON_INTERFACE_CLOSE_ATTRIBUTE, null);
}

function attach(pluginApi, { ready }) {
  api = pluginApi;
  ensureBuilt = ready;
  Options.attach(api);
  api.registerCustomInterface(build());
  Runtime.ownInterface(GROUP_ID);
  Runtime.onChanged((run) => refresh(run.player));
  Runtime.onClosing(release);
  const on = (components, handler) => api.onInterfaceActionButton(uids(...components), handler);
  const each = (count, starts, handler) => {
    for (let slot = 0; slot < count; slot++) on(starts.map((start) => start + slot), ({ player }) => handler(player, slot));
  };
  each(TILES.length, [C.TILE, C.TILE_ICON, C.TILE_LABEL], (player, index) => (openSkill(player, TILES[index].skill), true));
  on(Array.from({ length: ROW_SLOTS }, (_, slot) => [C.ROW_BACK + slot, C.ROW_LABEL + slot, C.ROW_ICON + slot]).flat(), clickRow);
  each(DETAIL_SLOTS, [C.DETAIL_BACK], clickDetail);
  each(DROP_SLOTS, [C.DROP_BACK], clickDrop);
  on([C.BACK, C.BACK_LABEL], ({ player }) => (showView(player, "skills"), true));
  for (const key of CHOICE_KEYS) {
    const base = dropdownBase(key);
    on([base + D.BOX], ({ player }) => choose(player, key));
    each(CHOICES[key].labels.length, [base + D.OPTION], (player, index) => choose(player, key, index));
  }
  each(PLACE_SLOTS, [C.PLACE_BACK], clickPlace);
  on([C.WHERE_BACK, C.WHERE_BACK_LABEL], ({ player }) => (showView(player, "browse"), true));
  on([C.WHERE_PREV], ({ player }) => turnPage(player, "wherePage", -1, showWhere));
  on([C.WHERE_NEXT], ({ player }) => turnPage(player, "wherePage", 1, showWhere));
  on([C.NEAR, C.NEAR_LABEL], ({ player }) => toggle(player, "nearLevel", sendRows));
  on([C.TASK, C.TASK_LABEL], ({ player }) => toggle(player, "myTask", sendRows));
  on([C.HIDE_EMPTY, C.HIDE_SET, C.HIDE_LABEL], ({ player }) => toggle(player, "hideLocked", sendRows));
  on([C.LOOT_BACK, C.LOOT_BACK_LABEL], ({ player }) => (showView(player, "browse"), true));
  on([C.PAGE_PREV], ({ player }) => turnPage(player, "lootPage", -1, showLoot));
  on([C.PAGE_NEXT], ({ player }) => turnPage(player, "lootPage", 1, showLoot));
  on([C.BURY_EMPTY, C.BURY_SET, C.BURY_LABEL], ({ player }) => toggle(player, "bury", showLoot));
  on([C.SCATTER_EMPTY, C.SCATTER_SET, C.SCATTER_LABEL], ({ player }) => toggle(player, "scatter", showLoot));
  on([C.GO, C.GO_LABEL], (event) => { clickGo(event); return true; });
  on([C.HALT, C.HALT_LABEL], ({ player }) => { Runtime.stop(player); return true; });
}

module.exports = { attach, open, GROUP_ID, C, uid };

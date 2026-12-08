// The status panel: a box over the game view while a run goes on. It says what the character is
// doing, the skill being trained with its xp an hour and a bar to its next level, a line that
// fits the activity (items, kills, laps) and the time, with Pause and Stop. A click on its
// title folds it to one line. With no run it is one small "Auto Skill" button that opens the
// window. It is an overlay, so the world around it stays clickable and it survives the bank and
// other windows; the player moves it like the client's own overlays (Alt-drag).
const { FLAG_OP1, TYPE_GRAPHIC, TYPE_RECTANGLE, TYPE_TEXT, createWidgetGroup } = require("../../interface/widgetGroup");
const Runtime = require("./Runtime.AutoSkill");
const Options = require("./Options.AutoSkill");
const Stats = require("./Stats.AutoSkill");

const GROUP_ID = 30641;
// The viewport's overlay layer (the custom shops' side panel mounts here too).
const HOST_UID = (161 << 16) | 34;
const SKILL_ICON_ENUM = 255;
const WIDTH = 196;
const HEIGHT = 96;
const FOLDED_HEIGHT = 24;
const BAR = { x: 6, y: 59, width: WIDTH - 12, height: 5 };
// The rates and the clock are redrawn this often; everything else when it changes.
const CLOCK_TICKS = 5;
const C = {
  ROOT: 0, BACK: 1, EDGE: 2, PAUSE: 3, STOP: 4, OPEN: 5, TITLE: 6, STATUS: 7, PAUSE_LABEL: 9, STOP_LABEL: 10, OPEN_LABEL: 11,
  TIME: 12, XP: 13, BAR_BACK: 14, BAR_CLIP: 15, BAR_FILL: 16, BAR_REST: 17, LEVEL: 18, ACTIVITY: 19, FOLDED_BACK: 20, FOLDED_EDGE: 21,
  // One icon a skill, by the skill's index: only the shown skill's is visible.
  SKILL_ICON: 30,
};
const BUTTONS = [C.PAUSE, C.STOP, C.TITLE, C.PAUSE_LABEL, C.STOP_LABEL];
const OPEN_ONLY = [C.BACK, C.EDGE, C.STATUS, C.TIME, C.XP, C.BAR_BACK, C.BAR_CLIP, C.LEVEL, C.ACTIVITY];
const FOLDED_ONLY = [C.FOLDED_BACK, C.FOLDED_EDGE];
const IDLE_ONLY = [C.OPEN, C.OPEN_LABEL];
const SHOWN = { open: [...BUTTONS, ...OPEN_ONLY], folded: [...BUTTONS, ...FOLDED_ONLY], idle: IDLE_ONLY };
const ALL = [...BUTTONS, ...OPEN_ONLY, ...FOLDED_ONLY, ...IDLE_ONLY];

const uid = (component) => (GROUP_ID << 16) | component;
const text = (x, y, width, height, extra = {}) => ({ type: TYPE_TEXT, rawX: x, rawY: y, rawWidth: width, rawHeight: height,
  width, height, text: "", fontId: 494, textColor: 0xe8ded0, textShadowed: true, yTextAlignment: 1, ...extra });
const box = (x, y, width, height, extra = {}) => ({ type: TYPE_RECTANGLE, rawX: x, rawY: y, rawWidth: width, rawHeight: height,
  width, height, filled: true, color: 0x211b16, ...extra });

/** player -> { mode: "open" | "folded" | "idle", icon: skill index shown, bar: pixels filled } */
const shown = new WeakMap();
let api = null;
let openWindow = () => {};
let skillIndexes = new Map();

function build() {
  const { widgets, add } = createWidgetGroup(GROUP_ID);
  const root = add(C.ROOT, -1, { rawX: 8, rawY: 28, rawWidth: WIDTH, rawHeight: HEIGHT, width: WIDTH, height: HEIGHT });
  // Only the box takes clicks, so the idle button leaves the world under the rest clickable.
  add(C.BACK, root, box(0, 0, WIDTH, HEIGHT, { opacity: 90, noClickThrough: true }));
  add(C.EDGE, root, box(0, 0, WIDTH, HEIGHT, { filled: false, color: 0x5a5245 }));
  add(C.FOLDED_BACK, root, box(0, 0, WIDTH, FOLDED_HEIGHT, { opacity: 90, noClickThrough: true }));
  add(C.FOLDED_EDGE, root, box(0, 0, WIDTH, FOLDED_HEIGHT, { filled: false, color: 0x5a5245 }));
  const button = (boxId, labelId, x, caption) => {
    add(boxId, root, box(x, 4, 44, 16, { color: 0x3b2f20, mouseOverColor: 0x54432c, flags: FLAG_OP1, actions: [caption] }));
    add(labelId, root, text(x, 4, 44, 16, { text: caption, textColor: 0xffd27f, xTextAlignment: 1 }));
  };
  add(C.OPEN, root, box(0, 0, 66, 18, { color: 0x3b2f20, mouseOverColor: 0x54432c, opacity: 60, flags: FLAG_OP1, actions: ["Open Auto Skill"] }));
  add(C.OPEN_LABEL, root, text(0, 0, 66, 18, { text: "Auto Skill", textColor: 0xffd27f, xTextAlignment: 1 }));
  button(C.PAUSE, C.PAUSE_LABEL, WIDTH - 96, "Pause");
  button(C.STOP, C.STOP_LABEL, WIDTH - 48, "Stop");
  add(C.TITLE, root, text(6, 4, WIDTH - 106, 16, { textColor: 0xff981f, flags: FLAG_OP1, actions: ["Fold"] }));
  add(C.STATUS, root, text(6, 22, WIDTH - 62, 14));
  add(C.TIME, root, text(WIDTH - 56, 22, 50, 14, { xTextAlignment: 2, textColor: 0xb8ab94 }));
  const icons = api.core.CacheDefinitions.getEnumValues(SKILL_ICON_ENUM);
  skillIndexes = new Map(api.core.Skill.values().map((skill) => [skill.getName(), skill.getIndex()]));
  for (const index of skillIndexes.values()) {
    add(C.SKILL_ICON + index, root, { type: TYPE_GRAPHIC, rawX: 6, rawY: 39, rawWidth: 16, rawHeight: 16, width: 16, height: 16,
      spriteId: Number(icons.get(index) ?? -1), hidden: true, isHidden: true });
  }
  add(C.XP, root, text(26, 39, WIDTH - 32, 16));
  // The bar to the next level: all of it filled, and a cover over the part still to go that
  // slides right as the level fills (a widget can be moved, not resized).
  add(C.BAR_BACK, root, box(BAR.x - 1, BAR.y - 1, BAR.width + 2, BAR.height + 2, { color: 0x0e0e0c }));
  const bar = add(C.BAR_CLIP, root, { rawX: BAR.x, rawY: BAR.y, rawWidth: BAR.width, rawHeight: BAR.height, width: BAR.width, height: BAR.height });
  add(C.BAR_FILL, bar, box(0, 0, BAR.width, BAR.height, { color: 0x2f9e2f }));
  add(C.BAR_REST, bar, box(0, 0, BAR.width, BAR.height, { color: 0x3a3028 }));
  add(C.LEVEL, root, text(6, 66, WIDTH - 12, 13, { textColor: 0xb8ab94 }));
  add(C.ACTIVITY, root, text(6, 80, WIDTH - 12, 13, { textColor: 0xb8ab94 }));
  // Movable like the client's own overlays: Alt-drag, Alt + right-click to put it back.
  return { groupId: GROUP_ID, widgets, overlay: true, movable: { name: "AutoSkillStatus" } };
}

const buttonWanted = () => api.getPluginConfig("AutoSkill:enabled", true) !== false && api.getPluginConfig("AutoSkill:showButton", true) !== false;

// Shows the panel in `mode` ("open", "folded", "idle") or closes it (null). Returns what is showing.
function show(player, mode) {
  const sender = player.getPacketSender();
  let state = shown.get(player);
  if (!mode) {
    if (shown.delete(player)) sender.closeInterface(GROUP_ID);
    return null;
  }
  if (state?.mode === mode) return state;
  if (!state) sender.sendSubInterface(HOST_UID, GROUP_ID, 1);
  if (state?.icon !== undefined && mode !== "open") sender.sendInterfaceDisplayState(uid(C.SKILL_ICON + state.icon), true);
  state = { mode, icon: undefined, bar: undefined };
  shown.set(player, state);
  for (const component of ALL) sender.sendInterfaceDisplayState(uid(component), !SHOWN[mode].includes(component));
  return state;
}

function draw(run) {
  const { player } = run;
  const sender = player.getPacketSender();
  if (run.state === "stopped") {
    if (player.isRegistered?.() !== false) show(player, buttonWanted() ? "idle" : null);
    return;
  }
  const folded = Options.of(player).hudFolded === true;
  const state = show(player, folded ? "folded" : "open");
  const stats = Stats.of(run, Date.now(), (name, event) => api.emitCustomEvent(name, event));
  sender.sendString(run.state === "paused" ? "Resume" : "Pause", uid(C.PAUSE_LABEL));
  if (folded) {
    // One line: the name gives way to the rate once there is one.
    sender.sendString(stats.rate === "-" ? run.title : stats.rate.replace("/h", " xp/h"), uid(C.TITLE));
    return;
  }
  sender.sendString(run.title, uid(C.TITLE));
  sender.sendString(run.state === "paused" ? `<col=ffd27f>Paused</col>: ${run.reason ?? ""}` : run.status, uid(C.STATUS));
  sender.sendString(stats.time, uid(C.TIME));
  sender.sendString(stats.xp, uid(C.XP));
  sender.sendString(stats.level, uid(C.LEVEL));
  sender.sendString(stats.activity, uid(C.ACTIVITY));
  const icon = stats.skill === null ? undefined : skillIndexes.get(stats.skill);
  if (icon !== state.icon) {
    if (state.icon !== undefined) sender.sendInterfaceDisplayState(uid(C.SKILL_ICON + state.icon), true);
    if (icon !== undefined) sender.sendInterfaceDisplayState(uid(C.SKILL_ICON + icon), false);
    state.icon = icon;
  }
  const bar = Math.round(stats.bar * BAR.width);
  if (bar !== state.bar) {
    sender.sendInterfacePosition(uid(C.BAR_REST), bar, 0);
    state.bar = bar;
  }
}

function attach(pluginApi, { open }) {
  api = pluginApi;
  openWindow = open;
  api.registerCustomInterface(build());
  // The frame is up: the button goes on it (and after a relog nothing is showing).
  api.onCustomEvent("player:bootstrap-complete", ({ player }) => {
    shown.delete(player);
    if (buttonWanted()) show(player, "idle");
  });
  api.onInterfaceActionButton([uid(C.OPEN), uid(C.OPEN_LABEL)], ({ player }) => { openWindow(player); return true; });
  Runtime.onChanged(draw);
  Runtime.onTick((cycle) => {
    if (cycle % CLOCK_TICKS) return;
    for (const run of Runtime.all()) draw(run);
  });
  api.onInterfaceActionButton([uid(C.PAUSE), uid(C.PAUSE_LABEL)], ({ player }) => {
    if (!Runtime.resume(player)) Runtime.pause(player, "Auto-skill is paused.");
    return true;
  });
  api.onInterfaceActionButton([uid(C.STOP), uid(C.STOP_LABEL)], ({ player }) => { Runtime.stop(player); return true; });
  api.onInterfaceActionButton([uid(C.TITLE)], ({ player }) => {
    Options.set(player, "hudFolded", Options.of(player).hudFolded !== true);
    const run = Runtime.get(player);
    if (run) draw(run);
    return true;
  });
}

module.exports = { attach, GROUP_ID, C, uid };

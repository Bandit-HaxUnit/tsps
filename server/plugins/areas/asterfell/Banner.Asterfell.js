"use strict";

/** The two lines at the top of the screen that say which rule holds, and for how long: they stay while it does. */
const { createWidgetGroup, TYPE_TEXT } = require("../../interface/widgetGroup");

const GROUP_ID = 30131, HOST_UID = (161 << 16) | 92, PART = { ROOT: 0, TITLE: 1, UNDER: 2 };
const uid = (part) => (GROUP_ID << 16) | part;
const words = (fontId, textColor, rawY, height) => ({ type: TYPE_TEXT, text: "", fontId, textColor, textShadowed: true, xTextAlignment: 1, yTextAlignment: 1, widthMode: 1, rawY, rawHeight: height, height });
function definition() {
  const { widgets, add } = createWidgetGroup(GROUP_ID);
  const root = add(PART.ROOT, -1, { rawWidth: 380, width: 380, rawHeight: 52, height: 52, xPositionMode: 1, rawY: 10 });
  add(PART.TITLE, root, words(645, 0xe9d9ff, 0, 28));
  add(PART.UNDER, root, words(496, 0xf3e6b8, 28, 18));
  return { groupId: GROUP_ID, widgets };
}
const shown = new WeakMap();                                   // player -> { mount, text }
/** Shows [title, under], or takes it away with null. Only what has changed is sent. */
function show(player, lines) {
  const had = shown.get(player), sender = player.getPacketSender();
  if (!lines) { if (had) { shown.delete(player); sender.closeSubInterfaceMount(had.mount); } return; }
  const text = lines.join("|"); if (had?.text === text) return;
  const mount = had?.mount ?? sender.mountSubInterface(HOST_UID, GROUP_ID, 1);
  sender.sendString(lines[0], uid(PART.TITLE)).sendString(lines[1], uid(PART.UNDER)); shown.set(player, { mount, text });
}
module.exports = { definition, show };

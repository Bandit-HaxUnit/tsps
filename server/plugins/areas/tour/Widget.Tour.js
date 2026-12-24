"use strict";

/** What lies over a tour: two dark bars, a title or a line of text, and a button to leave. */
const { createWidgetGroup, FLAG_OP1, TYPE_RECTANGLE, TYPE_TEXT } = require("../../interface/widgetGroup");

const GROUP_ID = 30130, HOST_UID = (161 << 16) | 92;          // over the whole game frame
const PART = { ROOT: 0, TOP: 1, BOTTOM: 2, TITLE: 3, UNDER: 4, CAPTION: 5, SKIP: 6, SKIP_TEXT: 7 };
const FONT = { QUILL: 645, BOLD: 496 }, TOP = 46, BOTTOM = 64;
const uid = (part) => (GROUP_ID << 16) | part;
/** The full width of the screen, `height` tall, `y` from the top, the bottom or the middle. */
const wide = (height, y, from = 0) => ({ rawWidth: 0, widthMode: 1, rawHeight: height, height, rawY: y, yPositionMode: { top: 0, middle: 1, bottom: 2 }[from] ?? 0 });
const words = (fontId, textColor, extra) => ({ type: TYPE_TEXT, text: "", fontId, textColor, textShadowed: true, xTextAlignment: 1, yTextAlignment: 1, ...extra });

function definition() {
  const { widgets, add } = createWidgetGroup(GROUP_ID), dark = { type: TYPE_RECTANGLE, filled: true, color: 0x000000 };
  const root = add(PART.ROOT, -1, { widthMode: 1, heightMode: 1 });
  add(PART.TOP, root, { ...dark, ...wide(TOP, 0, "top") });
  add(PART.BOTTOM, root, { ...dark, ...wide(BOTTOM, 0, "bottom") });
  add(PART.TITLE, root, words(FONT.QUILL, 0xffc95c, wide(40, -24, "middle")));
  add(PART.UNDER, root, words(FONT.BOLD, 0xe8ded0, wide(24, 10, "middle")));
  add(PART.CAPTION, root, words(FONT.QUILL, 0xf1e6cf, wide(BOTTOM, 0, "bottom")));
  const corner = { rawX: 10, xPositionMode: 2, rawY: 11, rawWidth: 84, width: 84, rawHeight: 24, height: 24, actions: ["Skip tour"], flags: FLAG_OP1 };
  add(PART.SKIP, root, { type: TYPE_RECTANGLE, filled: true, color: 0x3b2f20, mouseOverColor: 0x54432c, ...corner });
  add(PART.SKIP_TEXT, root, words(FONT.BOLD, 0xffd27f, { ...corner, text: "Skip tour" }));
  return { groupId: GROUP_ID, widgets };
}

const show = (player) => player.getPacketSender().mountSubInterface(HOST_UID, GROUP_ID, 1);
const close = (player, mount) => player.getPacketSender().closeSubInterfaceMount(mount);
const write = (player, { title = "", under = "", caption = "" }) => player.getPacketSender().sendString(title, uid(PART.TITLE)).sendString(under, uid(PART.UNDER)).sendString(caption, uid(PART.CAPTION));

module.exports = { definition, show, close, write, SKIP: [uid(PART.SKIP), uid(PART.SKIP_TEXT)] };

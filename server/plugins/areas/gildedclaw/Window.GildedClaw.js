"use strict";

/**
 * Windows in the game's own warm stone: a frame, etched panels, bank pills for buttons, sockets for things. Everything that changes
 * is sent as words, an item or shown and hidden, so that it looks the same in any client. Children are numbered in the order they
 * are drawn. A window never decides anything: it tells its owner what was clicked, and only while it is open.
 */
const { TYPE_GRAPHIC, TYPE_RECTANGLE, TYPE_TEXT, FLAG_OP1, createWidgetGroup } = require("../../interface/widgetGroup");
const MODAL = (161 << 16) | 16, FRAME_SCRIPT = 227, HOVER = 69, GREY = 1141, CRIMSON = 1150, CORNER = 6;
const INK = { title: 0xff981f, gold: 0xffb83f, white: 0xffffff, text: 0xe8dfd0, soft: 0xb8afa0, good: 0x4ee48a, bad: 0xf04848, rim: 0xc8963e };
/** How wide words are in the three fonts, for the test that nothing is cut off. */
const ADVANCES = {
  495: [3, 3, 5, 13, 8, 11, 11, 4, 4, 4, 9, 7, 4, 6, 3, 6, 8, 6, 8, 7, 7, 7, 8, 7, 8, 8, 3, 4, 6, 8, 6, 8, 13, 8, 7, 7, 7, 6, 6, 8, 7, 3, 7, 7, 6, 9, 8, 8, 7, 8, 7, 7, 5, 8, 7, 9, 7, 7, 7, 5, 6, 5, 8, 9, 4, 7, 7, 6, 7, 7, 6, 7, 7, 3, 6, 6, 3, 9, 7, 7, 7, 7, 5, 7, 5, 7, 7, 7, 7, 7, 7, 5, 3, 5, 11],
  496: [4, 4, 7, 14, 9, 12, 12, 4, 5, 5, 10, 8, 4, 8, 4, 7, 9, 7, 9, 8, 8, 8, 9, 7, 9, 9, 4, 5, 7, 9, 7, 9, 14, 9, 8, 8, 8, 7, 7, 9, 8, 4, 8, 8, 7, 10, 9, 9, 8, 9, 8, 8, 6, 9, 8, 10, 8, 8, 8, 6, 7, 6, 9, 10, 5, 8, 8, 7, 8, 8, 7, 8, 8, 4, 7, 7, 4, 10, 8, 8, 8, 8, 6, 8, 6, 8, 8, 9, 8, 8, 8, 6, 4, 6, 12],
};
const plain = (words) => String(words).replace(/<br>/g, " ").replace(/<[^>]*>/g, ""), widthOf = (font, words) => [...plain(words)].reduce((n, c) => n + (ADVANCES[font === 494 ? 495 : font][c.charCodeAt(0) - 32] ?? 0), 0);
function linesOf(font, words, room) { let lines = 0; for (const part of String(words).split("<br>")) { let used = 0; lines++; for (const word of plain(part).split(" ")) { const w = widthOf(font, word), gap = used ? widthOf(font, " ") : 0; if (used && used + gap + w > room) { lines++; used = w; } else used += gap + w; } } return lines; }

const windows = [];
class Window {
  constructor(group, title, w = 494, h = 316, over = false) {
    this.g = createWidgetGroup(group); Object.assign(this, { group, title, w, h, over, last: 0, keys: new Map(), spots: new Map(), shows: new WeakMap() }); windows.push(this);
    this.root = this.g.add(0, -1, { widthMode: 1, heightMode: 1 }); this.panel = over ? this.root : this.put(this.root, { rawWidth: w, rawHeight: h, width: w, height: h, xPositionMode: 1, yPositionMode: 1, noClickThrough: true }).id; if (!over) this.frame = this.put(this.panel, { rawWidth: w, rawHeight: h, width: w, height: h }).n;
  }
  uid(n) { return (this.group << 16) | n; }
  put(parent, spec) { const n = ++this.last; return { n, id: this.g.add(n, parent, spec) }; }
  at(x, y, w, h, spec) { return { rawX: x, rawY: y, rawWidth: w, rawHeight: h, width: w, height: h, ...spec }; }
  layer(parent, x, y, w, h, spec = {}) { return this.put(parent, this.at(x, y, w, h, spec)); }
  box(parent, x, y, w, h, color, opacity = 0, spec = {}) { return this.put(parent, this.at(x, y, w, h, { type: TYPE_RECTANGLE, filled: true, color, opacity, ...spec })); }
  sprite(parent, x, y, w, h, spriteId, spec = {}) { return this.put(parent, this.at(x, y, w, h, { type: TYPE_GRAPHIC, spriteId, ...spec })); }
  /** align: 0 left, 1 middle, 2 right. fits: the longest words it will ever have to show. */
  text(parent, x, y, w, h, words, { font = 495, color = INK.text, align = 0, top = 1, fits = words, ...spec } = {}) { const t = this.put(parent, this.at(x, y, w, h, { type: TYPE_TEXT, text: words, fontId: font, textColor: color, textShadowed: true, xTextAlignment: align, yTextAlignment: top, ...spec })); this.spots.set(t.n, { font, w, h, fits: [fits].flat() }); return t; }
  /** A panel with the exchange's double edge. */
  etched(parent, x, y, w, h, opacity = 195) { this.box(parent, x + 2, y + 2, w - 4, h - 4, 0x1e1913, opacity); this.box(parent, x, y, w, h, 0x383023, 0, { filled: false }); this.box(parent, x + 1, y + 1, w - 2, h - 2, 0x5a5245, 0, { filled: false }); }
  pill(parent, w, h, first) { const c = CORNER, t = { spriteTiling: true }, s = (n) => first + n; this.sprite(parent, c, c, w - 2 * c, h - 2 * c, s(4), t); this.sprite(parent, c, 0, w - 2 * c, c, s(1), t); this.sprite(parent, c, h - c, w - 2 * c, c, s(7), t); this.sprite(parent, 0, c, c, h - 2 * c, s(3), t); this.sprite(parent, w - c, c, c, h - 2 * c, s(5), t); this.sprite(parent, 0, 0, c, c, s(0)); this.sprite(parent, w - c, 0, c, c, s(2)); this.sprite(parent, 0, h - c, c, c, s(6)); this.sprite(parent, w - c, h - c, c, c, s(8)); }
  /** Something to press. It is grey, or crimson when chosen; out of reach it fades and can't be pressed. */
  button(parent, key, x, y, w, h, words, { op = "Select", font = 495, fits = words, chosen = false } = {}) {
    const all = this.layer(parent, x, y, w, h), grey = this.layer(all.id, 0, 0, w, h, chosen ? { hidden: true, isHidden: true } : {}); this.pill(grey.id, w, h, GREY); const red = this.layer(all.id, 0, 0, w, h, chosen ? {} : { hidden: true, isHidden: true }); this.pill(red.id, w, h, CRIMSON);
    const label = this.text(all.id, 3, 0, w - 6, h, words, { font, align: 1, color: INK.white, fits }), sheen = this.box(all.id, 1, 1, w - 2, h - 2, 0xffffff, 230, { hidden: true, isHidden: true }), shade = this.box(all.id, 0, 0, w, h, 0x1e1913, 90, { hidden: true, isHidden: true });
    const hit = this.box(all.id, 0, 0, w, h, 0, 255, { actions: [op], flags: FLAG_OP1, onMouseOver: [HOVER, 0, sheen.id], onMouseLeave: [HOVER, 1, sheen.id] }); const k = { all, grey, red, label, shade, hit }; this.keys.set(key, k); return k;
  }
  /** A place for a thing, 36 by 36, with the thing in it. */
  socket(parent, x, y, spec = {}) { this.sprite(parent, x, y, 36, 36, 170); return this.thing(parent, x, y + 2, spec); }
  thing(parent, x, y, spec = {}) { return this.put(parent, this.at(x, y, 36, 32, { type: TYPE_GRAPHIC, itemQuantityMode: 0, ...spec })); }

  // ---------------------------------------------------------------- while it is open
  open(player) { player.setInterfaceId(this.group); this.shows.set(player, new Map()); player.getPacketSender().sendSubInterface(MODAL, this.group, 0, { postScripts: [{ scriptId: FRAME_SCRIPT, args: [this.uid(this.frame), this.title] }] }); }
  isOpen(player) { return player.getInterfaceId?.() === this.group; }
  close(player) { if (this.isOpen(player)) player.getPacketSender().sendInterfaceRemoval(); }
  /** Sends only what has changed since it was opened. */
  once(player, n, value, send) { let had = this.shows.get(player); if (!had) this.shows.set(player, had = new Map()); if (had.get(n) === value) return; had.set(n, value); send(player.getPacketSender()); }
  words(player, part, words) { this.once(player, part.n, words, (s) => s.sendString(words, this.uid(part.n))); }
  show(player, part, on) { this.once(player, part.n + .5, on, (s) => s.sendInterfaceDisplayState(this.uid(part.n), !on)); }
  item(player, part, id, amount = 1) { this.once(player, part.n, `${id}x${amount}`, (s) => (id > 0 ? s.sendItemOnInterface(this.uid(part.n), id, 0, amount) : s.clearItemOnInterface(this.uid(part.n)))); }
  move(player, part, x, y) { this.once(player, part.n + .25, `${x},${y}`, (s) => s.sendInterfacePosition(this.uid(part.n), x, y)); }
  /** state: { words, chosen, can, there } */
  set(player, key, { words, chosen = false, can = true, there = true } = {}) { const k = this.keys.get(key); this.show(player, k.all, there); if (!there) return; if (words !== undefined) this.words(player, k.label, words); this.show(player, k.grey, !chosen); this.show(player, k.red, chosen); this.show(player, k.shade, !can); this.show(player, k.hit, can); }
  register(api, pressed) { api.registerCustomInterface({ groupId: this.group, widgets: this.g.widgets }); const by = new Map([...this.keys].map(([key, k]) => [this.uid(k.hit.n), key])); if (by.size) api.onInterfaceActionButton([...by.keys()], (event) => { if (!this.over && !this.isOpen(event.player)) return false; const key = by.get(event.buttonId ?? event.interfaceId ?? event.uid); if (key === undefined) return false; pressed(event.player, key, event); return true; }); }
}
module.exports = { Window, windows, INK, widthOf, linesOf, plain };

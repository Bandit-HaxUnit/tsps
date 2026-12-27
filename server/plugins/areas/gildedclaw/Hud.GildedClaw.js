"use strict";
/** What a crew sees over the game: the alarm and why, what to do next, and the crew with what each can be told to do. */
const S = require("./Shared.GildedClaw");
const R = require("./Rules.GildedClaw");
const { Window, INK } = require("./Window.GildedClaw");
const { TYPE_TEXT } = require("../../interface/widgetGroup"); void TYPE_TEXT;
const HOST_UID = (161 << 16) | 92, BARS = 25, ROWS = 5, hud = new Window(30134, "", 0, 0, true), shown = new WeakMap();
{ const w = hud, top = w.put(w.root, { rawWidth: 420, width: 420, rawHeight: 60, height: 60, xPositionMode: 1, rawY: 8 }); w.alarm = w.text(top.id, 0, 0, 420, 20, "", { font: 496, align: 1, color: 0xffe9a8, fits: `Alarm ${"|".repeat(BARS)}` }); w.next = w.text(top.id, 0, 20, 420, 16, "", { align: 1, color: INK.white, fits: "Open the high rollers' back door" }); w.why = w.text(top.id, 0, 36, 420, 16, "", { align: 1, color: 0xffab4a, fits: "Smoke, where there shouldn't be any" });
  const side = w.put(w.root, { rawWidth: 158, width: 158, rawHeight: 172, height: 172, rawX: 6, rawY: 46 }); w.rows = Array.from({ length: ROWS }, (_, k) => w.button(side.id, `row:${k}`, 0, 23 * k, 158, 21, "", { op: "Order", fits: ["Celestine: Fetch a guard's keys", "Celestine: 88 s"] })); w.button(side.id, "wait", 0, 23 * ROWS, 78, 21, "", { op: "Order", fits: ["Wait here", "Follow me"] }); w.button(side.id, "drop", 80, 23 * ROWS, 78, 21, "", { op: "Order", fits: "Drop bag (4)" }); w.bags = w.text(side.id, 2, 23 * ROWS + 24, 156, 16, "", { color: INK.gold, fits: "Bags: you 4 of 5, crew 7" }); }
/** Whoever has something to do when this player says so: roles, then "nerve". */
function rows(h, player) { const role = h.role(player), out = role === "you" ? [] : [role]; out.push(...h.mates.map((m) => m.who)); if (role === "you") out.push("nerve"); return out.slice(0, ROWS); }
function hide(player) { const had = shown.get(player); if (had === undefined) return; shown.delete(player); hud.shows.delete(player); player.getPacketSender().closeSubInterfaceMount(had); }
function show(player, h, next) {
  if (!shown.has(player)) { hud.shows.delete(player); shown.set(player, player.getPacketSender().mountSubInterface(HOST_UID, hud.group, 1)); } const full = Math.round(BARS * h.alarm / 100), colour = h.hunting ? "ff5a4a" : h.alarm >= 30 ? "ffab4a" : "9fd8a0", list = rows(h, player), m = h.mind.get(player); if (!m) return;
  hud.words(player, hud.alarm, `Alarm  <col=${colour}>${"|".repeat(full)}</col><col=6a6a6a>${"|".repeat(BARS - full)}</col>`); hud.words(player, hud.next, next.text ?? ""); hud.words(player, hud.why, h.why && h.clock - (h.lastNoise ?? -99) < 12 ? `${h.why}.` : "");
  for (let k = 0; k < ROWS; k++) { const who = list[k]; if (!who || h.fight) { hud.set(player, `row:${k}`, { there: false }); continue; } const wait = Math.ceil(h.ready(who) * .6 / 5) * 5, mate = h.mates.find((x) => x.who === who), busy = Boolean(mate?.busy), name = who === "nerve" || who === h.role(player) ? "You" : R.ROLES[who].name, does = who === "nerve" ? "Look as if you belong" : R.ROLES[who].does; hud.set(player, `row:${k}`, { words: wait ? `${name}: ${wait} s` : busy ? `${name}: busy` : `${name}: ${does}`, can: !wait && !busy }); }
  const lead = player === h.leader && h.mates.length > 0 && !h.fight; hud.set(player, "wait", { there: lead, words: h.mates.some((x) => x.waiting) ? "Follow me" : "Wait here", chosen: h.mates.some((x) => x.waiting) }); hud.set(player, "drop", { there: m.bags > 0 && !h.fight, words: `Drop bag (${m.bags})` }); const crew = h.mates.reduce((n, x) => n + x.bags, 0); hud.words(player, hud.bags, m.bags || crew ? `Bags: you ${m.bags} of ${h.carry(player)}${crew ? `, crew ${crew}` : ""}` : "");
}
/** of(player): the heist they are on. */
function register(api, of) { hud.register(api, (player, key) => { const h = of(player); if (!h || h.over || h.fight) return; if (key === "wait") { const stay = !h.mates.some((m) => m.waiting); for (const m of h.mates) if (!m.busy) { if (stay) m.stay(); else m.come(); } return; } if (key === "drop") return h.drop(player); const who = rows(h, player)[Number(key.slice(4))]; if (!who) return; const no = h.ability(player, who); if (no) player.sendMessage(no); }); }
/** Right-click on one of them. */
function orders(player, h, mate) { const r = R.ROLES[mate.who]; S.choose(player, r.full, [r.does, () => { const no = h.ability(player, mate.who); if (no) player.sendMessage(no); }], mate.waiting ? ["Follow me", () => mate.come()] : ["Wait here", () => mate.stay()], ["Never mind", () => {}]); }
module.exports = { hud, show, hide, register, orders, rows };

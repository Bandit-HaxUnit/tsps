"use strict";

/**
 * The hour of the dead. Once in every day of the forest (twenty minutes of ours) a horn sounds in the Quiet Field, everybody puts
 * down what they are holding, and for three minutes both armies carry their dead home. It is only a clock and a question; what the
 * armies do in it is War.Faelwyn's, and what becomes of somebody who fights in it is Respect.Faelwyn's.
 */
const S = require("./Shared.Faelwyn");
const E = require("./Effects.Faelwyn");
const DAY = 2000, LASTS = 300, HORN = [96, 77], NOTE = 3813;
let clock = 0, on = false; const listeners = [];
const active = () => on, onChange = (listener) => { listeners.push(listener); };
/** Ticks until the horn sounds, or until the truce is over. */
const left = () => (on ? DAY - clock : DAY - LASTS - clock), minutes = (ticks) => { const s = Math.max(0, Math.round(ticks * .6)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
function sound() { const here = S.everybody(); E.sound(here, NOTE); E.graphic(here, "horn", S.at(...HORN), { height: 60 }); for (const p of here) if (!S.watching(p)) E.graphic([p], "horn", p.getLocation()); return here; }
function change(now) {
  on = now; const here = sound();
  for (const p of here) if (!S.watching(p)) p.sendMessage(on ? "<col=2a5a4a>A horn. It isn't loud. All through the forest the noise stops, and somebody near you puts their sword down on the grass. (The truce for the dead: help to carry them, and don't raise your hand to anybody)</col>" : "<col=6a2a2a>The horn sounds again. They nod to each other, and pick up their swords.</col>");
  for (const listener of listeners) listener(on);
}
function set(now) { clock = now ? DAY - LASTS : 0; change(now); }
function tick() { clock++; if (!on && clock >= DAY - LASTS) change(true); else if (on && clock >= DAY) { clock = 0; change(false); } }
module.exports = { DAY, LASTS, HORN, active, onChange, left, minutes, set, tick };

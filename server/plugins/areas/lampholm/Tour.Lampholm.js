"use strict";

/** The film for whoever is new: one look at every world, and then the lamp. ::lamptour, the book on the island and the Lamplighter show it again. */
const path = require("path");
const S = require("./Shared.Lampholm");
const { WORLDS } = require("./Gates.Lampholm");
const { createTour } = require("../tour/Tour");

/** This film goes to other areas, so its tiles are the world's own. */
const EVERYWHERE = { core: S.core, world: (x, y, z = 0) => ({ x, y, z }), at: (x, y, z = 0) => new (S.core().Location)(x, y, z) };
/** A shot in an area's own tiles. */
function inside({ x: bx, y: by }, shot) { const out = { ...shot }; for (const key of ["stand", "from", "to", "look", "lookTo", "around"]) if (shot[key]) { const [x, y, ...rest] = shot[key]; out[key] = [x + bx, y + by, ...rest]; } return out; }
const SHOTS = [
  inside(S.BASE, { name: "lpdark", ticks: 5, caption: "In the dark between the worlds, somebody leaves a light on.", stand: [32, 26], from: [32, 4, 700], to: [32, 13, 520], look: [32, 32, 200], lookTo: [32, 32, 330], level: true }),
  inside(WORLDS.harrowfield.base, { name: "lpharrow", ticks: 5, caption: "Harrowfield, where the harvest is always good.", stand: [88, 88], from: [80, 78, 760], to: [88, 80, 560], look: [88, 93, 300], level: true }),
  inside(WORLDS.saltmourn.base, { name: "lpsalt", ticks: 5, caption: "Saltmourn, where a bell rings under the sea.", stand: [56, 88], from: [76, 62, 860], to: [67, 68, 640], look: [58, 92, 250], level: true }),
  inside(WORLDS.yulemourne.base, { name: "lpyule", ticks: 5, caption: "Yulemourne, where it is always Christmas Eve.", stand: [92, 82], from: [82, 76, 700], to: [92, 73, 760], look: [92, 88, 520], level: true }),
  inside(WORLDS.mascarelle.base, { name: "lpmask", ticks: 5, caption: "Mascarelle, where the music must never stop.", stand: [96, 96], from: [87, 90, 640], to: [96, 86, 520], look: [96, 102, 200], level: true }),
  inside(WORLDS.asterfell.base, { name: "lpstar", ticks: 5, caption: "Asterfell, where a star came down, and still breathes.", stand: [97, 86], from: [91, 84, 540], to: [99, 82, 470], look: [97, 97, 90], level: true }),
  inside(WORLDS.sanctevere.base, { name: "lpring", ticks: 5, caption: "Sanctevere, where everybody is blessed, and watched.", stand: [96, 78], from: [96, 66, 420], to: [96, 78, 660], look: [96, 95, 500], lookTo: [96, 100, 850], level: true }),
  inside(WORLDS.faelwyn.base, { name: "lpelves", ticks: 5, caption: "Faelwyn, a thousand years at war.", stand: [96, 86], from: [96, 72, 520], to: [91, 77, 820], look: [96, 100, 700], lookTo: [96, 102, 950], level: true }),
  inside(WORLDS.gildedclaw.base, { name: "lpclaw", ticks: 5, caption: "The Gilded Claw, where the drinks are free. Nothing else is.", stand: [96, 66], from: [84, 62, 620], to: [96, 60, 520], look: [96, 84, 330], level: true }),
  inside(S.BASE, { name: "lphome", ticks: 7, caption: "One lamp for each. Choose a gate, and step through.", stand: [32, 26], around: [32, 32], from: [29, 21, 300], to: [35, 21, 400], look: [32, 32, 330], lookTo: [32, 34, 360], level: true }),
];
const tour = createTour({
  command: "lamptour", help: "Watch the film of all the worlds (again to stop)", name: "Lampholm", area: EVERYWHERE, shots: SHOTS, returnTo: "lampholm.tour-return", voice: path.join(__dirname, "voice"),
  title: { title: "Lampholm", under: "The island between the worlds" }, credits: { title: "Lampholm", under: "Talk to the Lamplighter, or walk up to a gate." },
});
module.exports = { SHOTS, tour, play: (player) => tour.start({ player, parts: [] }) };

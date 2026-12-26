"use strict";

/** ::harrowtour, a film of the village (areas/tour). The last shot plays in a scene of the player's own, so no real fight on the ring is disturbed. */
const path = require("path");
const Moves = require("../people/Moves.People");
const S = require("./Shared.Harrowfield");
const King = require("./King.Harrowfield");
const { createTour } = require("../tour/Tour");

const KING_SPEAKS = 9;                                        // he waits for the line about him to end
/** The shots, as areas/tour/Tour.js reads them. */
const SHOTS = [
  { name: "fields", ticks: 11, caption: "Forty households, one mill, and the best barley between here and the sea.", stand: [62, 80], from: [38, 58, 1000], to: [60, 76, 760], look: [62, 84, 100], lookTo: [86, 94, 250] },
  { name: "square", ticks: 11, caption: "In autumn, they thank whoever needs thanking.", stand: [88, 88], around: [88, 92], from: [84, 80, 620], to: [100, 90, 520], look: [88, 93, 300], level: true },
  { name: "keep", ticks: 9, caption: "Reeve Aldith Marrow keeps the peace from Harrow Keep. Wipe your feet.", stand: [88, 108], from: [94, 99, 700], to: [88, 103, 480], look: [88, 117, 260] },
  { name: "mill", ticks: 9, caption: "The sails turn without any wind. Nobody likes to mention it.", stand: [54, 104], from: [42, 94, 560], to: [58, 93, 760], look: [51, 109, 520], level: true },
  { name: "farm", ticks: 9, caption: "The scarecrows are brought in at night. And counted.", stand: [74, 47], from: [88, 37, 520], to: [68, 34, 560], look: [73, 45, 60] },
  { name: "lake", ticks: 9, caption: "Something lives under the lily pads. Wenna throws it a bun on Sundays.", stand: [109, 45], from: [122, 56, 700], to: [118, 38, 420], look: [110, 45, 80] },
  { name: "bridge", ticks: 9, caption: "Over the bridge, the stories get older.", stand: [113, 96], from: [110, 84, 420], to: [119, 86, 640], look: [118, 96, 120], lookTo: [128, 98, 120] },
  { name: "wood", ticks: 10, caption: "People tie their wishes to the Hollow Oak. The Stag reads them.", stand: [138, 62], from: [146, 47, 520], to: [138, 47, 760], look: [142, 59, 520], level: true },
  { name: "barrows", ticks: 10, caption: "The barrow doors open outwards.", stand: [142, 106], from: [132, 93, 420], to: [146, 97, 620], look: [142, 112, 100] },
  { name: "hills", ticks: 9, caption: "The hills are for people with good boots and no family.", stand: [101, 140], from: [90, 133, 760], to: [104, 131, 620], look: [102, 147, 200], level: true },
  { name: "king", ticks: 26, caption: "And under the Threshing Ring, he sleeps. Until somebody puts grain on the stone.", stand: [46, 66], from: [46, 63, 520], to: [42, 65, 420], look: [46, 76, 230], lookTo: [46, 76, 290], level: true, play: kingRises, waits: KING_SPEAKS },
];

/** The king climbs out of the ring and shows what he can do. Nobody is hurt. */
function kingRises(player, state, { scenes, step, shake: rumble, clear }, wait) {
  const [mx, my] = King.MIDDLE, at = (ticks, run) => step(player, state, wait + ticks, run), { Graphic } = S.core();
  const scene = scenes.open(player, "Harrowfield tour", [[S.BASE.x + 32, S.BASE.x + 159, S.BASE.y + 32, S.BASE.y + 159, 0]]);
  let king = null;
  const pose = (name) => king && Moves.play(S.core(), king, name, () => King.named("seq", `library_harvest_${name}`));
  const show = (name, tiles, delay = () => 0) => { for (const t of tiles) player.getPacketSender().sendGraphic(Object.assign(new Graphic(King.named("fx", `harrowfield_${name}`)), { delay: delay(t), height: 0 }), S.at(mx + t.dx, my + t.dy)); };
  const shake = (amount) => rumble(player, amount);
  const front = King.TILES.filter((t) => t.dy < 0 && Math.hypot(t.dx, t.dy) <= 6.4), rows = King.TILES.filter((t) => ((t.dx + 20) >> 1) & 1);
  at(5, () => { show("awaken", [{ dx: 0, dy: 0 }]); shake(5); });
  at(8, () => {
    shake(0); const { x, y } = S.world(mx - 1, my - 1); king = scenes.actor(scene, S.NPC.harvest_king, [x, y, 0], [x + 1, y - 9]);
    king?.setScriptedMovement(true); for (const flag of ["combat:no-retaliate", "interaction:keep"]) king?.setFlag(flag);
    pose("invoke");
  });
  at(KING_SPEAKS, () => { king?.forceChat("WHO CALLS THE HARVEST EARLY?"); clear(player); });
  at(13, () => show("mark", front)); at(14, () => pose("swing")); at(16, () => show("chaff", front, (t) => Math.round(3 * Math.hypot(t.dx, t.dy))));
  at(18, () => show("mark", rows)); at(20, () => pose("slam")); at(21, () => { show("reap", rows); shake(4); }); at(23, () => shake(0));
}

module.exports = createTour({
  command: "harrowtour", help: "Watch a film of Harrowfield (again to stop)", name: "Harrowfield", area: S, shots: SHOTS, returnTo: "harrowfield.tour-return", voice: path.join(__dirname, "voice"),
  title: { title: "Harrowfield", under: "A harvest village, and what sleeps under it" }, credits: { title: "Harrowfield", under: "Come for the harvest. Bring some grain." },
});

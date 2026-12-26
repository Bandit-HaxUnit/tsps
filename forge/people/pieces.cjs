"use strict";
// What makes somebody themselves and isn't in the game's wardrobe: masks, faces of gold, antlers, lamps. Cut out of the library's own
// models and put on the game's skeleton: the head (bone 1, and bone 15 for the head in a dialogue), the right hand (50), the back (8).
const path = require("node:path"), FIRST = 1010000, from = (key) => path.join(__dirname, "../library/out/model", `${key}.bin`);
const HEAD = { at: [0, -176, -8], scale: .85, move: [0, -181, -8], label: 1 }, FACE = { at: [0, -176, -8], scale: .85 * 3.75, move: [0, -25, -9], label: 15, prio: 9 };
const list = [];
/** Something on the head: both the one in the world and the one in a dialogue. */
const head = (name, key, what, more = {}) => { const { up = 0, back = 0, size = 1, tall = 1, ...rest } = more, k = (s) => [s * size, s * size * tall, s * size]; list.push({ name, from: from(key), ...what, ...HEAD, ...rest, scale: k(HEAD.scale), move: [0, HEAD.move[1] - up, HEAD.move[2] + back] }, { name: `${name}_face`, from: from(key), ...what, ...FACE, ...rest, label: 15, scale: k(FACE.scale), move: [0, FACE.move[1] - up * 3.75, FACE.move[2] + back * 3.75] }); };
/** Something in the right hand, held by the point `grip` and standing up. */
const hand = (name, key, what, grip, more = {}) => list.push({ name, from: from(key), ...what, at: grip, turn: [90, 0, 0], move: [-30, -96, 0], label: 50, ...more });
const back = (name, key, what, more = {}) => list.push({ name, from: from(key), ...what, at: [0, -160, 0], scale: .85, move: [0, -140, -2], label: 8, ...more });
module.exports = { list, head, hand, back, from, id: (name) => { const k = list.findIndex((p) => p.name === name); if (k < 0) throw new Error(`no piece ${name}`); return FIRST + k; }, FIRST };

head("beak", "m_corvane", { only: { bones: [3] } }, { at: [0, -218, -8] }); head("sun_face", "m_valcorin", { only: { bones: [3] } }, { at: [0, -210, -2], size: .95 });
head("mask_ivory", "m_isaura", { pick: [43, 44, 45, 46, 47, 48, 49] }); head("mask_red", "m_guest_red", { pick: [31, 32, 33, 34, 35, 36, 37] }); head("mask_gold", "m_guest_teal", { pick: [42, 43, 44, 45, 46, 47] }); head("mask_cat", "m_guest_cat", { pick: [42, 43, 44, 45, 46, 47, 48] });
head("mask_moth", "m_falena", { pick: [43, 44, 45, 46, 47, 48, 49, 56, 57, 58, 59, 60, 67, 68, 69, 70, 71] }); head("mask_white_half", "m_ottone", { pick: [33, 34, 35, 36, 37, 38, 39] });
head("plume_ivory", "m_isaura", { pick: [52, 53, 54, 55] }, { up: 2 }); head("plume_teal", "m_guest_teal", { pick: [48, 49, 50, 51] }, { up: 2 }); back("moth_wings", "m_falena", { pick: [50, 51, 52, 53, 54, 55, 61, 62, 63, 64, 65, 66] }, { move: [0, -138, 6] });
hand("lamp_pole", "lh_lamplighter", { only: { bones: [14], not: ["6/2"] } }, [-45, -62, -12]);
const n = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
head("antlers_hunter", "y_hunter", { pick: [229, 230] }, { at: [0, -190, -14] }); head("antlers_yule", "y_yule", { pick: n(193, 230) }, { at: [0, -210, -12] });
head("halo_crown", "sv_first", { pick: [43] }, { at: [0, -207, 0], up: 3 }); head("halo_broken", "sv_azrekhan", { pick: [33] }, { at: [0, -225, -4] }); head("ear_horns", "sv_listener", { pick: [6, 7, 8, 9, 15] }, { at: [0, -188, -14] });
hand("staff_ring", "sv_first", { pick: [76, 77, 78] }, [-54, -92, -10]); hand("staff_broken", "sv_azrekhan", { pick: [73, 74] }, [-67, -96, -14]); hand("staff_star", "st_oriel", { pick: [105, 106] }, [-54, -92, -12]); hand("staff_keeper", "sv_keeper2", { pick: [37, 38, 39] }, [-45, -84, -14]);
head("mask_black", "m_bellino", { pick: n(8, 14) }); head("guard_face", "m_guard", { pick: n(20, 27) }, { at: [0, -192, -4] }); head("moon_crown", "fw_maevara", { pick: [50] }, { at: [0, -202, 0], up: 2 }); head("twig_crown", "fw_weaver", { pick: n(41, 45) }, { at: [0, -200, 0], up: 2 });
hand("staff_moon", "fw_maevara", { pick: [72, 73] }, [-50, -98, -8]); hand("staff_weaver", "fw_weaver", { pick: [58, 59] }, [-47, -96, -8]); hand("spear_ithrenn", "fw_ithrenn", { pick: [138, 139, 140, 142, 143, 144, 145, 146] }, [-50, -98, -8]);
head("wheat_crown", "harvest_king", { pick: n(140, 173) }, { at: [0, -411, -33], size: .42 }); head("sun_halo", "harvest_priest", { pick: [25] }); hand("staff_sun", "harvest_priest", { pick: [44, 45, 51] }, [-45, -84, -14]); head("wheat_sprig", "reeve", { pick: [71] });
for (const face of [false, true]) { const h = face ? FACE : HEAD, half = (side) => ({ from: from("bone_priest"), pick: [12, 13, 14, 15, 16, 17], ...h, scale: [h.scale * side, h.scale, h.scale], move: [0, h.move[1] - 1, h.move[2]] }); list.push({ name: `priest_antlers${face ? "_face" : ""}`, label: h.label, prio: h.prio, of: [half(1), half(-1)] }); }
hand("bone_staff", "bone_priest", { pick: n(102, 112) }, [-45, -84, -14]); hand("bell_staff", "osric", { pick: n(150, 161) }, [-151, -150, -54], { scale: .4 });
head("glass_shard", "st_husk", { pick: [8] }, { at: [0, -178, -8] });
head("bishop_crown", "sv_first", { pick: [41, 42] }, { at: [0, -207, 0], up: -7 });

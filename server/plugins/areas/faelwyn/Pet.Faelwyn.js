"use strict";

/** Truce, a white fawn with one silver antler and one violet: a pet, like every other, kept by the Pets plugin. */
const S = require("./Shared.Faelwyn");
const ITEM = 50759;
const SAYS = ["It leans against your left leg, thinks about it, and goes round to lean against the right one.", "It has found a flower, and isn't eating it. It wants you to see.", "It listens to something a long way off, with one ear for each side.", "It puts its nose into your hand. One of its antlers is warm, and the other one is cold."];
function register(api) {
  api.onCustomEvent("pets:extensions", ({ pets }) => { pets.push({ petId: S.NPC.fw_fawn, itemId: ITEM, enumName: "TRUCE_FAWN", faelwyn: true }); });
  api.onCustomEvent("pets:interact", (event) => { if (!event.pet?.faelwyn || !/talk/i.test(event.action ?? "")) return; event.handled = true; S.say(event.player, [["box", S.pick(SAYS)]]); });
}
module.exports = { ITEM, register };

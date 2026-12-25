"use strict";

/** A white dove with a gold ring round its neck: a pet, like every other, kept by the Pets plugin. */
const S = require("./Shared.Sanctevere");
const ITEM = 50749;
const SAYS = ["It tilts its head. It has pale eyes, for a dove.", "It bows to you, and then it bows to a stone.", "It walks once round you, in a perfect ring, and looks pleased.", "It won't eat until you have. You can't decide whether that is manners or a precaution."];
function register(api) {
  api.onCustomEvent("pets:extensions", ({ pets }) => { pets.push({ petId: S.NPC.sv_pet, itemId: ITEM, enumName: "RINGDOVE", sanctevere: true }); });
  api.onCustomEvent("pets:interact", (event) => { if (!event.pet?.sanctevere || !/talk/i.test(event.action ?? "")) return; event.handled = true; S.say(event.player, [["box", S.pick(SAYS)]]); });
}
module.exports = { ITEM, register };

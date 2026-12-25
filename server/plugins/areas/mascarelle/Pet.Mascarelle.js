"use strict";

/** The Count's smallest guest: a pet, like every other, kept by the Pets plugin. */
const S = require("./Shared.Mascarelle");
const ITEM = 50723;
const SAYS = ["She curtsies. She does it again, in case you missed it.", "'One,' she says. 'Two.' She looks up at you until you say three.", "There is a crack behind her ear. She has filled it in with a bit of gold.", "She has been dancing with your shoe. She would like it known that the shoe leads."];
function register(api) {
  api.onCustomEvent("pets:extensions", ({ pets }) => { pets.push({ petId: S.NPC.m_pet, itemId: ITEM, enumName: "LITTLE_PORCELAIN", mascarelle: true }); });
  api.onCustomEvent("pets:interact", (event) => { if (!event.pet?.mascarelle || !/talk/i.test(event.action ?? "")) return; event.handled = true; S.say(event.player, [["box", S.pick(SAYS)]]); });
}
module.exports = { ITEM, register };

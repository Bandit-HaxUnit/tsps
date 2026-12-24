"use strict";

/** Osric's handbell calls a small white gull that isn't quite there: a pet, like every other, kept by the Pets plugin. */
const S = require("./Shared.Saltmourn");
const ITEM = 50702;
const SAYS = ["It opens its beak and four notes of a bell come out.", "It counts the people near you. Twice.", "It has a very small ribbon round one leg. The ribbon says 'home'."];
function register(api) {
  api.onCustomEvent("pets:extensions", ({ pets }) => { pets.push({ petId: S.NPC.bell_gull, itemId: ITEM, enumName: "GHOSTLY_GULL", saltmourn: true }); });
  api.onCustomEvent("pets:interact", (event) => {
    if (!event.pet?.saltmourn || !/talk/i.test(event.action ?? "")) return;
    event.handled = true; S.say(event.player, [["box", S.pick(SAYS)]]);
  });
}
module.exports = { ITEM, register };

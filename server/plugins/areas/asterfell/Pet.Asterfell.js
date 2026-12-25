"use strict";

/** The star's smallest splinter: a pet, like every other, kept by the Pets plugin. */
const S = require("./Shared.Asterfell");
const ITEM = 50730;
const SAYS = ["It goes bright, and then dim, and then bright. You think that it's telling you about its day.", "It has got hold of your bootlace. It doesn't want anything. It only likes to hold on to something.", "You hum the first line. It hums the second. Neither of you has ever got to the end without laughing.", "It hides behind your leg, and looks out, and hides. It would like you to be surprised."];
function register(api) {
  api.onCustomEvent("pets:extensions", ({ pets }) => { pets.push({ petId: S.NPC.st_pet, itemId: ITEM, enumName: "LITTLE_LIGHT", asterfell: true }); });
  api.onCustomEvent("pets:interact", (event) => { if (!event.pet?.asterfell || !/talk/i.test(event.action ?? "")) return; event.handled = true; S.say(event.player, [["box", S.pick(SAYS)]]); });
}
module.exports = { ITEM, register };

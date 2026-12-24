"use strict";

/** Tatters, a toy that Yule had not quite finished with: a pet, like every other, kept by the Pets plugin. */
const S = require("./Shared.Yulemourne");
const ITEM = 50712;
const SAYS = ["It holds up both arms. When you don't pick it up at once, it sits down and waits.", "'Is it morning?' it says. You say yes. It asks again.", "There is a name sewn under its foot. The thread is too worn to read, and it doesn't remember.", "It has put a button in your pocket. It seems to be a present."];
function register(api) {
  api.onCustomEvent("pets:extensions", ({ pets }) => { pets.push({ petId: S.NPC.yf_pet, itemId: ITEM, enumName: "TATTERS", yulemourne: true }); });
  api.onCustomEvent("pets:interact", (event) => {
    if (!event.pet?.yulemourne || !/talk/i.test(event.action ?? "")) return;
    event.handled = true; S.say(event.player, [["box", S.pick(SAYS)]]);
  });
}
module.exports = { ITEM, register };

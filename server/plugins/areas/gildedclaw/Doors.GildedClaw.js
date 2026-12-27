"use strict";

/** Everything in the casino that a hand can be laid on during a job, and what the same things say to guests. */
const S = require("./Shared.GildedClaw");
const H = require("./Heist.GildedClaw");
const R = require("./Rules.GildedClaw");
const E = require("./Effects.GildedClaw");

const near = ({ location: l, object }) => { const [x, y] = object?.getLocation ? [object.getLocation().getX(), object.getLocation().getY()] : [l.x ?? l.getX(), l.y ?? l.getY()], t = [x - S.JOB.x, y - S.JOB.y]; return t[0] < 0 || t[1] < 0 || t[0] > 191 || t[1] > 191 ? null : t; };
const doorAt = (tile) => (tile ? Object.keys(R.PLACE.doors).find((k) => R.PLACE.doors[k][0] === tile[0] && R.PLACE.doors[k][1] === tile[1]) ?? null : null);
const guests = { door_staff: "STAFF ONLY, says the door. Under it, in pencil: 'and that means you, Marlow'.", door_lock: "It's locked. From behind it comes the sound of somebody counting.", door_code: "A brass dial with ten numbers on it. The four, the seven and the one have been polished by a great many thumbs.", door_guest: "'By invitation,' says the door, in very small gold letters.", vaultdoor: "It's the biggest door you've ever seen. It hums." };
function onDoor(option) { return (event) => {
  const { player, objectId } = event, name = Object.keys(guests).find((k) => S.LOC[k] === objectId); if (!name) return false; const h = H.of(player);
  if (!h) { listens(player, event, name, option); return true; } const key = name === "vaultdoor" ? "vault" : doorAt(near(event)); if (!key) return true; if (option === "Open") h.door(player, key); else h.listen(player, key); return true;
}; }
let listens = (player, event, name) => player.sendMessage(guests[name]); const setListens = (f) => { listens = f; };
const during = (names, run, idle) => (event) => { if (!S.ours(event, ...names)) return false; const h = H.of(event.player); if (h) run(h, event.player, event); else idle?.(event.player, event); return true; };
function out(through, question) { return (h, player) => { const n = h.bagsOf(player); S.choose(player, question, ["Go", () => { if (!h.over && h.players.includes(player)) h.labour(player, 2 + 2 * n, n ? "You push the bags in first, one after another." : null, () => h.leave(player, through), 827); }], ["Not yet", () => {}]); }; }
function register(api) {
  for (const label of ["Staff door", "Locked door", "Dial door", "Velvet door", "Vault door"]) api.onObjectInteraction(label, { Open: onDoor("Open"), "Listen-at": onDoor("Listen-at") });
  api.onObjectInteraction("The cashier's safe", { Crack: during(["safe"], (h, p) => h.crack(p)), "Take-from": during(["safe_open"], (h, p) => h.load(p)), "Listen-to": during(["safe"], (h, p) => h.labour(p, 2, "You put your ear to it.", () => p.sendMessage("Tick. Tick. Tick. It's enjoying this."), 832)) });
  api.onObjectInteraction("High rollers' strongbox", { Crack: during(["strongbox"], (h, p) => h.crack(p)), "Take-from": during(["strongbox_open"], (h, p) => h.load(p)) });
  api.onObjectInteraction("Laundry chute", { "Climb-into": during(["chute"], out("chute", "Down the chute?"), (p) => p.sendMessage("It's the way the towels go. You aren't a towel.")) });
  api.onObjectInteraction("Drain", { "Climb-down": during(["drain"], out("drain", "Down the drain?")) });
  api.onObjectInteraction("Ward box", { Switch: during(["fusebox"], (h, p) => { if (!h.wards) { p.sendMessage("They're all off. Even 'not this one'."); return; } h.tackle(p, "wards", [115, 147], () => { h.wards = false; h.tellAll("Somewhere behind the wall a hum stops. The light over the vault door has gone out."); E.sound(h.players, 1487); }, "ward box"); }) });
}
module.exports = { register, onDoor, setListens, doorAt };

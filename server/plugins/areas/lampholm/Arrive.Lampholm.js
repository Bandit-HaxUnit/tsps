"use strict";

/**
 * Who comes to the island by themselves: new players, who see the film first; whoever dies, unless the place where they died has a
 * rule of its own; and whoever casts a home teleport. All of it only where the world says so ("Lampholm:start" in world.json).
 */
const S = require("./Shared.Lampholm");

const FILM = "lampholm.film-waiting", SETTLE = 3;
const on = () => S.api().getPluginConfig("Lampholm:start", false) === true;
let film = () => {}; const since = new Map();
const settle = (player) => { player.moveTo(S.at(...S.ARRIVE)); };

function login({ player, isNewAccount }) {
  if (!on() || (player.getProfile?.() ?? "main") !== "main") return;   // leagues and the like begin in their own way
  if (isNewAccount) { settle(player); player.setAttribute(FILM, true); }
  if (player.getAttribute(FILM) === true) since.set(player, 0);
}
/** "account:skip-onboarding": a bot, or a test's account. It stands where it would have stood, and sees no film. */
function skip({ player }) { if (player?.getAttribute(FILM) !== true) return; player.setAttribute(FILM, null); since.delete(player); if (S.isHere(player)) player.moveTo(S.core().GameConstants.DEFAULT_LOCATION.clone()); }
/** The character is designed first. Nobody is asked about Ironman here: this world is for looking round. */
function designed({ player }) { if (player?.getAttribute(FILM) === true) player.setAttribute("ironman:initial-setup-pending", false); }
const busy = (player) => (player.getInterfaceId?.() ?? -1) > 0 || player.getDialogueManager?.()?.isActive?.() === true;
function tick() {
  for (const [player, waited] of [...since]) {
    if (player.isRegistered?.() === false) { since.delete(player); continue; }
    if (busy(player)) { since.set(player, 0); continue; }
    if (waited < SETTLE) { since.set(player, waited + 1); continue; }
    since.delete(player); player.setAttribute(FILM, null); if (S.isHere(player)) film(player);
  }
}
function respawn(event) { if (event.handled || !event.player || !on()) return; settle(event.player); event.handled = true; event.player.sendMessage("Somebody left a light on for you."); }
/** Death's own lesson about gravestones is for another world. */
function lesson(request) { if (on()) request.skip = true; }
function teleport(request) { if (on()) request.destination = S.at(...S.ARRIVE); }
function register(api) {
  api.persistAttribute(FILM, null); api.onPlayerLogin(login); api.onPlayerLogout(({ player }) => since.delete(player));
  for (const [event, run] of Object.entries({ "account:skip-onboarding": skip, "interface:closed": designed, "account:creation-complete": designed, "player:respawn": respawn, "deaths-office:skip-tutorial": lesson, "magic:home-teleport-destination": teleport })) api.onCustomEvent(event, run);
}
module.exports = { FILM, SETTLE, on, login, skip, designed, respawn, lesson, teleport, tick, register, setFilm: (play) => { film = play; } };

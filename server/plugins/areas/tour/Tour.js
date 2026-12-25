"use strict";

/**
 * A film of a place, told by a narrator: ::harrowtour and ::saltmourntour. Every shot is a row: the player, unseen, is put near
 * what it shows (the client only loads and draws what is around them), the camera glides, and the screen is black in between.
 *
 *   { name, ticks, caption, stand, from, to, look, lookTo, around, level, play, waits }
 * stand: the player. from, to: the camera; look, lookTo: what it looks at. [x, y, height over the ground], 128 to a tile, in the
 * area's own tiles. level: the camera may look almost straight ahead; otherwise the client keeps it tilted down by 22 degrees
 * or more. play(player, state, tour) sets something going while it lasts; waits: the tick in it that must wait for the line to end.
 */
const Widget = require("./Widget.Tour");
const Voice = require("./Voice.Tour");
const { createQuestScenes } = require("../../quests/QuestScenes");

const LOADING = 2, FADE = 25, DARK = 1, CYCLES_PER_TICK = 30, EASING = "ease_in_out_sine", CARD_TICKS = 5;
let shared = null, tours = [];

/** Keeps an actor turned to the tile it was last told to face. A client that loads it again in the middle of a shot draws it facing south, and never hears of
 *  a turn that was sent once; so its angle is sent for as long as it stands there. Once it walks, or watches somebody, it turns as anyone does. */
function steady(npc) {
  if (!npc?.getPositionToFace) return npc;
  const turn = npc.setPositionToFace; let held = null;
  const hold = (to, instant) => { const from = npc.getLocation(); held = to ? { from, instant, angle: npc.constructor.travelAngle(to.getX() - from.getX(), to.getY() - from.getY()) } : null; };
  hold(npc.getPositionToFace(), true);
  npc.setPositionToFace = (to, ...rest) => { hold(to, false); return turn.call(npc, to, ...rest); };
  npc.getFaceAngle = () => { if (held && !held.from.equals(npc.getLocation())) held = null; return held && !npc.getInteractingMobile() ? { angle: held.angle, instant: held.instant } : null; };
  return npc;
}

/** command, help, name; area: its Shared unit; shots, title, credits ({ title, under }); returnTo: the attribute that remembers where they were; voice: folder.
 *  Without a command it is a scene that something else starts, with `start({ player })`; after(player): once it has been seen to the end or skipped. */
function createTour({ command, help, name, area: S, shots, title, credits, returnTo, voice, after = null }) {
  let scenes = null;
  const touring = new Map();                                  // player -> { from, at, mount, hidden }
  /** Whether somebody is watching a film: this one, or any other that comes through here. */
  const isTouring = (player) => touring.has(player) || tours.some((tour) => tour.stateOf(player));
  /** Ticks to add before whatever `waits`, so that it comes after the narrator. */
  const waits = (shot) => shot.waits ? Math.max(0, LOADING + Voice.ticks(shot.name) + 1 - shot.waits) : 0;
  const lasts = (shot) => shot.waits ? shot.ticks + waits(shot) : Math.max(shot.ticks, Voice.ticks(shot.name) + 1);

  /** Runs something later, unless the tour is over by then. */
  function step(player, state, ticks, run) { scenes.later(player, ticks, () => guard(player, state, run)); }
  /** Whatever breaks, nobody is left behind a black screen. */
  function guard(player, state, run) {
    if (touring.get(player) !== state) return;
    try { run(); } catch (error) { console.error(`[${name}] the tour broke off`, error); finish(player, state); }
  }
  function film(player, { from, to, look, lookTo = look, around, level = false }, ticks) {
    const sender = player.getPacketSender(), cut = { rate: 232, rate2: 100 }, cycles = (ticks + LOADING) * CYCLES_PER_TICK;
    const tile = ([x, y]) => { const t = S.world(x, y); return [t.x, t.y]; };
    sender.sendCameraUnlock(level);
    sender.sendCameraMoveTo(...tile(from), from[2], cut).sendCameraLookAt(...tile(look), look[2], cut);
    if (around) sender.sendCameraMoveArc(...tile(around), ...tile(to), to[2], cycles, EASING, true);
    else sender.sendCameraMoveTo(...tile(to), to[2], { cycles, easing: EASING, ignoreTerrain: true });
    sender.sendCameraLookAt(...tile(lookTo), lookTo[2], { cycles, easing: EASING, trackTarget: true });
  }
  const stands = (player, tile) => { const l = player.getLocation(), t = S.world(...tile); return Math.abs(l.getX() - t.x) <= 1 && Math.abs(l.getY() - t.y) <= 1; };
  /** The screen is black: set the next shot, and open on it once the client has had time to load it. */
  function shoot(player, state, index) {
    const shot = shots[index]; if (!shot) { roll(player, state); return; }
    const ticks = lasts(shot);
    if (state.at && !stands(player, state.at)) { finish(player, state, false); return; }   // something took them away: leave them there
    state.at = shot.stand; shot.before?.(player, state, self); player.moveTo(S.at(...shot.stand));
    // heights are counted from the floor the client stands on, and it only climbs to an upper one at the end of this tick
    if (shot.stand[2]) step(player, state, 1, () => film(player, shot, ticks - 1)); else film(player, shot, ticks);
    shot.play?.(player, state, self, waits(shot));
    step(player, state, LOADING, () => { Widget.write(player, { caption: shot.caption }); Voice.play(player, shot.name); scenes.fade(player, false, FADE); });
    step(player, state, LOADING + ticks, () => { Widget.write(player, {}); scenes.fade(player, true, FADE); });
    step(player, state, LOADING + ticks + DARK, () => shoot(player, state, index + 1));
  }
  function roll(player, state) { Widget.write(player, credits); step(player, state, CARD_TICKS, () => finish(player, state)); }

  /** Everything goes back to how it was, behind a black screen. */
  function finish(player, state, back = true) {
    if (touring.get(player) !== state) return;
    Voice.stop(player); touring.delete(player); scenes.end(player, false, { release: false });
    const sender = player.getPacketSender(); for (const slot of [0, 1, 2]) sender.sendCameraShake(slot, 0, 0, 40);
    player.setAppearanceHidden(state.hidden); player.setAttribute(returnTo, null);
    if (back) player.moveTo(new (S.core().Location)(...state.from));
    sender.sendCameraReset(); Widget.close(player, state.mount); scenes.controls(player, false); scenes.restoreTabs(player);
    scenes.later(player, back ? 2 : 0, () => scenes.fade(player, false, FADE));
    after?.(player);
  }
  function skip(player) {
    const state = touring.get(player); if (!state || state.leaving) return Boolean(state);
    state.leaving = true; Voice.stop(player); Widget.write(player, {}); scenes.fade(player, true, FADE); step(player, state, DARK, () => finish(player, state)); return true;
  }
  function start({ player, parts }) {
    if (tours.some((tour) => tour.skip(player))) return true;
    const { TeleportHandler } = S.core(), l = player.getLocation();
    if (player.getHitpoints() <= 0 || player.getPrivateArea?.() || player.getCombat().getTarget() || player.getCombat().getAttacker()) { player.sendMessage("You can't take the tour from here, or in the middle of a fight."); return true; }
    if (TeleportHandler && !TeleportHandler.checkReqs(player, S.at(...shots[0].stand))) return true;
    const first = Math.max(0, shots.findIndex((shot) => shot.name === parts?.[1]));   // ::harrowtour king starts there
    const state = { from: [l.getX(), l.getY(), l.getZ()], hidden: player.isAppearanceHidden(), at: null };
    touring.set(player, state); player.setAttribute(returnTo, state.from); player.getPacketSender().sendInterfaceRemoval();
    scenes.controls(player, true, true); scenes.hideTabs(player); scenes.fade(player, true, FADE); state.mount = Widget.show(player);
    step(player, state, DARK, () => { player.setAppearanceHidden(true); Widget.write(player, title); Voice.load(player, shots.slice(first).map((shot) => shot.name)); });
    step(player, state, DARK + CARD_TICKS, () => { Widget.write(player, {}); shoot(player, state, first); });
    return true;
  }
  /** Somebody who leaves half way is saved where they came from. */
  function loggedOut({ player }) {
    const state = touring.get(player); if (!state) return;
    touring.delete(player); scenes.end(player, true); player.setAppearanceHidden(state.hidden);
    player.setLocation(new (S.core().Location)(...state.from)); player.setAttribute(returnTo, null);
  }
  function register(api) {
    if (shared !== api.core.World) {                                // what every tour shares is set up by the first
      shared = api.core.World; tours = []; Voice.register(api); api.registerCustomInterface(Widget.definition());
      api.onInterfaceActionButton(Widget.SKIP, ({ player }) => tours.some((tour) => tour.skip(player)));
    }
    tours.push(self); if (voice) Voice.add(voice);
    scenes = createQuestScenes(api, { recoveryAttribute: returnTo });
    const { actor } = scenes; scenes.actor = (scene, id, at, face, options) => steady(actor(scene, id, at, face, options));
    if (command) api.registerCommand(command, start, api.core.PlayerRights.NONE, help);
    api.onPlayerLogout(loggedOut);
  }
  const self = { name, shots, register, start, isTouring, skip, step, stateOf: (player) => touring.get(player), get scenes() { return scenes; }, shake(player, amount) { for (const slot of [0, 1, 2]) player.getPacketSender().sendCameraShake(slot, 0, amount, 40); }, clear(player) { Widget.write(player, {}); } };
  return self;
}
module.exports = { createTour, steady };

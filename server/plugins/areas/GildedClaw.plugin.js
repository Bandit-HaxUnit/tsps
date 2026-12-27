"use strict";

/**
 * The Gilded Claw, a casino owned by a dragon (map squares 16-18, 74-76), built by forge/gildedclaw, forge/library and forge/people.
 *   ::gildedclaw goes there, ::clawtour is a film of it. ::clawfight (owner) wakes Vermeil in the middle of a job. ::clawplan and ::clawstory (owner) lay a plan and set the story.
 */
const S = require("./gildedclaw/Shared.GildedClaw");
const E = require("./gildedclaw/Effects.GildedClaw");
const H = require("./gildedclaw/Heist.GildedClaw");
const Hud = require("./gildedclaw/Hud.GildedClaw");
const Doors = require("./gildedclaw/Doors.GildedClaw");
const Plan = require("./gildedclaw/Plan.GildedClaw");
const Casino = require("./gildedclaw/Casino.GildedClaw");
const Purse = require("./gildedclaw/Purse.GildedClaw");
const Story = require("./gildedclaw/Story.GildedClaw");
const People = require("./gildedclaw/People.GildedClaw");
const Services = require("./gildedclaw/Services.GildedClaw");
const After = require("./gildedclaw/After.GildedClaw");
const R = require("./gildedclaw/Rules.GildedClaw");
const Boss = require("./gildedclaw/Boss.GildedClaw");
const Mood = require("./gildedclaw/Mood.GildedClaw");
const Tour = require("./gildedclaw/Tour.GildedClaw");

const SONG = 157;
function area() { const { Area, Boundary } = S.core(); return new (class extends Area { getName() { return "The Gilded Claw"; } getMusicTrack() { return SONG; } })([new Boundary(S.BASE.x, S.BASE.x + 191, S.BASE.y, S.BASE.y + 191, 0)]); }
function start(api) {
  const { Task, TaskManager } = api.core, units = [E, Mood, Plan, Casino, People];
  TaskManager.submit(new (class extends Task { constructor() { super(1, null, false); } execute() { for (const unit of units) try { unit.tick(); } catch (error) { console.error("[Gilded Claw] a tick broke off", error); } H.strays(); } })());
}
const visit = ({ player }) => { const { CombatFactory, TeleportHandler } = S.core(), to = S.at(...S.PLACE.spot.home); if (Tour.isTouring(player)) return true; if (CombatFactory.inCombat(player)) { player.sendMessage("You can't do that in the middle of a fight."); return true; } if (H.of(player)) { if (!H.of(player).fight) H.of(player).giveUp(player); else player.sendMessage("Not now. The front door's open, though."); return true; } if (TeleportHandler.checkReqs(player, to)) { player.getMovementQueue().reset(); player.moveTo(to); } return true; };

module.exports = {
  name: "The Gilded Claw",
  description: "The Gilded Claw, a dragon's casino on a street that never closes, and the crew who mean to rob it: ::gildedclaw.",
  register(api) {
    S.bind(api); api.persistAttribute(Purse.KEY, null); for (const unit of [Doors, Plan, Casino, Story, People, Services, Tour]) unit.register(api); Hud.register(api, H.of); Boss.register(api, H); People.doors.job = (player, npc) => { const h = H.of(player); if (!h) return false; h.speak(player, npc); return true; }; H.hooks.full = Boss.begin; H.hooks.over = (heist) => After.settle(heist);
    const orders = ({ player, npcId, npc }) => { const h = H.of(player), id = npcId ?? npc?.getId(), mate = h?.mates.find((m) => S.NPC[R.ROLES[m.who].npc] === id); if (!mate) { if (!People.keyOf(id)) return false; player.sendMessage("Orders are for when you're inside."); return true; } Hud.orders(player, h, mate); return true; };
    for (const role of Object.values(R.ROLES)) api.onNpcInteraction(role.full, { Orders: orders });
    api.registerCommand("clawfight", ({ player }) => { const h = H.of(player); if (player.getRights() === api.core.PlayerRights.NONE || !h) return false; h.full("alarm"); return true; }, api.core.PlayerRights.NONE, "Wake Mr. Vermeil (owner)");
    api.registerArea(area()); api.onServerStartup(() => start(api));
    api.registerCommand("gildedclaw", visit, api.core.PlayerRights.NONE, "Go to the Gilded Claw, a dragon's casino");
  },
};

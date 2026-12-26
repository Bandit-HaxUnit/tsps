# Trouble Brewing

Code: `server/plugins/minigames/TroubleBrewing.plugin.js` and `server/plugins/minigames/troublebrewing/`.

## Water pumps

Each team's base has a water pump (`brew_water_pump`, loc 15936): blue at 3807,2954, red at
3806,2997. From rsprox captures (recording 1849, Leagues V, ticks 730, 1041, 1050 and 1362):

- Bucket on the pump: the first bucket fills on the tick the player arrives, with
  `human_pickuptable` (832), synth 2609 and the spam message "You fill the bucket.". Each
  further empty bucket fills one per tick with the same animation and sound but no message,
  until none are left. The filled bucket stays in the empty one's slot.
- Bowl on the pump: "That bowl is too small to hold a useful amount of water, try a bucket
  instead." and nothing changes.
- Ours: the other team's pump does nothing (not captured), like the other team stations.
- Ours: the watering hole still fills every bucket at once (not captured).

Your own team's bucket goes on to `plugins/world/WaterSources.plugin.js`, which fills every
water source this way; Trouble Brewing claims the pump only to refuse a bowl or the other team.

## Brewin' guides

Eight guides lie around the minigame, six by the lobby and two in the arena. They are display copies (item 8990): the
real guide (8989) is never on the ground in the recordings. From rsprox recording 1849 (ticks 432-434):

- Take gives a real guide with `human_pickupfloor` (827) and synth 2582 at delay 30, and the copy stays.
- A second Take during the two ticks of the pickup animation does nothing, as with the Brine Rat Cavern's rope. No recording shows
  two guides taken that close together, so the pause is ours.
- Telekinetic Grab is refused. The Wiki says grabbing one was a short-lived bug in March 2022; it gives no message, so
  ours has none.

The spawns come from `server/scripts/import-osrs-ground-spawns.mjs`.

## The bot

`trouble_brewing` (`server/plugins/bots/bot-scripts/minigames/TroubleBrewing.BotScripts.js`) walks to Mos Le'Harmless empty-handed, joins the smaller crew with Honest Jimmy, and works a base alone: tools from the bench, logs on and under all three boilers, then water, coloured water, a sweetgrub, bark and a bitternut for one brew after another, up the ladder to the hoppers, and the bottle off the conveyor before it goes stale. No screen shows what is in the hoppers or on the fires, so it counts what it put there itself. Several in one crew each make brews of their own.

- `trouble_brewing_solo`: one player, who waits in a crew until the other side has somebody too.
- `trouble-brewing`: 2 to 16 players in two crews; you can join either.

Where everything is, is `sdk.data.server.bossFight("Trouble Brewing")` (`Facts.TroubleBrewing.js`). Test: `server/tests/trouble-brewing-bot.test.cjs`, a whole game of one against one on three seeds: each collects at least four bottles of the five it brews.

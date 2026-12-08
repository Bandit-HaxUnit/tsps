# Auto Skill

A player picks a skilling, combat or slayer activity in a window and the server plays it on
their own character: it walks there, does it, banks, eats, loots, and carries on until stopped.
Every action is an ordinary client click injected for the player, so the game's own rules
apply: no items are created and no experience is granted by the plugin.

It ships as an installable plugin (id `auto-skill`), not with the server. The source is here so
it is built and tested against the server it drives.

| What | Where |
| --- | --- |
| Entry (config, command, wiring) | `server/plugins/tools/AutoSkill.entry.js` (`*.entry.js` is skipped by plugin discovery) |
| Units | `server/plugins/tools/autoskill/` |
| Build | `node tools/autoskill/build.mjs` writes `tools/autoskill/dist/auto-skill-<version>.zip`; `--dev` also installs it into `server/plugins/imported/auto-skill/` (restart the server) |
| Slayer place corrections | `server/plugins/tools/autoskill/data/slayer-places.json` (exclude / prefer a place per task; bundled) |
| Tests | `server/tests/autoskill-reach.test.cjs` (real map), `server/tests/autoskill-driver.test.cjs`, `server/tests/autoskill-bundle.test.cjs`, `server/tests/skill-describe-events.test.cjs` |

## For players

- `::autoskill` (or the Auto Skill button over the game view) opens the window: pick a skill,
  then an activity from the list (search, sort, "Near level", "My task", "Hide locked"), set
  its rows on the right and press Start.
- The rows are the activity's settings. Train (attack style), Food (when to eat), When full
  and Stop (until stopped, or after a set time) are dropdowns. Where and Loot open their own
  view: Where lists the places the activity can be done at, nearest first, each with how many
  there are, how far it is and how far its bank is, and "Nearest" leaves the choice to the
  run; Loot has a tick box per drop, "Always loot over", Bury bones and Scatter ashes.
- A place is called what the world map calls it ("Desert Mining Camp") or by the way from the
  nearest town ("South-east of Varrock"). The bank is always the nearest to the place.
- The status box over the game view shows what the character is doing, the skill being
  trained with its xp an hour, a bar and the time to its next level, and a line for the
  activity: items and bank trips, kills with loot value and food left, what is left of a
  slayer task, or laps and marks of grace. Rates count running time only (not pauses) and
  show "-" for the first minute and a half. With "Stop after" set the clock counts down. A
  click on the box's title folds it to one line.
- The status box over the game view moves like the client's overlays: hold Alt and drag it,
  Alt + right-click puts it back.
- `::autoskill <activity> [drop]`, `status`, `pause`, `resume`, `stop` do the same from chat.
- A click of the player's own in the world pauses the run; Resume carries on from wherever they stand.
- A run only banks or drops what it brought into the pack. What the player carried at the
  start stays.
- It never enters the Wilderness or pays a toll, no random event appears while it runs, and it
  pauses when the player dies. Out of food and hurt, a fight goes to the bank for more, and
  ends when the bank has none.
- A cursor shows what the run clicks. "Mouse" on the window's first view: Fast (the cursor
  follows each click), Natural (the cursor gets there first and the click follows a tick
  later) or Off. The player's own mouse stays theirs. For an inventory click with another side tab
  open, the cursor clicks the Inventory tab first and it opens.
- World config `AutoSkill:enabled` turns it off for a world; `AutoSkill:showButton` hides the button.

## What it does

| Skill | Activities | Script |
| --- | --- | --- |
| Woodcutting, Mining, Fishing, Thieving | Trees, rocks, fishing spots, stalls, pickpocketing | `Gather` |
| Cooking, Firemaking, Smithing, Crafting, Fletching, Herblore, Prayer | Made from bank materials: cook, burn, smelt, smith, cut gems, leather, glass, spinning, battlestaves, fletch, clean and mix, bury | `Process` |
| Combat | Any monster with a few spawns outside the Wilderness | `Fight` |
| Slayer | Tasks from a master, one after another | `Slayer` (fights with `Fight`) |
| Agility | Courses, with marks of grace | `Course` |
| Runecrafting | Altars reached through ruins with a talisman or tiara | `Altar` |

## How it works

- `Runtime`: one run per player, an async script stepped by game ticks. `click()` remembers each
  packet it injects; a `player:world-input` with any other packet is the player's and pauses.
- Each script's step looks at the player's state and does the next thing (answer a pop-up,
  bank, walk to the site, click), so a paused run needs no saved place. `Steps` holds what the
  scripts share; `Bank` the bank trips.
- `WorldIndex`: where banks and the activities' locs are, read from the map's regions. NPC
  places come from the server's spawn definitions.
- `Catalogue`: the activities, from what the plugins answer to `<name>:describe`
  (`woodcutting`, `mining`, `fishing`, `thieving`, `cooking`, `firemaking`, `prayer`,
  `herblore`, `smithing`, `crafting`, `fletching`, `slayer`, `agility`, `runecrafting`, `food`)
  and `npc-drops:describe`. A skill that does not answer has no activities.
- Travel is the server's [Travel service](../server/docs/travel.md). Without it only places
  near by on the same floor can be reached.
- A run starts walking as soon as its place is chosen: the nearest in a straight line that
  has a way to it. Its bank is found once the character is there (`Bank.ensure`), and is
  remembered for the place.
- `Grounds`: where monsters can be fought. A slayer task's places are found once and shared by
  all players; spawns nobody can walk to (Ardougne zoo's cages) are left out of slayer and
  combat alike. A place cut off from this player (an island whose ship asks a fare) is passed over
  without a route search. Konar's area is text only, so each spawn is asked of the Slayer plugin
  (`counts` in `slayer:current-task`).
- A fight attacks only what it can hit from where it stands or walk up to, and takes only loot it can walk to.
  Loot is what the server has down as the player's: their kills' drops and fired ammunition. The
  world's item spawns, other players' drops and what the player dropped themselves stay. When all are behind a
  fence or door it goes round by a short way, or leaves them for 500 ticks.
- A gathering run waits as long as the skill plugin says the player is at work
  (`skills:gathering`), not for an animation: a bronze pickaxe swings every 8 ticks.
- `Places`: the names of places, from the world map's labels (`api.core.worldMapLabels`). On a
  server without that reader a place is named by its tile.
- `Window` and `Options`: a server-defined interface that stays open while the character
  works, and what the player chose in it. `Hud`: the button and the status panel over the game view.

## The cursor

`Runtime.click()` names each click's target on the client's `pointer` plugin channel
(`client/ui/pointer/ServerPointer.ts`): a tile, an NPC, or an interface component and its item
slot. The client moves a drawn cursor there along a recorded human mouse path
(`client/ui/pointer/MousePath.ts`), plays the click cross where it lands and now and then lets
it wander off a little afterwards. The paths are a
[SmartMouseV2](https://github.com/Bandit-HaxUnit/SmartMouseV2) recording, packed by
`node tools/pointer/pack-mouse-paths.mjs <mousedata.json>`; a bigger recording replaces them
the same way. Any server plugin that clicks for a player can use the channel.

## Not yet

Hunter, farming, construction, magic (alchemy, enchanting), gold and silver jewellery, pottery,
potions whose recipe needs a quest, choosing the bank, and a "Keep" list
(a run already leaves alone whatever the player carried in).

"use strict";
// The game's own animations for each way of standing and fighting. A move is a number; { seq, then } goes on to `then` (and stays there
// until something else is played, or for `ticks`). Names of moves are the library's, so the areas' scripts need not know the difference.
const KNEEL = { seq: 12251, then: 12252 }, kneelFor = (ticks) => ({ ...KNEEL, ticks });
const HUMAN = { idle: 808, walk: 819, run: 824, block: 424, death: 836, still: 7526, swing: 422, stab: 422, slam: 401, cast: 711, invoke: 1979, shoot: 711, ram: 2836, dance: kneelFor(6), kneel: KNEEL };
const SETS = {
  plain: HUMAN, brawl: { ...HUMAN, swing: 423, slam: 401 }, caster: { ...HUMAN, swing: 711, slam: 811, stab: 711 },
  staff: { ...HUMAN, idle: 813, walk: 1146, run: 1210, block: 420, swing: 401, stab: 428, slam: 401 }, magestaff: { ...HUMAN, idle: 813, walk: 1146, run: 1210, block: 420, swing: 1712, stab: 428, slam: 401, cast: 1162, invoke: 811, shoot: 7855 },
  sword: { ...HUMAN, block: 403, swing: 390, stab: 386, slam: 407 }, rapier: { ...HUMAN, block: 403, swing: 390, stab: 8145, slam: 407, dance: { seq: 2107 } }, dual: { ...HUMAN, block: 403, swing: 390, stab: 393, slam: 390 },
  spear: { ...HUMAN, idle: 813, walk: 1205, run: 1210, block: 420, swing: 1712, stab: 428, slam: 440 }, halberd: { ...HUMAN, idle: 813, walk: 1205, run: 1210, block: 420, swing: 440, stab: 428, slam: 440 }, scythe: { ...HUMAN, idle: 813, walk: 1205, run: 1210, block: 420, swing: 8056, stab: 440, slam: 7054 },
  axe: { ...HUMAN, block: 403, swing: 395, stab: 395, slam: 401 }, anchor: { ...HUMAN, idle: 5869, walk: 5867, run: 5868, block: 5866, swing: 5865, stab: 5865, slam: 5865 }, maul: { ...HUMAN, idle: 813, walk: 1205, run: 1210, block: 420, swing: 1712, stab: 440, slam: 7516, cast: 811 },
  staff2: { ...HUMAN, idle: 813, walk: 1205, run: 1210, block: 420, swing: 440, stab: 428, slam: 7516, cast: 1162, shoot: 7855, ram: 7516 }, bow: { ...HUMAN, swing: 426, stab: 426, shoot: 426 },
  zombie: { ...HUMAN, walk: 12525, run: -1, swing: 422, stab: 422, slam: 401, cast: 811 }, still: { ...HUMAN, idle: 7526, walk: 819 },
  ferret: { idle: 5188, walk: 5187, run: 5189, still: 5188, block: 5188, death: 5188 },
  child: { idle: 2331, walk: 12042, run: "gildedclaw_gnome_run", still: 2331, block: 2331, death: 2331 },
  // a body of its own: the animations of men tear it apart
  mahjarrat: { idle: 9865, walk: 9866, still: 9865, block: 9865, death: 9872, swing: 9868, stab: 9868, slam: 9870, cast: 9869, invoke: 9870, shoot: 9869, dance: 9870, kneel: 9870, ram: 9870 },
};
/** What a move is for one build only: how long somebody stays on their knees. */
const BUILDS = { hierarch: { dance: kneelFor(7) }, elf: { dance: kneelFor(14) }, elflord: { dance: kneelFor(14) }, ringknight: { dance: kneelFor(5) } };
module.exports = { SETS, BUILDS, SLOW: 12525 };

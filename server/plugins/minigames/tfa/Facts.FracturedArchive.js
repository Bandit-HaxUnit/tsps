"use strict";

/** The Fractured Archive as a player can learn it, exported to sdk.data.server.bossFight (scripts/player-sdk-data.cjs). */
const Banks = require("../../bosses/Banks.Bosses");
const Shared = require("./Shared.FracturedArchive");
const Grouping = require("./Grouping.FracturedArchive");
const { ROOMS } = require("./RaidState.FracturedArchive");
const Guardian = require("./Guardian.FracturedArchive");
const Ezekiel = require("./Ezekiel.FracturedArchive");
const Dreadnoth = require("./Dreadnoth.FracturedArchive");
const Xarth = require("./Xarth.FracturedArchive");

/** Where a player reads the Grouping Board from. */
const BOARD_SIDE = [4134, 5549, 0];
/** The Guardian's floor between the walls, its corners' batteries in it. */
const GUARDIAN_FLOOR = { minX: 4112, maxX: 4141, minY: 5586, maxY: 5611 };
/** Each room's map square, and the levels a raider stands on in it. */
const square = (x, y, z) => ({ minX: x * 64, maxX: x * 64 + 63, minY: y * 64, maxY: y * 64 + 63, z });
/** Tells of what is thrown, in client cycles, as the ticks after it. */
const ticks = (cycles) => Math.floor(cycles / 30);

function bossFight({ CacheDefinitions: cache }) {
  const { npc, loc, varbit, iface, component } = Shared.ids();
  const { named, LOBBY, SCRIPT, SLOT, TILE, MAX_PARTY_SIZE } = Shared;
  const { LIST_BUTTON, DETAILS_BUTTON } = Grouping;
  const name = (id) => cache.getObject(id).name;
  const opened = (section, side) => [named("loc", `tfa_nexus_section${section}_door_${side}_slightly_opened`)];
  /** The way out of a boss's room once it has fallen: whoever leads back to the Nexus. */
  const back = { npc: npc.NAVIGATOR, option: "Quick-follow" };
  const enter = ["Quick-enter", "Enter"];
  const arena = (key, facts) => ({
    title: ROOMS[key].name, landing: { x: ROOMS[key].arrival.x, y: ROOMS[key].arrival.y },
    start: { loc: "Archive transporter", options: ["Quick-use", "Use"] }, on: back, ...facts,
  });
  return {
    npc: "Ocellus",
    restingStyle: null,
    bank: Banks.FRACTURED_ARCHIVE,
    // Every square of it, round the lobby they all lie about.
    lair: { minX: 63 * 64, maxX: 66 * 64 - 1, minY: 86 * 64, maxY: 91 * 64 - 1, except: { ...LOBBY } },
    entrance: { object: name(loc.RAID_DOOR), options: { public: "Enter" }, tile: BOARD_SIDE },
    exit: { object: name(loc.EXIT), option: "Exit", tile: [TILE.RAID_ARRIVAL.x, TILE.RAID_ARRIVAL.y, 0] },
    archive: {
      party: {
        board: loc.GROUPING_BOARD, option: "Inspect", most: MAX_PARTY_SIZE,
        list: { interface: iface.PARTY_LIST, script: SCRIPT.PARTY_ROW, buttons: component.LIST_CONTENTS, rows: component.LIST_ROWS, refresh: LIST_BUTTON.REFRESH, make: LIST_BUTTON.MY_PARTY, size: MAX_PARTY_SIZE },
        details: { interface: iface.PARTY_DETAILS, applicant: SCRIPT.PARTY_APPLICANT, buttons: component.DETAILS_BUTTONS, refresh: DETAILS_BUTTON.REFRESH, apply: DETAILS_BUTTON.PRIMARY, accept: DETAILS_BUTTON.ACCEPT_FIRST },
        names: component.LOBBY_NAMES, state: varbit.PARTY_STATUS, inside: 2,
        door: { id: loc.RAID_DOOR, tile: [TILE.LEAVE.x, TILE.LEAVE.y, 0] },
      },
      slots: varbit.SLOTS, mySlot: varbit.PARTY_SLOT, dead: SLOT.DEAD,
      yes: ["Yes, and don't ask again.", "Yes."],
      won: "Challenge complete:",
      // Each room: the map square it is a part of, where a party arrives, what begins its fight and what leads on from it.
      rooms: {
        guardian: {
          title: ROOMS.GUARDIAN.name, box: square(64, 87, 0), landing: { x: TILE.RAID_ARRIVAL.x, y: 5588 }, floor: GUARDIAN_FLOOR,
          start: { npc: npc.GUARDIAN_START, options: ["Touch"] }, on: { locs: opened(1, "west"), options: enter },
          flying: npc.GUARDIAN, grounded: npc.GUARDIAN_UNSHIELDED,
          battery: { npc: npc.BATTERY_ACTIVE, reach: Guardian.BATTERY_REACH },
          focus: { says: "focuses intently on ", me: "you", beams: Guardian.TIME.BEAM_AFTER_FOCUS },
          mushroom: { grows: loc.MUSHROOM_SPAWN, ripe: loc.MUSHROOM_ACTIVE, fuse: Guardian.TIME.MUSHROOM_FUSE }, vine: { npc: npc.TENTACLE, lashes: Guardian.TIME.VINE_ATTACKS },
        },
        // Between two bosses: the doors of the next section, and the one to Ocellus.
        nexus: { box: square(64, 87, 2), doors: [...opened(2, "east"), ...opened(3, "east"), loc.OCELLUS_DOOR_OPEN], options: enter },
        ezekiel: arena("EZEKIEL", {
          box: square(63, 86, 0), floor: Ezekiel.LAYOUT.arena, npc: named("npc", "tfa_ezekiel"),
          sword: { npc: named("npc", "tfa_ezekiel_sword"), flies: Ezekiel.TIME.FLY, width: 3 },
          star: { graphic: named("spotanim", "vfx_ezekiel_star_explosion01") },
          pen: {
            ...Ezekiel.LAYOUT.pen, npc: named("npc", "tfa_ezekiel_finale_vfx"), lands: ticks(Ezekiel.IMPACT_DELAYS[0]),
            rows: Object.fromEntries(Ezekiel.FINALE_SWORDS.map(({ telegraph, row }) => [named("spotanim", telegraph), row])),
          },
        }),
        dreadnoth: arena("DREADNOTH", {
          box: square(65, 88, 0), floor: Dreadnoth.LAYOUT.arena, npc: named("npc", "tfa_jelly_boss"), jelly: named("npc", "tfa_jelly_minion"),
          crawls: Dreadnoth.TIME.CRAWL, burning: named("loc", "tfa_jelly_boss_damage_tile"), rising: named("spotanim", "jelly_spawning_idle"),
          // It leaps and shakes the floor as it lands, then what it threw up comes down.
          volley: { animation: named("seq", "dreadnoth_jump01"), slams: 1, lands: 1 + Math.ceil(Dreadnoth.PROJ01[0].end / 30) },
          jump: { graphic: named("spotanim", "tfa_boss_jelly_5x5_jump"), lands: Dreadnoth.TIME.JUMP_CYCLES / 30, radius: 2, says: "*glub glub*" },
        }),
        xarth: arena("XARTH", {
          box: square(65, 86, 0), floor: Xarth.LAYOUT.arena, npc: named("npc", "tfa_xarth"), corpse: named("npc", "tfa_xarth_corpse"), fire: named("loc", "tfa_xarth_arenafire"),
          heaps: { npc: named("npc", "tfa_xarth_rubble_npc"), size: 2, tiles: Xarth.LAYOUT.rubble, second: 1 },
          shower: named("spotanim", "vfx_xarth_aoe_hitanim_01"),
          blast: { animation: named("seq", "xarth_attack_flame_blast_01"), lands: Xarth.TIME.BLAST_WAVE },
        }),
      },
    },
  };
}

module.exports = { bossFight };

// The action arena's enemies: how they look, move and fight. Shared with the client, which draws them from this.
// Distances in tiles, speeds in tiles per second, times in ms, arcs in degrees.
//
// An attack starts at 0 and lands at `at`; until `lock` ms before that the enemy still turns with the player, after it
// they don't, which is the moment to be somewhere else. `anim` plays so that its frame at `peak` (0 to 1) falls on `at`.
//
// `chase` is how fast they come when the player stays far away, `magic` the level that resists spells.

const GOBLIN = { idle: 6186, walk: 6187, hurt: 6189, death: 6190, deathMs: 1900 };
const GIANT = { idle: 4650, walk: 4649, hurt: 4651, death: 4653, deathMs: 2600 };

const FOES = {
    dummy: {
        npc: 2668, name: "Training dummy", hp: 500, radius: 0.35, speed: 0, turn: 0, endless: true, magic: 30,
        attack: 1, defence: 40, defenceBonus: 10, attackBonus: 0, attacks: [], sounds: {},
    },
    goblin: {
        npc: 3073, name: "Goblin", hp: 45, radius: 0.32, speed: 3.1, chase: 4.3, magic: 15, turn: 1.6, small: true,
        attack: 45, defence: 25, defenceBonus: 5, attackBonus: 15, anims: GOBLIN, sounds: { attack: 469, death: 471, hit: 472 },
        attacks: [{ name: "stab", from: 0, to: 1.6, ms: 1050, at: 560, lock: 170, reach: 1.75, arc: 50, lunge: 0.7, damage: 9, rest: [700, 1500], anim: 6188, peak: 0.5 }],
    },
    archer: {
        npc: 3301, name: "Archer", hp: 90, radius: 0.32, speed: 2.7, magic: 35, turn: 1.8, small: true, keep: [5, 9],
        attack: 60, defence: 35, defenceBonus: 15, attackBonus: 30, anims: { idle: 808, walk: 819, hurt: 424, death: 836, deathMs: 1700 }, sounds: { attack: 2693, death: 512, hit: 513 },
        attacks: [{ name: "shot", from: 2.6, to: 13, ms: 1350, at: 900, lock: 220, arrow: 12, lead: 0.6, damage: 13, rest: [500, 1300], anim: 426, peak: 0.66 },
            { name: "kick", from: 0, to: 1.5, ms: 900, at: 480, lock: 140, reach: 1.5, arc: 70, lunge: 0.2, damage: 6, push: 1.4, rest: [500, 900], anim: 423, peak: 0.5 }],
    },
    brute: {
        npc: 2137, name: "Brute", hp: 280, radius: 0.85, speed: 2.5, chase: 3.5, magic: 25, turn: 0.55, poise: 3,
        attack: 80, defence: 55, defenceBonus: 20, attackBonus: 45, anims: GIANT, sounds: { attack: 448, death: 450, hit: 451 },
        attacks: [
            { name: "swipe", from: 0, to: 2.6, ms: 1500, at: 820, lock: 240, reach: 2.9, arc: 130, lunge: 0.5, damage: 20, push: 1, rest: [350, 900], anim: 4652, peak: 0.6 },
            { name: "slam", from: 0, to: 3.4, ms: 2150, at: 1250, lock: 420, circle: 2.4, ahead: 1.7, damage: 32, push: 2.2, rest: [600, 1200], anim: 4658, peak: 0.6 },
            { name: "charge", from: 4, to: 16, ms: 2100, at: 850, until: 1500, lock: 200, reach: 1.35, arc: 200, rush: 9, damage: 24, push: 2.4, rest: [500, 1000], wait: 6500, anim: 4649, peak: 0.4 },
        ],
    },
};

/** What the entrance offers. Places are tiles from the arena's middle. */
const FIGHTS = {
    dummy: { title: "Training dummy", text: "Stands still. Try out your moves.", foes: [["dummy", 0, 4]] },
    goblins: { title: "Goblin pack", text: "Three spears. Don't let them surround you.", foes: [["goblin", -3, 8], ["goblin", 0, 10], ["goblin", 3, 8]] },
    archer: { title: "Archer", text: "Keeps their distance. Roll through the arrows.", foes: [["archer", 0, 11]] },
    brute: { title: "Brute", text: "Slow and very strong. Watch the club.", foes: [["brute", 0, 9]] },
    everyone: { title: "Everyone", text: "The brute, two goblins and the archer.", foes: [["brute", 0, 10], ["goblin", -5, 8], ["goblin", 5, 8], ["archer", 0, 14]] },
};

module.exports = { FOES, FIGHTS };

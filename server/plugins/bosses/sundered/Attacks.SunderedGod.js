"use strict";

/**
 * What the god does with its body. Every attack runs in both worlds at once, starts with a warning, and returns how
 * many ticks it takes. The times inside are those of the animations (forge/sundered/god.py): 30 cycles to a tick.
 */
const S = require("./Shared.SunderedGod");
const { WORLDS, TILES, INNER, compassOf, apart, polar } = require("./Arena.SunderedGod");

/** What each lost piece takes with it. */
const PIECE = { LEFT: 1, RIGHT: 2, CROWN: 4 };
const DAMAGE = { AUTO: [22, 38], SLAM: [44, 56], BLADE: [34, 44], STAR: [28, 38], FRACTURE: [32, 42], HORIZON: [38, 48], FALL: [40, 50], WORLD: [70, 80] };
const roll = (range) => S.random(range[0], range[1]);

/** One shot at everybody: violet orbs from its raised right hand are magic, gold lances from its left are ranged. */
function auto(fight) {
  const style = fight.nextStyle();
  fight.pose(style === "magic" ? "magic" : "ranged");
  for (const player of fight.players) {
    const at = fight.arena.whereIs(player), god = at && fight.gods[at.place]; if (!god) continue;
    fight.face(at.place, at);
    S.shoot(fight.area, god, player, style === "magic" ? "orb" : "lance", { delay: 42, end: 88, startHeight: 120, endHeight: 28, angle: style === "magic" ? 20 : 6 });
    fight.in(3, () => {
      if (!fight.players.includes(player)) return;
      const hit = !S.isProtected(player, style), now = player.getLocation();
      S.graphic(fight.players, style === "magic" ? "orb_hit" : "lance_hit", { x: now.getX(), y: now.getY() }, { height: 60 });
      if (hit) S.hurt(player, roll(DAMAGE.AUTO));
    });
  }
  return fight.pace;
}

/** Both hands into the floor in front of it: get out from under them. */
function slam(fight) {
  fight.pose("slam");
  for (const world of WORLDS) {
    const bearing = fight.faceSomeone(world), a = bearing * Math.PI / 180;
    const under = TILES.filter((t) => {
      const ahead = t.dx * Math.sin(a) + t.dy * Math.cos(a), side = Math.abs(t.dx * Math.cos(a) - t.dy * Math.sin(a));
      return ahead >= 2 && ahead <= 8.4 && side <= 3.4 && fight.arena.has(world, t.sector);
    });
    fight.warn(world, under, 3);
    fight.in(3, () => { fight.strike(world, under, roll(DAMAGE.SLAM)); const hands = polar(bearing, 5); fight.erupt(world, under, .28, { from: hands, scars: .5 }); S.graphic(fight.players, "impact", fight.arena.tile(world, hands)); });
  }
  fight.in(3, () => { S.shake(fight.players, 9); S.sound(fight.players, S.SOUND.SLAM); });
  fight.in(4, () => S.shake(fight.players, 0));
  return 6;
}

/** Its arms become one blade that sweeps the whole outer ring: get in close, or outrun it. */
function blade(fight) {
  fight.pose("blade"); const cut = new Set(); fight.wear("blade_arc");
  for (const world of WORLDS) {
    const start = fight.faceSomeone(world) + 90;                // its right hand; the other is opposite
    const line = (bearing, spread) => TILES.filter((t) => t.r >= 4.6 && fight.arena.has(world, t.sector) && Math.min(apart(t.compass, bearing), apart(t.compass, bearing + 180)) <= spread);
    fight.warn(world, line(start, 12), 3);
    for (let i = 0; i < 9; i++) {
      const bearing = start + 22.5 * i;
      if (i) fight.in(1 + i, () => fight.warn(world, line(bearing, 9), 2, "danger_quick"));
      fight.in(3 + i, () => fight.strike(world, line(bearing, 13), roll(DAMAGE.BLADE), cut));
    }
  }
  fight.in(3, () => S.sound(fight.players, S.SOUND.ROAR));
  return 14;
}

/** Its crown swells and stars come down, on everybody and all round them: keep moving. */
function stars(fight) {
  fight.pose("stars");
  for (const t of [1, 3, 5]) fight.in(t, () => fight.dropStars(4));
  return 9;
}

/** The core splits the floor along lines from the pit: one at each player, and more between. */
function fracture(fight) {
  fight.pose("flip");
  for (const world of WORLDS) {
    fight.faceSomeone(world);
    const aimed = fight.playersIn(world).map(({ dx, dy }) => compassOf(dx, dy)), first = aimed[0] ?? S.random(0, 359);
    const lines = [...new Set([...aimed, first + 72, first + 144, first + 216, first + 288])];
    const along = TILES.filter((t) => fight.arena.has(world, t.sector) && lines.some((b) => apart(t.compass, b) < 90 && Math.abs(t.r * Math.sin((t.compass - b) * Math.PI / 180)) <= .85));
    fight.in(1, () => fight.warn(world, along, 3));
    fight.in(4, () => { fight.strike(world, along, roll(DAMAGE.FRACTURE)); fight.erupt(world, along, .6, { scars: 1 }); });
  }
  fight.in(4, () => S.sound(fight.players, S.SOUND.SHATTER));
  return 7;
}

/** The floor breaks in three rings, from the pit out or from the rim in: step onto the one that has just gone. */
function rings(fight) {
  // With the outer floor gone from a world there are two rings left, and for a tick both are lit: nowhere to stand.
  if (WORLDS.some((world) => !TILES.some((t) => t.r > 8.6 && fight.arena.has(world, t.sector)))) return fracture(fight);
  fight.pose("annihilate"); const bands = [[2.5, 5.2], [5.2, 8.6], [8.6, 12.6]]; if (Math.random() < 0.5) bands.reverse();
  bands.forEach(([from, to], i) => fight.in(1 + 2 * i, () => {
    for (const world of WORLDS) {
      const band = TILES.filter((t) => t.r > from && t.r <= to && fight.arena.has(world, t.sector));
      fight.warn(world, band, 3); fight.in(3, () => { fight.strike(world, band, roll(DAMAGE.FRACTURE)); fight.erupt(world, band, .4, { scars: .5 }); });
    }
    fight.in(3, () => S.sound(fight.players, S.SOUND.SLAM));
  }));
  return 10;
}

/**
 * It claps the world shut and tears it open on the other side. Cyan runes show the only ground there will be there;
 * the middle is swallowed as it tears.
 */
function flip(fight, to) {
  const { arena } = fight, from = WORLDS.find((w) => w !== to);
  const standing = S.shuffle(arena.present(from)).slice(0, 2);
  const size = to === "unmade" ? 4 : fight.ground;
  const ground = [...standing, ...S.shuffle([0, 1, 2, 3, 4, 5, 6, 7].filter((k) => !standing.includes(k)))].slice(0, size);
  fight.say(to === "unmade" ? "Look behind it." : "Back, then. To the painted side.");
  arena.mark(from, ground.filter((k) => arena.has(from, k)), "safe", 6);
  const middle = TILES.filter((t) => t.r <= INNER);
  fight.in(1, () => { fight.pose("flip"); fight.warn(from, middle, 5, "danger_long"); arena.shapeTo(to, ground); });
  fight.in(6, () => {
    for (const { player, dx, dy, r } of fight.playersIn(from)) {
      fight.cross(player, { dx, dy });
      if (r <= INNER) S.hurt(player, roll(DAMAGE.HORIZON));     // a hole on the far side is dealt with by catchFallers
    }
    fight.atPit("column"); S.shake(fight.players, 12); S.sound(fight.players, S.SOUND.SHATTER);
  });
  fight.in(8, () => S.shake(fight.players, 0));
  return 10;
}

/** One of the two worlds ends. Be in the other. */
function annihilate(fight) {
  const { arena } = fight, count = (w) => fight.playersIn(w).length;
  const doomed = count("unmade") > count("reliquary") ? "unmade" : "reliquary", other = WORLDS.find((w) => w !== doomed);
  if (!arena.rifts.length) arena.openRifts();
  fight.say("THIS WORLD ENDS."); fight.pose("annihilate"); fight.atPit("gather", [doomed]); S.sound(fight.players, S.SOUND.ROAR);
  for (const player of fight.players) player.sendMessage(`<col=c81e5a>${doomed === "reliquary" ? "The Reliquary" : "The Unmade"} is about to end. The tears are the only way out.</col>`);
  arena.mark(doomed, arena.present(doomed), "doom", 8);
  fight.in(3, () => fight.warn(doomed, TILES.filter((t) => t.sector === -1), 5, "danger_long"));
  fight.in(4, () => S.shake(fight.players, 4));
  fight.in(8, () => {
    fight.atPit("wave", [doomed]); fight.atPit("column"); S.sound(fight.players, S.SOUND.BLAST); S.shake(fight.players, 14);
    for (const { player, dx, dy } of fight.playersIn(doomed)) { fight.cross(player, polar(compassOf(dx, dy), 5)); S.hurt(player, roll(DAMAGE.WORLD)); }
    fight.ground = Math.max(4, fight.ground - 1); arena.shapeTo(doomed, []);
  });
  fight.in(10, () => S.shake(fight.players, 0));
  fight.in(13, () => { arena.shapeTo(doomed, S.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, doomed === "unmade" ? 4 : fight.ground)); arena.openRifts(); });
  if (fight.mode === "crumble") fight.in(3, () => fight.dropStars(1, other));
  return 11;
}

module.exports = { PIECE, DAMAGE, roll, auto, slam, blade, stars, fracture, rings, flip, annihilate };

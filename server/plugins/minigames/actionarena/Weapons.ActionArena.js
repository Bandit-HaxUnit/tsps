"use strict";

/**
 * What a player fights with in the action arena: a sword, a bow and a staff. For each it is their own weapon, worn or
 * carried, or one the arena lends. What is in hand decides how they fight; what OSRS says about that weapon decides how
 * hard, how fast and how far.
 *
 * Nothing moves between the backpack and the equipment: the weapon, shield and ammunition slots show a copy of what is
 * in hand, and what was really there is kept on the player (`home`) and put back on leaving. So these three slots can't
 * be changed the usual way inside: wielding a weapon there picks it for its style.
 */
const Motion = require("./Motion.ActionArena");

const { STYLE } = Motion;
/** OSRS speeds, in ticks, that the moves were made for: a scimitar, a shortbow, a spell. */
const USUAL_TICKS = [4, 4, 5];
/** An arrow flies this many tiles for one of OSRS's attack range. */
const RANGE_SHARE = 2, RANGE = [9, 20];
/** Weapons whose swings the client has its own animations for. */
const SWORDLIKE = ["SCIMITAR", "LONGSWORD", "SWORD", "DAGGER"];
const ICE = ["ICE_BARRAGE", "ICE_BLITZ", "ICE_BURST", "ICE_RUSH"], BLOOD = ["BLOOD_BARRAGE", "BLOOD_BLITZ", "BLOOD_BURST", "BLOOD_RUSH"];
const FLAMES = ["FIRE_SURGE", "FIRE_WAVE", "FIRE_BLAST", "FIRE_BOLT", "FIRE_STRIKE"];

/** Casts as OSRS plays them hold the legs still; these are its own versions that leave them running (HUMAN_CAST..._WALKMERGE). */
const WALKING = { 711: 9144, 1162: 11423, 716: 11424, 1163: 11425, 717: 11426, 1164: 11427, 718: 11428, 1165: 10413, 727: 11429, 1167: 11430, 7855: 9145 };
/** The action bar's casts, bare-handed and with a staff: a big wave for ice, a strike for blood and fire. */
const WAVE = [11429, 11430], STRIKE = [9144, 11423];

class Weapons {
  constructor(player, core) {
    this.player = player; this.core = core;
    const { Equipment, ItemIdentifiers: I } = core;
    this.slots = [Equipment.WEAPON_SLOT, Equipment.SHIELD_SLOT, Equipment.AMMUNITION_SLOT];
    this.home = this.slots.map((slot) => Weapons.pack(player.getEquipment().get(slot)));
    this.lent = [I.RUNE_SCIMITAR, I.MAGIC_SHORTBOW, I.MYSTIC_FIRE_STAFF];
    this.items = this.choose();
    this.kits = [];
    this.style = -1;
  }
  static pack(item) { return item?.getId() > 0 ? { id: item.getId(), amount: item.getAmount(), meta: item.getMeta() } : null; }
  unpack(packed) { const { Item } = this.core; return packed ? new Item(packed.id, packed.amount, packed.meta) : new Item(-1, 0); }

  // ------------------------------------------------------------------ which weapons
  /** How a weapon fights, or undefined for anything that isn't one. */
  styleOf(item) {
    const { RangedWeapon, WeaponInterfaces: W, Equipment } = this.core, definition = item?.getId() > 0 ? item.getDefinition() : null;
    if (!definition || definition.isNoted?.() || definition.getEquipmentType?.()?.getSlot?.() !== Equipment.WEAPON_SLOT) return undefined;
    if (RangedWeapon.forItem(item.getId())) return STYLE.BOW;
    return [W.STAFF, W.ANCIENT_STAFF, W.BLADED_STAFF, W.POWERED_STAFF].includes(definition.getWeaponInterface()) ? STYLE.STAFF : STYLE.SWORD;
  }
  /**
   * Per style: what is worn, else the best one carried that the player may wield, else the arena's. One carried that is
   * worse than the arena's is only used when the player wields it.
   */
  choose() {
    const found = [], worth = (item) => { const b = item.getDefinition().getBonuses() ?? []; return Math.max(...[0, 1, 2, 3, 4].map((i) => b[i] ?? 0)) + (b[10] ?? 0); };
    const worn = this.unpack(this.home[0]), carried = this.player.getInventory().getItems().filter((item) => item?.getId() > 0);
    for (const item of [worn, ...carried]) {
      const style = this.styleOf(item);
      if (style === undefined || (item !== worn && !this.core.EquipmentRequirements.meets(this.player, item.getDefinition()))) continue;
      if (!found[style] || (found[style] !== worn && worth(item) > worth(found[style]))) found[style] = item;
    }
    return this.lent.map((id, style) => {
      const own = found[style], lent = { id, amount: 1, meta: null };
      return own && (own === worn || worth(own) >= worth(this.unpack(lent))) ? Weapons.pack(own) : lent;
    });
  }
  /** The style of what the player came in with, or the sword. */
  first() { return this.styleOf(this.unpack(this.home[0])) ?? STYLE.SWORD; }
  /** The bow's own kind of arrows from the quiver or the backpack, or the arena's; a bow of the arena comes with its arrows. */
  ammunition(bow) {
    const { RangedWeapon, Ammunition, ItemIdentifiers: I } = this.core, kinds = RangedWeapon.forItem(bow.id)?.getAmmunitionData() ?? [];
    if (!kinds.length || RangedWeapon.getSelfAmmo(bow.id)) return this.home[2];
    const fits = (item) => item?.getId() > 0 && kinds.includes(Ammunition.getForItem(item.getId()));
    const quiver = this.unpack(this.home[2]);
    const lent = kinds.find((k) => k.getItemId() === I.RUNE_ARROW) ?? kinds.find((k) => k.getItemId() === I.RUNITE_BOLTS) ?? kinds.at(-1), power = (item) => Ammunition.getForItem(item.getId()).getStrength();
    const good = (item) => fits(item) && (bow.id !== this.lent[STYLE.BOW] || power(item) >= lent.getStrength());
    if (good(quiver)) return this.home[2];
    const best = this.player.getInventory().getItems().filter(good).sort((a, b) => power(b) - power(a))[0];
    if (best) return Weapons.pack(best);
    return { id: lent.getItemId(), amount: 100, meta: null };
  }

  // ------------------------------------------------------------------ in hand
  wield(style) {
    const { WeaponInterfaceManager, BonusManager, Flag } = this.core, { player } = this, weapon = this.items[style];
    this.style = style;
    const two = this.unpack(weapon).getDefinition().isDoubleHanded();
    [weapon, two ? null : this.home[1], style === STYLE.BOW ? this.ammunition(weapon) : this.home[2]]
      .forEach((item, i) => player.getEquipment().setItem(this.slots[i], this.unpack(item)));
    player.getEquipment().refreshItems();
    WeaponInterfaceManager.assign(player); BonusManager.update(player); player.getUpdateFlag().flag(Flag.APPEARANCE);
  }
  /** Everything worn back in its place. */
  static restore(player, core, home) {
    const { Equipment, Item, WeaponInterfaceManager, BonusManager, Flag } = core;
    [Equipment.WEAPON_SLOT, Equipment.SHIELD_SLOT, Equipment.AMMUNITION_SLOT]
      .forEach((slot, i) => player.getEquipment().setItem(slot, home[i] ? new Item(home[i].id, home[i].amount, home[i].meta) : new Item(-1, 0)));
    player.getEquipment().refreshItems();
    WeaponInterfaceManager.assign(player); BonusManager.update(player); player.getUpdateFlag().flag(Flag.APPEARANCE);
  }
  /** Tries every weapon once, so that the client knows them all before the first switch. */
  measureAll() {
    const style = this.style < 0 ? this.first() : this.style;
    for (const other of [0, 1, 2]) if (other !== style) { this.wield(other); this.measure(); }
    this.wield(style); this.measure();
  }
  /** What the numbers below depend on, to notice a change: another autocast spell, attack style or piece of armour. */
  signature() {
    const { player } = this;
    return [player.getCombat().getAutocastSpell()?.spellId(), player.getFightType()?.getChildId?.(), ...player.getEquipment().getItems().map((item) => item?.getId())].join();
  }
  /** What OSRS says about the weapon in hand, as the moves use it. */
  measure() {
    const { player, core, style } = this, { WeaponProfiles, Ammunition } = core, weapon = this.items[style], item = this.unpack(weapon);
    const kit = { item: weapon.id, name: item.getDefinition().getName(), shield: player.getEquipment().get(this.slots[1])?.getId() ?? -1, lent: weapon.id === this.lent[style] && this.home[0]?.id !== weapon.id && !player.getInventory().getItems().some((own) => own?.getId() === weapon.id) };
    let ticks = player.getBaseAttackSpeed();
    if (style === STYLE.SWORD) {
      const type = player.getWeapon(), own = player.getAttackAnim(), all = [...new Set((type.getFightType() ?? []).map((f) => f.getAnimation()))].filter((seq) => seq > 0);
      if (!SWORDLIKE.includes(type.getName())) kit.seqs = all.includes(own) ? all : [own];
      if (item.getDefinition().getAttackRange() > 1) kit.reach = 0.9;
      kit.sound = player.getAttackSound()?.getId();
    } else if (style === STYLE.BOW) {
      const ammunition = Ammunition.getFor(player);
      Object.assign(kit, { seqs: [player.getAttackAnim()], range: Math.max(RANGE[0], Math.min(RANGE[1], WeaponProfiles.attackDistance(player, 7) * RANGE_SHARE)),
        graphic: ammunition?.getProjectileId() ?? 15, nock: ammunition?.getStartGraphic()?.getId(), sound: player.getAttackSound()?.getId() });
    } else {
      const { spell, builtIn } = this.spell();
      if (!builtIn) ticks = spell.getAttackSpeed();
      const name = this.nameOf(spell);
      Object.assign(kit, this.look(spell), { spell: builtIn ? kit.name : name, chosen: builtIn || spell === player.getCombat().getAutocastSpell() });
      if (/^(ICE)_/.test(this.keyOf(spell))) kit.freeze = 1200;
      if (/^(BLOOD)_/.test(this.keyOf(spell))) kit.leech = 0.25;
      if (spell.spellRadius?.() > 0) kit.area = 1.3;
      this.bolt = spell;
    }
    kit.speed = Math.max(0.4, Math.min(2, USUAL_TICKS[style] / ticks));
    this.kits[style] = kit;
    this.seen = this.signature();
    return kit;
  }

  // ------------------------------------------------------------------ spells
  keyOf(spell) { const { CombatSpells } = this.core; return Object.keys(CombatSpells).find((key) => CombatSpells[key] === spell) ?? ""; }
  nameOf(spell) { return this.keyOf(spell).toLowerCase().split("_").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" "); }
  /** The strongest of a family for the Magic level, or its weakest. */
  strongest(family) {
    const { CombatSpells, Skill } = this.core, level = this.player.getSkillManager().getCurrentLevel(Skill.MAGIC);
    return CombatSpells[family.find((key) => CombatSpells[key].levelRequired() <= level) ?? family.at(-1)];
  }
  /** What the staff casts: a powered staff's own spell, else the autocast spell, else the best fire spell. */
  spell() {
    const { player, core } = this, asked = { player, spell: null };
    core.PluginManager.emitCustomEvent("powered-staff:spell", asked);
    if (asked.spell) return { spell: asked.spell, builtIn: true };
    const chosen = player.getCombat().getAutocastSpell();
    return { spell: chosen && chosen.maximumHit() > 0 && core.Autocasting.canAutocast(player, chosen) ? chosen : this.strongest(FLAMES) };
  }
  /** A spell's animation, graphics and sounds. */
  look(spell) {
    const { MagicCombatMethod: Magic } = this.core, graphic = (g) => g?.getId?.() > 0 ? { id: g.getId(), height: Number(g.getHeight?.() ?? 0) } : undefined;
    let projectile; try { projectile = spell.castProjectile(this.player, this.player)?.projectileId; } catch { /* it wants a real target */ }
    const seq = spell.castAnimationFor(this.player)?.getId();
    return { seqs: [WALKING[seq] ?? (Object.values(WALKING).includes(seq) ? seq : STRIKE[1])], graphic: projectile, cast: graphic(spell.startGraphic()), impact: graphic(spell.endGraphic()),
      sound: Magic.castSoundFor(spell)?.getId(), impactSound: Magic.impactSoundFor(spell)?.getId() };
  }
  /** The action bar's spells look the same at any level; how hard they hit follows it. */
  spells() {
    const { CombatSpells } = this.core;
    return { ice: { ...this.look(CombatSpells.ICE_BARRAGE), seqs: WAVE }, blood: { ...this.look(CombatSpells.BLOOD_BLITZ), seqs: STRIKE }, fire: { ...this.look(this.strongest(FLAMES)), seqs: STRIKE } };
  }
  /** The best hit of one of Motion.SWINGS, by OSRS's formulas. */
  maxHit(move) {
    const { DamageFormulas } = this.core, { player } = this;
    if (move.kind === "ranged") return DamageFormulas.calculateMaxRangedHit(player, false);
    if (move.kind !== "magic") return DamageFormulas.calculateMaxMeleeHit(player, false);
    const spell = move.name === "ice" ? this.strongest(ICE) : move.name === "blood" ? this.strongest(BLOOD) : move.name === "fire" ? this.strongest(FLAMES) : this.bolt;
    // The formula weakens elemental spells for the player's real Magic level; in here a lent level counts as well.
    return Math.max(DamageFormulas.getMagicMaxhit(player, spell), spell.maximumHit());
  }
}

module.exports = { Weapons };

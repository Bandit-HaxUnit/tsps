"use strict";
/**
 * What the Gilded Claw remembers of somebody: chips, what they've done, what they've found out. Chips are a number and nothing else:
 * no item, nothing to trade, drop, sell or change back. They come from the house and from its safes, and go to the prize counter.
 */
const KEY = "gildedclaw:save", GIFT = 200, LOAN = 100, POOR = 5;
const fresh = () => ({ chips: 0, met: false, unlocked: 1, runs: [], best: [], clues: [], scenes: [], ending: null, endings: [], gift: false, won: 0, lost: 0, wins: 0, coin: false });
function of(player) { let s = player.getAttribute(KEY); if (!s || typeof s !== "object") { s = fresh(); player.setAttribute(KEY, s); } for (const [k, v] of Object.entries(fresh())) if (s[k] === undefined) s[k] = v; return s; }
const save = (player, s = of(player)) => player.setAttribute(KEY, { ...s });
const chips = (player) => of(player).chips;
function give(player, n) { const s = of(player); s.chips = Math.max(0, Math.min(1e9, Math.floor(s.chips + n))); save(player, s); return s.chips; }
/** Takes them if they're there. */
function take(player, n) { if (!Number.isInteger(n) || n < 0 || chips(player) < n) return false; give(player, -n); return true; }
/** The first time there's a present; after that, whoever has nothing left is lent enough to go on. What it says, or null. */
function lend(player) { const s = of(player); if (!s.gift) { s.gift = true; save(player, s); give(player, GIFT); return `Here are ${GIFT} chips, with the compliments of the house.`; } if (s.chips < POOR) { give(player, LOAN); return `Nothing left? Here are ${LOAN} more. The house likes you.`; } return null; }
module.exports = { KEY, of, save, chips, give, take, lend, GIFT, LOAN, POOR, fresh };

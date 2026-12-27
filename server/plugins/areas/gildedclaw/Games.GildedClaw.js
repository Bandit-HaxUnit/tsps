"use strict";

/**
 * The house games, without the house: what can come up, what it pays and how often. The server throws the dice; a window only
 * shows what came. Every pay table here is the one that is shown to whoever asks for the odds, and a test plays them all.
 * A game takes `next` (a number from 0 up to 1); a round's result says what comes back for a stake of 1 ("back": 0 is lost).
 */
const crypto = require("node:crypto");
const chance = () => crypto.randomInt(0x100000000) / 0x100000000, below = (n, next = chance) => Math.floor(next() * n);
const STAKES = [5, 25, 100, 500];

// ---------------------------------------------------------------- Vermeil's Wheel: 36 numbers and the dragon
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]), POCKETS = 37;
const colour = (n) => (n === 0 ? "dragon" : REDS.has(n) ? "red" : "black");
/** Bets: key -> [how it's said, what comes back, which numbers win]. "n7" is the number 7. */
const BETS = {
  red: ["Red", 2, (n) => colour(n) === "red"], black: ["Black", 2, (n) => colour(n) === "black"], odd: ["Odd", 2, (n) => n % 2 === 1], even: ["Even", 2, (n) => n > 0 && n % 2 === 0],
  low: ["1 to 18", 2, (n) => n >= 1 && n <= 18], high: ["19 to 36", 2, (n) => n >= 19], first: ["1 to 12", 3, (n) => n >= 1 && n <= 12], second: ["13 to 24", 3, (n) => n >= 13 && n <= 24], third: ["25 to 36", 3, (n) => n >= 25], dragon: ["The dragon", 36, (n) => n === 0],
};
const bet = (key) => { const m = /^n(\d+)$/.exec(key), n = m && Number(m[1]); return m ? (n >= 1 && n <= 36 ? [`Number ${n}`, 36, (x) => x === n] : null) : BETS[key] ?? null; };
function spin(keys, next = chance) { const n = below(POCKETS, next); return { n, colour: colour(n), back: keys.map((k) => (bet(k)?.[2](n) ? bet(k)[1] : 0)) }; }
/** How often a bet wins, and what comes back of every 100 chips in the long run. */
const wheelOdds = (key) => { const b = bet(key), wins = Array.from({ length: POCKETS }, (_, n) => n).filter(b[2]).length; return { wins: wins / POCKETS, returns: wins / POCKETS * b[1] }; };

// ---------------------------------------------------------------- cards
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"], SUITS = ["claw", "coin", "flame", "crown"];
function deck(next = chance) { const all = []; for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) all.push({ r, s }); for (let k = all.length - 1; k > 0; k--) { const j = below(k + 1, next); [all[k], all[j]] = [all[j], all[k]]; } return all; }

// ---------------------------------------------------------------- Twenty-One: the dealer stands on 17; twenty-one with two cards pays three to two
const points = (hand) => { let n = 0, aces = 0; for (const { r } of hand) { n += r === 0 ? 11 : Math.min(10, r + 1); if (r === 0) aces++; } while (n > 21 && aces) { n -= 10; aces--; } return { n, soft: aces > 0 }; };
const natural = (hand) => hand.length === 2 && points(hand).n === 21;
function deal(next = chance) { const d = deck(next), game = { deck: d, you: [d.pop(), d.pop()], house: [d.pop(), d.pop()], stake: 1, over: false, back: 0, how: "" }; if (natural(game.you) || natural(game.house)) finish(game); return game; }
function finish(game) {
  game.over = true; const y = points(game.you).n; if (y > 21) { game.back = 0; game.how = "Over twenty-one"; return game; } if (natural(game.you)) { game.back = natural(game.house) ? 1 : 2.5; game.how = natural(game.house) ? "Both of you. Your chips come back" : "Twenty-one, straight away!"; return game; } if (natural(game.house)) { game.back = 0; game.how = "The house has twenty-one"; return game; }
  while (points(game.house).n < 17) game.house.push(game.deck.pop()); const h = points(game.house).n; game.back = h > 21 || y > h ? 2 : y === h ? 1 : 0; game.how = h > 21 ? `The house goes over with ${h}` : y > h ? `${y} beats ${h}` : y === h ? `${y} each. Your chips come back` : `${h} beats ${y}`; return game;
}
function hit(game) { if (game.over) return game; game.you.push(game.deck.pop()); if (points(game.you).n >= 21) finish(game); return game; }
const stand = (game) => (game.over ? game : finish(game));
/** Twice the stake, one card, and that's that. */
function double(game) { if (game.over || game.you.length !== 2) return game; game.stake = 2; game.you.push(game.deck.pop()); return finish(game); }
/** The way to play it that loses least, near enough; the odds shown are for whoever plays like this. */
function advice(game) {
  const { n, soft } = points(game.you), up = Math.min(10, game.house[0].r + 1), first = game.you.length === 2; if (soft) { if (n >= 19) return "stand"; if (n === 18) return up >= 9 || up === 1 ? "hit" : first && up >= 3 && up <= 6 ? "double" : "stand"; return first && up >= 5 && up <= 6 ? "double" : "hit"; }
  if (n >= 17) return "stand"; if (n >= 13) return up >= 2 && up <= 6 ? "stand" : "hit"; if (n === 12) return up >= 4 && up <= 6 ? "stand" : "hit"; if (first && (n === 11 && up !== 1 || n === 10 && up >= 2 && up <= 9 || n === 9 && up >= 3 && up <= 6)) return "double"; return "hit";
}

// ---------------------------------------------------------------- High or Low: is the next card higher? The same loses. Take it, or go on
const KEEPS = .97, STEPS = 8;
/** What a guess multiplies the pot by: rarer pays more, and the house keeps three in a hundred. Ace is low. */
const guessPays = (r, up) => { const ways = up ? 12 - r : r; return ways ? Math.floor(1300 * KEEPS / ways) / 100 : 0; };
const ladder = (next = chance) => ({ card: { r: below(13, next), s: below(4, next) }, pot: 1, steps: 0, over: false, back: 0, last: null });
function guess(game, up, next = chance) {
  const pays = guessPays(game.card.r, up); if (game.over || !pays || game.steps >= STEPS) return game; const card = { r: below(13, next), s: below(4, next) }, right = up ? card.r > game.card.r : card.r < game.card.r; game.last = game.card; game.card = card; if (!right) { game.over = true; game.back = 0; game.pot = 0; return game; } game.steps++; game.pot = Math.floor(game.pot * pays * 100) / 100; if (game.steps >= STEPS) bank(game); return game;
}
function bank(game) { if (!game.over && game.steps) { game.over = true; game.back = game.pot; } return game; }

// ---------------------------------------------------------------- Dragon's Teeth: three reels
/** What is on a reel: [key, item shown, how many of the 20 places, what three of them bring]. */
const TEETH = [["claw", 13652, 1, 400], ["dragonstone", 1615, 2, 90], ["diamond", 1601, 3, 30], ["ruby", 1603, 4, 18], ["bone", 536, 5, 10], ["noodle", 1883, 5, 5]], PLACES = 20;
const TWO_CLAWS = 12, ONE_PAIR = .5;
const pull = (next = chance) => { let k = below(PLACES, next); for (let t = 0; t < TEETH.length; t++) { if (k < TEETH[t][2]) return t; k -= TEETH[t][2]; } return TEETH.length - 1; };
function teethPay([a, b, c]) { if (a === b && b === c) return TEETH[a][3]; const claws = [a, b, c].filter((t) => t === 0).length; if (claws === 2) return TWO_CLAWS; return a === b || b === c || a === c ? ONE_PAIR : 0; }
function teeth(next = chance) { const reels = [pull(next), pull(next), pull(next)]; return { reels, back: teethPay(reels) }; }
/** Worked out over all 8,000 ways the reels can stop. */
const teethOdds = () => { let back = 0, wins = 0; const each = TEETH.map(() => 0); let pair = 0, claws = 0; for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) { const p = TEETH[a][2] * TEETH[b][2] * TEETH[c][2] / PLACES ** 3, w = teethPay([a, b, c]); back += p * w; if (w >= 1) wins += p; if (a === b && b === c) each[a] += p; else if (w === TWO_CLAWS) claws += p; else if (w) pair += p; } return { returns: back, wins, each, pair, claws }; };

module.exports = { chance, below, STAKES, REDS, POCKETS, colour, BETS, bet, spin, wheelOdds, RANKS, SUITS, deck, points, natural, deal, finish, hit, stand, double, advice, KEEPS, STEPS, guessPays, ladder, guess, bank, TEETH, PLACES, TWO_CLAWS, ONE_PAIR, teethPay, teeth, teethOdds };

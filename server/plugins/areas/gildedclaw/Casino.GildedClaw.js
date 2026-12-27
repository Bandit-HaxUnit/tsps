"use strict";

/**
 * Whoever sits down at a table. The stake is taken before anything is thrown and the round is settled on the server at once; what
 * the window does after that is only for show. Getting up in the middle of a hand is a "stand", and in the middle of a climb a "take".
 */
const S = require("./Shared.GildedClaw");
const E = require("./Effects.GildedClaw");
const G = require("./Games.GildedClaw");
const T = require("./Tables.GildedClaw");
const Purse = require("./Purse.GildedClaw");

const seats = new Map(), MOST = 4, SPIN = 6, KINDS = ["wheel", "twentyone", "highlow", "teeth"];
const seat = (player) => seats.get(player) ?? null, stakeOf = (s) => G.STAKES[s.stake];
const SOUND = { chip: 2266, win: 1930, big: 3813, lose: 2277, card: 2238 };
/** Sits somebody down. odds: with the odds on the table. */
function sit(player, kind, odds = false) { const gift = Purse.lend(player); if (gift) player.sendMessage(gift); getUp(player); const s = { kind, stake: seats.get(player)?.stake ?? 0, bets: [], round: null, show: null, odds, said: null, clock: 0 }; seats.set(player, s); T[kind].open(player); draw(player, s); }
/** Settles whatever is on the table. */
function getUp(player) { const s = seats.get(player); if (!s) return; seats.delete(player); if (s.kind === "twentyone" && s.round && !s.round.over) { G.stand(s.round); pay(player, s, s.round.back * s.round.stake * s.paid); player.sendMessage(`You get up, and the hand is played out: ${s.round.how.toLowerCase()}.`); } if (s.kind === "highlow" && s.round && !s.round.over) { const back = s.round.steps ? s.round.pot : 1; pay(player, s, back * s.paid); player.sendMessage("You get up, and take what's in the pot."); } }
function pay(player, s, back) { back = Math.floor(back); const p = Purse.of(player), put = s.paid * (s.round?.stake ?? 1) * (s.kind === "wheel" ? Math.max(1, s.count ?? 1) : 1); if (back > put) p.won += back - put; else p.lost += put - back; Purse.give(player, back); return back; }
/** Takes the stake, or says that it isn't there. */
function stake(player, s, times = 1) { const n = stakeOf(s) * times; if (!Purse.take(player, n)) { s.said = `You haven't got ${T.chips(n)} chips.`; const more = Purse.lend(player); if (more) s.said = more; return false; } s.paid = stakeOf(s); E.sound([player], SOUND.chip); return true; }
const cheer = (player, back, put) => { E.sound([player], back >= put * 10 ? SOUND.big : back > put ? SOUND.win : SOUND.lose); if (back > put) E.wear(player, "loot"); };
const won = (n) => `You win ${T.chips(n)} chips.`;

function pressed(kind) { return (player, key) => {
  const s = seat(player); if (!s || s.kind !== kind) return; if (key === "odds") { s.odds = !s.odds; return draw(player, s); } if (s.show) return; const live = s.round && !s.round.over; if (key.startsWith("stake:")) { if (!live) s.stake = Number(key.slice(6)); return draw(player, s); }
  s.said = null; PLAY[kind](player, s, key, live); draw(player, s);
}; }
const PLAY = {
  wheel(player, s, key) {
    if (key === "clear") { s.bets = []; return; } if (key !== "spin") { if (!G.bet(key)) return; s.bets = s.bets.includes(key) ? s.bets.filter((b) => b !== key) : [...s.bets, key].slice(-MOST); s.lit = null; E.sound([player], SOUND.chip); return; }
    if (!s.bets.length) { s.said = "Put something on the table first."; return; } if (!stake(player, s, s.bets.length)) return; const r = G.spin(s.bets); s.count = s.bets.length; const back = pay(player, s, r.back.reduce((n, b) => n + b, 0) * s.paid), put = s.paid * s.count, name = r.n ? `${r.n}, ${r.colour}` : "The dragon";
    s.lit = null; s.show = { left: SPIN, step: () => { s.lit = s.show.left > 1 ? 1 + G.below(36) : r.n; }, end: () => { s.lit = r.n; s.said = back > put ? `${name}! ${won(back)}` : back ? `${name}. ${T.chips(back)} of your ${T.chips(put)} chips come back.` : `${name}. The house thanks you.`; cheer(player, back, put); } }; s.said = "Round and round...";
  },
  twentyone(player, s, key, live) {
    if (key === "deal" && !live) { if (!stake(player, s)) return; s.round = G.deal(); E.sound([player], SOUND.card); } else if (!live) return; else if (key === "hit") { G.hit(s.round); E.sound([player], SOUND.card); } else if (key === "stand") G.stand(s.round); else if (key === "double") { if (s.round.you.length !== 2) return; if (!Purse.take(player, s.paid)) { s.said = "You haven't got enough chips to double."; return; } G.double(s.round); }
    if (s.round.over) { const back = pay(player, s, s.round.back * s.round.stake * s.paid); s.said = `${s.round.how}${/!$/.test(s.round.how) ? "" : "."} ${s.round.back > 1 ? won(back) : ""}`.trim(); cheer(player, back, s.paid * s.round.stake); }
  },
  highlow(player, s, key, live) {
    if (key === "deal" && !live) { if (!stake(player, s)) return; s.round = G.ladder(); E.sound([player], SOUND.card); return; } if (!live) return; if (key === "take") { if (!s.round.steps) return; G.bank(s.round); } else if (key === "higher" || key === "lower") { G.guess(s.round, key === "higher"); E.sound([player], SOUND.card); }
    if (s.round.over) { const back = pay(player, s, s.round.back * s.paid); s.said = !back ? "Wrong way. The pot is the house's." : s.round.steps >= G.STEPS ? `Right eight times! The dealer closes the table. ${won(back)}` : won(back); cheer(player, back, s.paid); } else s.said = "Right! Go on, or take it.";
  },
  teeth(player, s, key) {
    if (key !== "pull" || !stake(player, s)) return; const r = G.teeth(), back = pay(player, s, r.back * s.paid); s.said = "Clack, clack, clack...";
    s.show = { left: 5, step: () => { const n = 5 - s.show.left; s.reels = r.reels.map((t, k) => (n >= k + 2 ? t : G.below(6))); }, end: () => { s.reels = r.reels; const same = r.reels.every((t) => t === r.reels[0]); s.said = back > s.paid ? `${same && !r.reels[0] ? "Three claws! The whole room turns round. " : same ? "Three the same! " : "Two claws! "}${won(back)}` : back ? "Two the same. Half of it comes back." : "Nothing. It was very nearly something."; cheer(player, back, s.paid); } };
  },
};
/** What the window shows of all that. */
function draw(player, s) {
  const w = T[s.kind]; if (!w.isOpen(player)) return; const live = Boolean(s.round && !s.round.over), busy = Boolean(s.show); w.words(player, w.chips, T.chips(Purse.chips(player))); G.STAKES.forEach((n, k) => w.set(player, `stake:${k}`, { chosen: s.stake === k, can: !live && !busy || s.stake === k })); w.set(player, "odds", { words: s.odds ? "Table" : "Odds", chosen: s.odds }); w.show(player, w.play, !s.odds); w.show(player, w.info, s.odds); const say = (idle) => w.words(player, w.said, s.said ?? idle);
  if (s.kind === "wheel") { say("Pick up to four bets, and press Spin."); w.words(player, w.staked, s.bets.length ? `${s.bets.length} bet${s.bets.length > 1 ? "s" : ""} of ${stakeOf(s)}: ${T.chips(s.bets.length * stakeOf(s))} chips on the table` : ""); for (let n = 0; n <= 36; n++) { const c = w.spots37[n], mine = s.bets.includes(n ? `n${n}` : "dragon"); w.show(player, c.lit, s.lit === n); w.show(player, c.mine, mine); w.show(player, c.mine2, mine); } for (const k of ["first", "second", "third", "low", "even", "red", "black", "odd", "high"]) w.set(player, k, { chosen: s.bets.includes(k) }); w.set(player, "spin", { can: !busy && s.bets.length > 0, chosen: !busy && s.bets.length > 0 }); w.set(player, "clear", { can: !busy && s.bets.length > 0 }); }
  if (s.kind === "twentyone") { const r = s.round; say(live ? "Another card?" : "Put your stake down, and press Deal."); for (let k = 0; k < 8; k++) { T.showCard(w, player, w.house[k], r?.house[k], live && k === 1); T.showCard(w, player, w.you[k], r?.you[k]); } const y = r && G.points(r.you), up = r && G.points(r.house.slice(0, 1)); w.words(player, w.youN, !r ? "" : y.soft && y.n < 21 ? `${y.n - 10} or ${y.n}` : String(y.n)); w.words(player, w.houseN, !r ? "" : String(live ? up.n : G.points(r.house).n)); w.set(player, "deal", { there: !live, chosen: true }); for (const k of ["hit", "stand"]) w.set(player, k, { there: live }); w.set(player, "double", { there: live && r.you.length === 2, can: live && Purse.chips(player) >= s.paid }); }
  if (s.kind === "highlow") { const r = s.round; say(live ? "Higher, or lower?" : "Put your stake down, and press Deal."); T.showCard(w, player, w.was, r?.last ?? null); T.showCard(w, player, w.now, r?.card ?? null); T.showCard(w, player, w.next, live ? { r: 0, s: 0 } : null, true); w.words(player, w.pot, r ? `${T.chips(r.pot * s.paid)} (${r.pot}x)` : ""); w.set(player, "deal", { there: !live, chosen: true }); for (const [k, up] of [["higher", true], ["lower", false]]) { const p = live ? G.guessPays(r.card.r, up) : 0; w.set(player, k, { there: live, can: p > 0, words: p ? `${up ? "Higher" : "Lower"}  (${p}x)` : up ? "Nothing is higher" : "Nothing is lower" }); } w.set(player, "take", { there: live && r.steps > 0, chosen: true, words: live ? `Take ${T.chips(r.pot * s.paid)}` : "" }); }
  if (s.kind === "teeth") { say("Put your stake down, and pull."); (s.reels ?? [0, 0, 0]).forEach((t, k) => w.item(player, w.reels[k], G.TEETH[t][1], 1)); w.set(player, "pull", { can: !busy, chosen: !busy }); }
}
function tick() { for (const [player, s] of seats) { if (player.isRegistered?.() === false || !T[s.kind].isOpen(player)) { getUp(player); continue; } if (!s.show) continue; s.show.left--; s.show.step(); if (s.show.left <= 0) { const end = s.show.end; s.show = null; end(); } draw(player, s); } }
const LABELS = { "Vermeil's Wheel": "wheel", "Twenty-One": "twentyone", "High or Low": "highlow", "Dragon's Teeth": "teeth" };
function register(api) { for (const k of KINDS) T[k].register(api, pressed(k)); for (const [label, kind] of Object.entries(LABELS)) { const at = (odds) => ({ player }) => { if (!S.isHere(player)) return false; sit(player, kind, odds); return true; }; api.onObjectInteraction(label, { Play: at(false), Odds: at(true) }); } api.onPlayerLogout(({ player }) => getUp(player)); }
module.exports = { sit, getUp, seat, tick, register, seats, LABELS };

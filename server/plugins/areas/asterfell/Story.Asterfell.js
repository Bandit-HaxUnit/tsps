"use strict";

/**
 * One player's story in Asterfell, kept with the player. The village thinks its star is a god that weighs them. It is a newborn
 * that fell, it is hurt, and the iron that keeps it here is what hurts it most. Elder Oriel has known for ten years. Whoever has
 * found that out, and the four lines of the lullaby, can go down and calm it; and then has to say what becomes of it.
 */
const S = require("./Shared.Asterfell");
const KEY = "asterfell.story";
/** What there is to find out: clue: what it told them. */
const CLUES = {
  season: "The village believes its star is a god that weighs people, and that after a season of suffering the light will be theirs.",
  fell: "The star fell eleven winters ago. Old Corin saw it: it came down slowly, turning over, 'like something that had let go of a hand'.",
  cries: "What the star does to the village comes after the crying, every time. Ysolde doesn't think it is weighing anybody. She thinks it is in pain.",
  newborn: "Hesper has measured it. It is no god and it isn't old. It was born in the winter it fell.",
  drawing: "Pim has drawn the star with a face. It is crying. The people round it are holding ropes.",
  chains: "Iron chains run through the rock and into the star. They are oiled, and every so often they are pulled tight.",
  knows: "Elder Oriel's diary: they have known since the first winter that it is a child.",
  oriel: "Oriel kept it because it came the night after the village had buried its children. They couldn't bear to bury one more, or to let it go.",
};
/** The lullaby its people sang to it, line by line, and who still has each one. */
const LINES = {
  corin: ["Old Corin", "Little light, the night is wide,"], wenna: ["Wenna", "I have you by the hand."],
  pim: ["Pim", "Cry as loud as you need to cry,"], hesper: ["Hesper", "I am coming to where you land."],
};
const ROOMS = ["shadows", "bowls", "echo", "gallery", "lens"], SINGERS = Object.keys(LINES);
const fresh = () => ({ clues: [], lines: [], doors: [], wool: false, oriel: false, star: false, ends: { home: 0, keep: 0 }, last: null });
function of(player) {
  const had = player.getAttribute(KEY); if (had?.ends) return had;
  const made = fresh(); player.setAttribute(KEY, made); return made;
}
const change = (player, more) => { const now = { ...of(player), ...more }; player.setAttribute(KEY, now); return now; };
const knows = (player, clue) => of(player).clues.includes(clue), has = (player, line) => of(player).lines.includes(line);
/** needs: a clue, a list of clues, or a question about the player's story. */
const meets = (player, needs) => needs === undefined || (typeof needs === "function" ? Boolean(needs(of(player), player)) : [].concat(needs).every((clue) => knows(player, clue)));
const tell = (player, text) => player.sendMessage(`<col=6a4a9a>${text}</col>`);
function learn(player, clue) { if (knows(player, clue)) return false; change(player, { clues: [...of(player).clues, clue] }); tell(player, CLUES[clue]); return true; }
/** Another line of the lullaby. */
function sing(player, who) {
  if (has(player, who)) return false; const lines = [...of(player).lines, who]; change(player, { lines });
  tell(player, `'${LINES[who][1]}'`); player.sendMessage(lines.length === SINGERS.length ? "You have the whole lullaby now." : `You have ${lines.length} of the lullaby's ${SINGERS.length} lines.`); return true;
}
const opened = (player, room) => of(player).doors.includes(room);
function open(player, room) { if (opened(player, room)) return false; change(player, { doors: [...of(player).doors, room] }); return true; }
const ended = (story) => story.ends.home + story.ends.keep > 0;
const whole = (player) => of(player).lines.length === SINGERS.length;
/** What there is to do, in a line. */
function next(player) {
  const s = of(player), wanting = SINGERS.filter((who) => !s.lines.includes(who)).map((who) => LINES[who][0]);
  if (s.star) return "The star is calm, and awake, and looking at you. Go down to it in the crater: it is up to you what happens now.";
  if (s.oriel) return wanting.length ? `The star will only listen to its own lullaby. Somebody in Asterfell still has a line of it: ${wanting.join(", ")}.` : "You have the whole lullaby. Go down into the crater and sing it to the star.";
  if (ended(s)) return "It has ended once. Hesper, up in the observatory, wonders how it would have gone the other way.";
  if (knows(player, "knows")) return "Elder Oriel is behind the last door of the Hollow, at the vigil. They know what the star is.";
  if (knows(player, "newborn") || knows(player, "cries")) return "There is a cleft in the rock at the bottom of the crater, on its east side. Something is being kept down there.";
  if (knows(player, "season")) return "Not everybody here is so sure. Try Ysolde the healer, west of the crater, and Hesper in the observatory on the peak.";
  return "Brother Tam keeps the shrine on the crater's edge. He will tell you what they believe here.";
}
/** The last night, once more from where the star has been calmed or has to be. */
function again(player) { change(player, { star: false, oriel: true }); }
const all = Object.keys(CLUES);
const STEPS = { start: () => fresh(), hollow: (s) => ({ ...fresh(), ends: s.ends, last: s.last, clues: ["season", "fell", "cries", "newborn"] }), oriel: (s) => ({ ...s, clues: all.filter((c) => c !== "oriel"), doors: ROOMS, oriel: false, star: false }), star: (s) => ({ ...s, clues: all, doors: ROOMS, lines: SINGERS, oriel: true, star: false }), choice: (s) => ({ ...s, clues: all, doors: ROOMS, lines: SINGERS, oriel: true, star: true }) };
function command({ player, parts }) {
  const step = STEPS[String(parts?.[1] ?? "").toLowerCase()];
  if (step && player.getRights() !== S.core().PlayerRights.NONE) { player.setAttribute(KEY, step(of(player))); player.sendMessage(`Your story in Asterfell now stands at '${parts[1]}'.`); }
  tell(player, next(player)); const s = of(player); for (const clue of s.clues) player.sendMessage(`- ${CLUES[clue]}`);
  if (s.lines.length) player.sendMessage(`The lullaby: ${SINGERS.map((who) => (s.lines.includes(who) ? LINES[who][1] : "...")).join(" / ")}`); return true;
}
function register(api) { api.persistAttribute(KEY, null); api.registerCommand("starstory", command, api.core.PlayerRights.NONE, "What you know in Asterfell, and what to do next"); }
module.exports = { KEY, CLUES, LINES, SINGERS, ROOMS, STEPS, of, change, knows, has, meets, learn, sing, opened, open, ended, whole, next, again, tell, register };

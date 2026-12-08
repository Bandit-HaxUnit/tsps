// What the status box says about a run, as plain text and numbers: the skill being trained with
// its rate and the way to its next level, a line that fits the activity, and the time. Rates
// count only the time the run was running, and wait until there is enough of it to mean something.
const Options = require("./Options.AutoSkill");

// Before this much running time a rate is one log multiplied up, so none is shown.
const MIN_RATE_MS = 90000;
// A run that trains several skills shows each in turn for this long.
const ROTATE_MS = 12000;
const MAX_LEVEL = 99;
const MARK_OF_GRACE = 11849;
const NO_RATE = "-";

let core = null;

const number = (value) => Math.round(value).toLocaleString("en-GB");
/** 1,234 / 12.3k / 123k / 1.2m: short enough for the box. */
function short(value) {
  if (value >= 1e6) return `${(value / 1e6).toFixed(1)}m`;
  if (value >= 1e5) return `${Math.round(value / 1e3)}k`;
  if (value >= 1e4) return `${(value / 1e3).toFixed(1)}k`;
  return number(value);
}

function duration(ms) {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return `${Math.max(0, Math.floor(ms / 1000))}s`;
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

/** How long the run has been running, pauses left out. */
const activeMs = (run, now) => (run.activeMs ?? 0) + (run.state === "running" ? now - (run.activeSince ?? run.startedAt) : 0);
const perHour = (amount, ms) => (ms >= MIN_RATE_MS ? (amount * 3600000) / ms : null);
const rateOf = (amount, ms) => {
  const rate = perHour(amount, ms);
  return rate === null ? NO_RATE : `${short(rate)}/h`;
};

/** The skill shown now: of those the run has trained, each in turn, Hitpoints only when alone. */
function skillShown(run, now) {
  const gained = [...run.xp.entries()].sort((a, b) => b[1] - a[1]);
  const trained = gained.length > 1 ? gained.filter(([name]) => name !== "Hitpoints") : gained;
  if (!trained.length) return null;
  const [name, xp] = trained[Math.floor(now / ROTATE_MS) % trained.length];
  return { name, xp };
}

function levelOf(player, name) {
  const skill = core.Skill.values().find((candidate) => candidate.getName() === name);
  const { SkillManager } = core;
  if (!skill || !SkillManager?.getLevelForExperience) return null;
  const xp = player.getSkillManager().getExperience(skill);
  const level = Math.min(MAX_LEVEL, SkillManager.getLevelForExperience(xp));
  if (level >= MAX_LEVEL) return { level, part: 1, left: 0 };
  const from = SkillManager.getExperienceForLevel(level);
  const to = SkillManager.getExperienceForLevel(level + 1);
  return { level, part: Math.min(1, Math.max(0, (xp - from) / Math.max(1, to - from))), left: Math.max(0, to - xp) };
}

const total = (map) => [...map.values()].reduce((sum, value) => sum + value, 0);
const lootValue = (run) => [...run.items.entries()].reduce((sum, [id, amount]) => sum + (core.ItemDefinition.forId(id)?.getValue?.() ?? 0) * amount, 0);

/** The line that fits what the run is doing. */
function activityLine(run, ms, emit) {
  const kind = run.activity?.kind;
  const parts = [];
  if (kind === "fight" || kind === "slayer") {
    // On a task what counts is what is left of it; the rate is kills an hour either way.
    const request = { player: run.player, task: null };
    if (kind === "slayer") emit?.("slayer:current-task", request);
    const count = request.task?.count > 0 ? `${request.task.count} left` : `${number(run.kills ?? 0)} kills`;
    parts.push(`${count} (${rateOf(run.kills ?? 0, ms)})`);
    const value = lootValue(run);
    if (value > 0) parts.push(`${short(value)} gp`);
    parts.push(`food ${Options.foodCarried(run.player).count}`);
  } else if (kind === "course") {
    parts.push(`${number(run.trips)} laps (${rateOf(run.trips, ms)})`);
    const marks = run.items.get(MARK_OF_GRACE) ?? 0;
    if (marks) parts.push(`${marks} ${marks === 1 ? "mark" : "marks"}`);
  } else {
    const items = total(run.items);
    parts.push(`${number(items)} items (${rateOf(items, ms)})`);
    if (run.trips) parts.push(`${run.trips} ${run.trips === 1 ? "trip" : "trips"}`);
  }
  return parts.join(" | ");
}

/**
 * Everything the box shows for the run at `now`:
 * { skill, xp, bar, level, activity, time, rate }. `skill` is null before any xp; `bar` is how
 * far the skill is through its level (0..1); `rate` is the shown skill's xp an hour, for the
 * folded box. `emit` is the plugin's emitCustomEvent (the slayer task's count).
 */
function of(run, now = Date.now(), emit = null) {
  const ms = activeMs(run, now);
  const shown = skillShown(run, now);
  const rate = shown ? rateOf(shown.xp, ms) : NO_RATE;
  const progress = shown ? levelOf(run.player, shown.name) : null;
  const hourly = shown ? perHour(shown.xp, ms) : null;
  let level = "";
  if (progress) {
    level = progress.level >= MAX_LEVEL ? `Level ${MAX_LEVEL}`
      : `${number(progress.left)} xp to ${progress.level + 1}${hourly > 0 ? ` | ${duration((progress.left / hourly) * 3600000)}` : ""}`;
  }
  const left = run.stopAt ? Math.max(0, run.stopAt - now) : null;
  return {
    skill: shown?.name ?? null,
    xp: shown ? `${shown.name} ${short(shown.xp)} xp | ${rate}` : "No xp yet",
    bar: progress?.part ?? 0,
    level,
    activity: activityLine(run, ms, emit),
    time: left === null ? duration(ms) : `${duration(left)} left`,
    rate,
  };
}

module.exports = { attach: (api) => { core = api.core; }, of, activeMs, duration, short, MIN_RATE_MS, ROTATE_MS };

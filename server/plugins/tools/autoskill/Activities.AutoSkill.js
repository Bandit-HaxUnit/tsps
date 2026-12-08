// Which script runs a catalogue row, by the row's kind.
const SCRIPTS = {
  object: () => require("./Gather.AutoSkill"),
  npc: () => require("./Gather.AutoSkill"),
  process: () => require("./Process.AutoSkill"),
  fight: () => require("./Fight.AutoSkill"),
  slayer: () => require("./Slayer.AutoSkill"),
  course: () => require("./Course.AutoSkill"),
  altar: () => require("./Altar.AutoSkill"),
};

const scriptOf = (row) => SCRIPTS[row.kind]();

/** Starts the row for the player. Resolves to the run, or to a sentence saying why not. */
async function begin(player, row, settings = {}) {
  const run = await scriptOf(row).begin(player, row, settings);
  // "Stop after": the run ends by itself that many minutes in.
  if (run && typeof run === "object" && settings.stopAfter > 0) run.stopAt = Date.now() + settings.stopAfter * 60000;
  return run;
}
/** Why the player can't do the row now, or null. */
const missing = (player, row) => scriptOf(row).missing(player, row);

module.exports = { begin, missing };

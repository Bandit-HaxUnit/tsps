// Slayer tasks from one master, one after another: ask for a task, go where the monsters are,
// kill them (the fighting is Fight.AutoSkill's), and go back for the next.
const Runtime = require("./Runtime.AutoSkill");
const Steps = require("./Steps.AutoSkill");
const Fight = require("./Fight.AutoSkill");
const Grounds = require("./Grounds.AutoSkill");

const MASTER_REACH = 8;
// What the character says to the master's questions.
const ANSWERS = ["Okay, great", "I need another assignment"];

let api = null;

function currentTask(player) {
  const request = { player, task: null, points: 0 };
  api.emitCustomEvent("slayer:current-task", request);
  return request.task;
}

function missing(player, row) {
  const skills = player.getSkillManager();
  if (skills.getCombatLevel() < row.combat) return `You need combat level ${row.combat} for ${row.master}.`;
  if (Steps.levelOf(player, "Slayer") < row.level) return `You need Slayer ${row.level} for ${row.master}.`;
  return null;
}

// Where this player goes for the task: a place of the list all players share (Grounds), with a
// monster they have the Slayer level for.
async function pickTarget(run, task) {
  const { player } = run;
  const { monsters, prefer, others } = await Grounds.ofTask(task);
  const slayer = Steps.levelOf(player, "Slayer");
  const ids = new Set([...monsters].filter(([, level]) => level <= slayer).map(([id]) => id));
  const pick = (sites) => Runtime.pickSite(player, sites.filter((site) => site.locs.some((loc) => ids.has(loc.id))), null, 4);
  const site = await pick(prefer) ?? await pick(others);
  if (!site) Runtime.finish(run, `Auto-skill stopped: there are no ${task.name} you can get to.`);
  return { task: taskKey(task), site, ids };
}

// Konar may give the same monsters again in another area.
const taskKey = (task) => `${task.name}:${task.area ?? ""}`;

async function askForTask(run, row) {
  const { player } = run;
  if (await Steps.clearPopups(run, [], ANSWERS)) return;
  if (await Steps.goTo(run, row.masterTile, MASTER_REACH, row.master)) return;
  const names = new Set(row.masterNames.map((name) => name.toLowerCase()));
  const seen = Runtime.scene().nearby(player, MASTER_REACH + 6).npcs.find((npc) => names.has(String(npc.name).toLowerCase()) && npc.options.includes("Assignment"));
  if (!seen) {
    Runtime.setStatus(run, `Looking for ${row.master}`);
    return;
  }
  run.asked = (run.asked ?? 0) + 1;
  if (run.asked > 6) Runtime.finish(run, `Auto-skill stopped: ${row.master} has no task for you.`);
  Runtime.setStatus(run, `Asking ${row.master} for a task`);
  Steps.npcClick(run, seen, "Assignment");
  await Runtime.sleep(run, 3);
}

function script(row) {
  return async function step(run) {
    await Runtime.sleep(run, 1);
    const task = currentTask(run.player);
    if (!task) {
      run.target = null;
      await askForTask(run, row);
      return;
    }
    run.asked = 0;
    if (run.target?.task !== taskKey(task)) {
      Runtime.setStatus(run, `Finding ${task.name}`);
      run.target = await pickTarget(run, task);
      // The bank is the one nearest the new task's place, found when it is first needed.
      Object.assign(run, { site: run.target.site, bank: undefined, bankFor: null });
      run.title = `Slayer: ${task.name}`;
    }
    await Fight.fightStep(run, run.target.ids, task.name, ANSWERS);
  };
}

async function begin(player, row, settings) {
  const reason = missing(player, row);
  if (reason) return reason;
  await Steps.ensureIndexed();
  if (player.isRegistered?.() === false) return null;
  const run = Runtime.start(player, { activity: row, title: row.name, script: script(row) });
  Fight.prepare(run, player, settings);
  return run;
}

module.exports = { attach: (pluginApi) => { api = pluginApi; }, begin, missing, script, currentTask, pickTarget };

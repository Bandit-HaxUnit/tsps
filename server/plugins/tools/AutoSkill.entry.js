// Auto Skill: a player picks a skilling activity and the server plays it on their own
// character with ordinary clicks, until they stop it or click for themselves.
//
// This is the packaging source: the server skips *.entry.js. `node tools/autoskill/build.mjs`
// bundles it with ./autoskill/ into the one file the Plugin Hub installs.
const Runtime = require("./autoskill/Runtime.AutoSkill");
const WorldIndex = require("./autoskill/WorldIndex.AutoSkill");
const Catalogue = require("./autoskill/Catalogue.AutoSkill");
const Bank = require("./autoskill/Bank.AutoSkill");
const Places = require("./autoskill/Places.AutoSkill");
const Gather = require("./autoskill/Gather.AutoSkill");
const Steps = require("./autoskill/Steps.AutoSkill");
const Activities = require("./autoskill/Activities.AutoSkill");
const Options = require("./autoskill/Options.AutoSkill");
const Grounds = require("./autoskill/Grounds.AutoSkill");
const Fight = require("./autoskill/Fight.AutoSkill");
const Slayer = require("./autoskill/Slayer.AutoSkill");
const Course = require("./autoskill/Course.AutoSkill");
const Window = require("./autoskill/Window.AutoSkill");
const Hud = require("./autoskill/Hud.AutoSkill");
const Stats = require("./autoskill/Stats.AutoSkill");

let api = null;

function say(player, text) {
  player.getPacketSender().sendMessage(text);
}

// The catalogue and map index are built once, at startup or (installed on a running server,
// where startup has passed) the first time someone uses the plugin.
let built = false;
function ready(atStartup = false) {
  if (built) return WorldIndex.whenReady();
  built = true;
  Catalogue.build(api);
  WorldIndex.start(api.core, atStartup);
  return WorldIndex.whenReady();
}

async function startActivity(player, query, whenFull) {
  ready();
  const found = Catalogue.search(query);
  const row = found[0];
  if (!row) return say(player, `Auto-skill has nothing called "${query}".`);
  say(player, `Auto-skill: finding ${row.name.toLowerCase()} (${row.skill})...`);
  // The same words can mean something in another skill: say so, and how to ask for it.
  const others = [...new Map(found.filter((other) => other.skill !== row.skill).map((other) => [other.skill, other])).values()].slice(0, 3);
  if (others.length) say(player, `Also: ${others.map((other) => `${other.name} (${other.skill})`).join(", ")}. Add the skill to pick one, as in "::autoskill ${others[0].skill.toLowerCase()} ${query}".`);
  try {
    const outcome = await Activities.begin(player, row, { ...Options.settings(player, row), ...(whenFull ? { whenFull } : {}) });
    if (typeof outcome === "string") say(player, outcome);
  } catch (error) {
    api.log("start failed", { activity: row.id, error: String(error?.stack ?? error) });
    say(player, "Auto-skill couldn't start that.");
  }
}

function command({ player, parts }) {
  if (api.getPluginConfig("AutoSkill:enabled", true) === false) return say(player, "Auto-skill is off on this world."), true;
  const words = (parts ?? []).slice(1);
  const first = String(words[0] ?? "").toLowerCase();
  if (first === "stop") return Runtime.stop(player) || say(player, "You aren't auto-skilling."), true;
  if (first === "pause") return Runtime.pause(player) || say(player, "You aren't auto-skilling."), true;
  if (first === "resume") return Runtime.resume(player) || say(player, "Auto-skill isn't paused."), true;
  if (first === "status") {
    const run = Runtime.get(player);
    return say(player, run ? `Auto-skill: ${run.status}${run.state === "paused" ? " (paused)" : ""}.` : "You aren't auto-skilling."), true;
  }
  if (!words.length) return ready(), Window.open(player), true;
  const drop = words[words.length - 1].toLowerCase() === "drop";
  startActivity(player, (drop ? words.slice(0, -1) : words).join(" "), drop ? "drop" : null);
  return true;
}

module.exports = {
  name: "AutoSkill",
  description: "Auto Skill: players pick a skilling, combat or slayer activity and their character does it by itself, walking, banking and all.",
  config: {
    "AutoSkill:enabled": {
      type: "boolean", label: "Auto Skill", default: true,
      help: "Lets players auto-skill with ::autoskill. Off: the command says so and nothing runs.",
    },
    "AutoSkill:showButton": {
      type: "boolean", label: "Auto Skill button", default: true,
      help: "Shows a small Auto Skill button at the top left of the game view. Off: players open the window with ::autoskill.",
    },
  },
  register(pluginApi) {
    api = pluginApi;
    Runtime.attach(api);
    Runtime.setPointerMode((player) => Options.of(player).mouse);
    WorldIndex.attach(api);
    Bank.attach(api);
    Places.attach(api);
    Stats.attach(api);
    Steps.attach(api);
    Steps.setEnsureIndexed(ready);
    Gather.attach(api);
    Grounds.attach(api);
    Fight.attach(api);
    Slayer.attach(api);
    Course.attach(api);
    Window.attach(api, { ready });
    Hud.attach(api, { open: (player) => { ready(); Window.open(player); } });
    api.onServerStartup(() => { ready(true); Runtime.prepareTravel(); });
    api.registerCommand("autoskill", command, undefined, "Auto Skill window; or ::autoskill <activity> [drop], status, stop, pause, resume");
  },
};

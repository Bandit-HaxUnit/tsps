// Agility courses, lap after lap: click the next obstacle, wait for the character to cross it,
// pick up a mark of grace when one is lying on the way.
const Runtime = require("./Runtime.AutoSkill");
const WorldIndex = require("./WorldIndex.AutoSkill");
const Steps = require("./Steps.AutoSkill");

const CROSSING_ATTRIBUTE = "agility.obstacle";
const MARK_OF_GRACE = 11849;
const SEE = 22;
const MARK_REACH = 12;
const MARK_TRIES = 2;
// Clicks at one obstacle that led nowhere before the script looks again for where it is.
const LOST_AFTER = 3;

function missing(player, row) {
  if (Steps.levelOf(player, "Agility") < row.level) return `You need Agility ${row.level} for the ${row.name}.`;
  return null;
}

// Where an obstacle stands, from its approach tile or the map.
function placeOf(obstacle) {
  if (obstacle.route) return { x: obstacle.route[0], y: obstacle.route[1], z: obstacle.route[2] ?? 0 };
  return WorldIndex.locs(obstacle.name ?? "").find((loc) => obstacle.objectIds.includes(loc.id)) ?? null;
}

function seen(run, obstacle) {
  const here = Runtime.tileOf(run.player);
  return Runtime.scene().nearby(run.player, SEE).objects
    .filter((object) => obstacle.objectIds.includes(object.id) || obstacle.objectIds.includes(object.displayId))
    .sort((a, b) => Runtime.chebyshev(a, here) - Runtime.chebyshev(b, here))[0] ?? null;
}

function script(row) {
  const { obstacles } = row;
  return async function step(run) {
    await Runtime.sleep(run, 1);
    const { player } = run;
    if (player.getAttribute(CROSSING_ATTRIBUTE) != null) {
      run.crossedAt = Runtime.cycle();
      // On the way over: the mouse is already on the obstacle after this one, when it is in sight.
      const after = run.next == null ? null : seen(run, obstacles[(run.next + 1) % obstacles.length]);
      if (after) Runtime.hover(run, after);
      return;
    }
    if (await Steps.clearPopups(run)) return;
    if (Runtime.busy(run)) return;
    const here = Runtime.tileOf(player);
    // A mark out of reach is tried again later: the next one appears on the same few tiles.
    if (Runtime.cycle() - (run.markTriesAt ?? 0) > 200) {
      run.markTries.clear();
      run.markTriesAt = Runtime.cycle();
    }
    const mark = Steps.groundItems(player, MARK_REACH).find((item) => item.id === MARK_OF_GRACE && (run.markTries.get(`${item.x},${item.y}`) ?? 0) < MARK_TRIES);
    if (mark && player.getInventory().getFreeSlots() > 0) {
      run.markTries.set(`${mark.x},${mark.y}`, (run.markTries.get(`${mark.x},${mark.y}`) ?? 0) + 1);
      Runtime.setStatus(run, "Picking up a mark of grace");
      Steps.take(run, mark);
      await Runtime.sleep(run, Math.min(8, 2 + Runtime.chebyshev(mark, here)));
      return;
    }
    // The obstacle after the last one crossed; with none crossed (or lost after a fall), the
    // nearest one in sight, else the first.
    if (run.next == null || run.tries >= LOST_AFTER) {
      const near = obstacles.map((obstacle, position) => ({ position, object: seen(run, obstacle) })).filter((entry) => entry.object)
        .sort((a, b) => Runtime.chebyshev(a.object, here) - Runtime.chebyshev(b.object, here))[0];
      run.next = run.tries >= LOST_AFTER && near?.position === run.next ? 0 : near?.position ?? 0;
      run.tries = 0;
    }
    const obstacle = obstacles[run.next];
    const object = seen(run, obstacle);
    if (!object) {
      const place = placeOf(obstacle);
      if (!place) Runtime.finish(run, "Auto-skill stopped: the course's start isn't on the map.");
      Runtime.setStatus(run, `Walking to the ${row.name}`);
      const report = await Runtime.travel(run, place);
      if (Steps.travelFailed(run, report)) run.next = null;
      else if (!seen(run, obstacle)) run.tries++;
      return;
    }
    Steps.countClick(run);
    run.tries++;
    Runtime.setStatus(run, `${row.name}: ${String(obstacle.name ?? "obstacle").toLowerCase()}`);
    Steps.objectClick(run, object, obstacle.option);
    await Runtime.sleep(run, 3);
  };
}

// An obstacle crossed: the next one is up.
function crossed({ player, objectId }) {
  const run = Runtime.get(player);
  if (run?.activity?.kind !== "course") return;
  const position = run.activity.obstacles.findIndex((obstacle) => obstacle.objectIds.includes(objectId));
  if (position < 0) return;
  run.next = (position + 1) % run.activity.obstacles.length;
  run.tries = 0;
  // Across: on to the next one now, not when the crossing's animation has run out.
  run.animatedAt = -Infinity;
  if (run.next === 0) run.trips++;
}

async function begin(player, row) {
  const reason = missing(player, row);
  if (reason) return reason;
  await Steps.ensureIndexed();
  const run = Runtime.start(player, { activity: row, title: row.name, script: script(row) });
  Object.assign(run, { next: null, tries: 0, markTries: new Map(), settings: {} });
  return run;
}

module.exports = { attach: (api) => { api.onCustomEvent("agility:obstacle", crossed); }, begin, missing, script };

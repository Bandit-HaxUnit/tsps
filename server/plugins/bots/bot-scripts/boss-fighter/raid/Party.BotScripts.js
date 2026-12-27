"use strict";

// How a team of raiders gets in together: a party made on the board outside, whoever is first by name makes it and the others ask to
// join, and then through the door, whoever leads first.

const { gap } = require("./Stage.BotScripts");

const SIGHT = 32;
const TRY_TICKS = 60;
/** How long making a party may take, and how long the way in after that. */
const PARTY_TICKS = 600;
const ENTER_TICKS = 100;
/** Between two clicks on the board's lists, and how long an application is given. */
const LIST_TICKS = 4;
const APPLIED_TICKS = 40;
/** Whoever should make the party and has not done so for this long is passed over: not everyone by the board is there for a raid. */
const PATIENCE_TICKS = 20;
const PASS_TICKS = 5;
/** So near the middle of the last room everything in it shows. */
const GATHER_TILES = 5;

const plain = (text) => String(text).replace(/<[^>]*>/g, "").replaceAll("\u00a0", " ").trim();

/** Answers what is asked on the way: the first of these it can say, and reads on past the rest. True when something was asked. */
function answer({ read, write }, says) {
  const dialog = read.getDialog();
  if (!dialog) return false;
  const options = (dialog.options ?? []).map(plain);
  if (!options.length) write.continueDialog();
  else {
    const said = says.find((text) => options.includes(text));
    if (said) write.clickDialog(options.indexOf(said));
  }
  return true;
}

/** A click on one of the board's lists: they are buttons that resume what the server waits for. */
const press = ({ write }, widgetId, slot) => write.send({ type: "dialogue_continue", widgetId, childIndex: slot });

const namesOf = ({ read }, party) => plain(String(read.getWidgetText(party.names) ?? "").replaceAll(/<br>/g, "|")).split("|").map((name) => name.trim()).filter((name) => name && name !== "-");

/** The parties on the open list, by its scripts: `{ row, leader, size }`. */
function listed({ read }, { list }, since) {
  const rows = new Map();
  for (const { scriptId, args, tick } of read.getWidgetScripts()) if (scriptId === list.script && tick >= since) rows.set(args[0], String(args[1]).split("|"));
  return [...rows].filter(([, texts]) => plain(texts[0])).map(([row, texts]) => ({ row, leader: plain(texts[0]), size: Number(texts[list.size]) }));
}

function openBoard({ read, write }, { board, option }) {
  const loc = read.getNearbyLocs({ radius: SIGHT }).find(({ id }) => id === board);
  if (loc) write.interactLoc(loc.x, loc.y, loc.id, option);
}

/** At the board: makes a party, or joins the one of whoever of its team has. True once it is whole. */
function make({ sdk, params }, party, memory) {
  const { read, write } = sdk.client;
  const tick = read.tick();
  const me = read.getPlayer();
  const size = Math.min(party.most, params.party);
  const due = (every = LIST_TICKS) => {
    if (tick - (memory.clicked ?? -Infinity) < every) return false;
    memory.clicked = tick;
    return true;
  };
  for (const { name } of read.getNearbyPlayers({ radius: SIGHT })) memory.team.add(plain(name));
  if (read.getVarbit(party.state) > 0) {
    if (namesOf(sdk.client, party).length >= size) return true;
    if (!memory.leads) return false;
    if (!read.isInterfaceOpen(party.details.interface)) {
      if (due()) openBoard(sdk.client, party);
      if (read.isInterfaceOpen(party.list.interface)) press(sdk.client, party.list.buttons, party.list.make);
      return false;
    }
    if (!due()) return false;
    const applied = read.getWidgetScripts().filter(({ scriptId, tick: at }) => scriptId === party.details.applicant && at >= (memory.refreshed ?? 0)).map(({ args }) => plain(String(args[0]).split("|")[0]));
    const wanted = applied.findIndex((name) => memory.team.has(name));
    memory.refreshed = tick + 1;
    press(sdk.client, party.details.buttons, wanted >= 0 ? party.details.accept + wanted : party.details.refresh);
    return false;
  }
  if (memory.appliedAt !== undefined && tick - memory.appliedAt < APPLIED_TICKS) return false;
  if (read.getDialog()) {
    write.continueDialog();
    return false;
  }
  if (memory.asks && read.isInterfaceOpen(party.details.interface)) {
    press(sdk.client, party.details.buttons, party.details.apply);
    Object.assign(memory, { asks: false, appliedAt: tick });
    return false;
  }
  if (!read.isInterfaceOpen(party.list.interface)) {
    if (due()) openBoard(sdk.client, party);
    return false;
  }
  if (!due()) return false;
  const theirs = listed(sdk.client, party, memory.refreshed ?? 0).find((row) => memory.team.has(row.leader) && row.size < party.most);
  memory.refreshed = tick + 1;
  if (theirs) {
    memory.asks = true;
    press(sdk.client, party.list.rows, theirs.row);
    return false;
  }
  const first = [...memory.team].filter((name) => !memory.passed.has(name)).sort()[0];
  if (!first || plain(me.name) < first) {
    memory.leads = true;
    press(sdk.client, party.list.buttons, party.list.make);
    return false;
  }
  memory.waitsSince ??= tick;
  if (tick - memory.waitsSince >= PATIENCE_TICKS) {
    memory.passed.add(first);
    memory.waitsSince = tick;
  }
  press(sdk.client, party.list.buttons, party.list.refresh);
  return false;
}

/** From the board into the raid with the whole party; `says`: what it answers at the door. "stop" when it did not come to that. */
async function goIn(ctx, boss, { party, says }, fight, lookAfter) {
  const { sdk, state, log } = ctx;
  const { read, write, actions } = sdk.client;
  const memory = { team: new Set(), passed: new Set() };
  let whole = null;
  for (let tick = 0; tick < PARTY_TICKS + ENTER_TICKS; tick++) {
    lookAfter(ctx);
    if (state.diedAt !== null) return undefined;
    if (fight.inLair(sdk, boss)) {
      state.visit = fight.newVisit();
      return undefined;
    }
    if (whole === null && make(ctx, party, memory)) {
      whole = tick;
      await actions.closeInterface();
    }
    if (whole !== null && !answer(sdk.client, says) && (tick - whole) % PASS_TICKS === 0) {
      const door = read.getNearbyLocs({ radius: SIGHT }).find(({ id }) => id === party.door.id);
      if (door) write.interactLoc(door.x, door.y, door.id, "Enter");
      else write.walk(party.door.tile[0], party.door.tile[1], true);
    }
    await actions.waitForTicks(1);
  }
  log(`Could not get a party into ${boss.name}`);
  return "stop";
}

/** Clicks what leads on: the nearest thing or person of these, wherever it shows, or the thing on the tile `at`. */
function follow({ read, write }, visit, fight, { npc, locs, loc, at = null, option, options = [option] }, tick) {
  const me = read.getPlayer();
  if (npc) {
    const who = read.getNearbyNpcs({ radius: SIGHT }).filter(({ id }) => [npc].flat().includes(id)).sort((a, b) => gap(a, me) - gap(b, me))[0];
    const says = who && options.find((name) => who.options.includes(name));
    if (says && fight.clickDue(visit, "pass", tick, PASS_TICKS)) write.interactNpc(who.index, says);
    return !!who;
  }
  const way = read.getNearbyLocs({ radius: SIGHT }).filter(({ id, name, x, y }) => (locs ? locs.includes(id) : name === loc) && (!at || (x === at.x && y === at.y))).sort((a, b) => gap(a, me) - gap(b, me))[0];
  // One the raid put there itself shows no options before it is clicked.
  const says = way && (way.options?.length ? options.find((name) => way.options.includes(name)) : options[0]);
  if (says && fight.clickDue(visit, "pass", tick, PASS_TICKS)) write.interactLoc(way.x, way.y, way.id, says);
  return !!way;
}

/** In the last room: the kill, what the player won (`chest()`: the way into it) all to the bank, and then the way out, once nothing `waits`. */
function collect({ sdk, state, params, log }, boss, fight, { landing, interface: open, bankAll, on }, tick, chest, says, waits = null) {
  const { read, write } = sdk.client;
  const { visit } = state;
  if (visit.killedAt === -Infinity) {
    visit.killedAt = tick;
    state.kills += 1;
    log(`Kill ${state.kills}: ${boss.name}`);
  }
  if (answer(sdk.client, says)) return;
  // The chests are out of sight from where a party arrives.
  visit.within ||= gap(read.getPlayer(), landing) <= GATHER_TILES;
  if (!visit.within) {
    write.walk(landing.x, landing.y);
    return;
  }
  if (read.isInterfaceOpen(open)) {
    if (fight.clickDue(visit, "bank", tick)) write.clickComponent(bankAll);
    visit.opened = (visit.opened ?? 0) + 1;
    if (visit.opened > PASS_TICKS) write.closeModal();
    return;
  }
  // One that stays shut however often it is tried was emptied before the script was started again.
  visit.tried = (visit.tried ?? 0) + 1;
  if (!visit.opened && visit.tried <= TRY_TICKS && follow(sdk.client, visit, fight, chest(), tick)) return;
  // It has won, but only leaves once it is out: the way there may be a walk.
  visit.won = params.kills > 0 && state.kills >= params.kills ? fight.DONE : fight.KILLED;
  if (!waits?.()) follow(sdk.client, visit, fight, on, tick);
}

module.exports = { PASS_TICKS, SIGHT, answer, collect, follow, goIn, namesOf, plain };

import { Painter, prepare, pose, frameAt, lengthOf } from "./viewer.js";
const $ = (q, from = document) => from.querySelector(q), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); }, post = async (url, body) => { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), data = await r.json(); if (!r.ok) throw new Error(data.error); return data; };
const painter = new Painter(), builds = new Map(), meshes = new Map(), SAY = { keep: "Keep", change: "Change", drop: "Drop" }, MOVES = { idle: "Stand", walk: "Walk", block: "Get hit", death: "Die" };
const { creatures, review, installed } = await get("/api/library"), chosen = new Set(installed), only = { theme: null, family: null, verdict: null };
const once = (map, key, make) => { if (!map.has(key)) map.set(key, make()); return map.get(key); };
const build = (c) => once(builds, c.build, () => get(`/view/build-${c.build}.json?${c.built}`)), mesh = (c) => once(meshes, c.key, () => get(`/view/${c.key}.json?${c.built}`).then((v) => prepare(v, ...c.light)));
const nameOf = (move, c) => MOVES[move] ?? (move === c.attack ? "Attack" : move[0].toUpperCase() + move.slice(1)), tiles = (n) => n === 1 ? "1 tile" : `${n} by ${n} tiles`;
const say = (text, ms = 5000) => { const s = $("#said"); s.textContent = text; s.hidden = false; clearTimeout(say.t); if (ms) say.t = setTimeout(() => { s.hidden = true; }, ms); };
const frameOf = (m) => ({ reach: Math.max(m.height * 1.28, m.wide * 2.1) * 1.06, look: m.height * 0.47 });

// ---- the grid
const cards = creatures.map((c) => {
  const canvas = el("canvas", { width: 300, height: 300 }), see = el("button", { className: "see", onclick: () => open(c) }, canvas, el("div", { className: "words" }, el("h2", { textContent: c.name }), el("small", { textContent: `Level ${c.level} · ${c.theme} · ${tiles(c.size)}` }))); see.setAttribute("aria-label", `Look at ${c.name}`);
  const tick = el("input", { type: "checkbox", checked: chosen.has(c.key), onchange: () => { tick.checked ? chosen.add(c.key) : chosen.delete(c.key); counted(); } }), card = el("article", { className: "card" }, see, el("div", { className: "row" }, ...verdicts(c), el("label", {}, tick, "In game")));
  return { c, card, canvas, tick, seen: false, over: false, start: Math.random() * 400 };
});
function verdicts(c) { return Object.entries(SAY).map(([value, text]) => { const b = el("button", { textContent: text, onclick: () => judge(c, { verdict: review[c.key]?.verdict === value ? null : value }) }); b.dataset.say = value; b.dataset.of = c.key; return b; }); }
async function judge(c, change) { review[c.key] = { ...review[c.key], ...change }; marked(); try { await post("/api/review", { key: c.key, ...review[c.key] }); } catch (e) { say(`Not saved: ${e.message}`); } }
function marked() {
  for (const b of document.querySelectorAll("[data-say]")) b.setAttribute("aria-pressed", review[b.dataset.of]?.verdict === b.dataset.say);
  for (const { c, card } of cards) card.className = `card ${review[c.key]?.verdict ?? ""}`;
}
function counted() { const add = [...chosen].filter((k) => !installed.includes(k)).length, out = installed.filter((k) => !chosen.has(k)).length; $("#picked").textContent = add || out ? [add && `${add} to add`, out && `${out} to take out`].filter(Boolean).join(", ") : `${installed.length} in the game`; $("#install").disabled = !add && !out; }
function filters() {
  const group = (at, key, values) => at.replaceChildren(...[null, ...values].map((v) => { const b = el("button", { textContent: v === null ? "All" : SAY[v] ?? v, onclick: () => { only[key] = v; filters(); show(); } }); b.setAttribute("aria-pressed", only[key] === v); return b; }));
  group($("#themes"), "theme", [...new Set(creatures.map((c) => c.theme))]); group($("#families"), "family", [...new Set(creatures.map((c) => c.family))]); group($("#verdicts"), "verdict", ["Not judged", ...Object.keys(SAY)]);
}
function show() {
  const word = $("#find").value.trim().toLowerCase(), by = $("#sort").value, order = { theme: () => 0, level: (a, b) => a.c.level - b.c.level, size: (a, b) => a.c.size - b.c.size || a.c.height - b.c.height, name: (a, b) => a.c.name.localeCompare(b.c.name) }[by];
  const list = cards.filter(({ c }) => (!only.theme || c.theme === only.theme) && (!only.family || c.family === only.family) && (!only.verdict || (review[c.key]?.verdict ?? "Not judged") === only.verdict) && (!word || `${c.name} ${c.theme} ${c.family} ${c.examine}`.toLowerCase().includes(word))).sort(order);
  $("#grid").replaceChildren(...list.map((x) => x.card)); if (!list.length) $("#grid").append(el("p", { className: "empty", textContent: "Nothing fits these filters. Choose All to see everything." })); $("#count").textContent = list.length === creatures.length ? `${creatures.length} creatures` : `${list.length} of ${creatures.length}`; shown = list;
}
let shown = cards; const watch = new IntersectionObserver((rows) => rows.forEach((r) => { const x = cards.find((k) => k.canvas === r.target); x.seen = r.isIntersecting; }), { rootMargin: "80px" });
for (const x of cards) { watch.observe(x.canvas); x.card.onmouseenter = () => { x.over = performance.now(); }; x.card.onmouseleave = () => { x.over = false; }; }

// ---- one creature, large
let current = null; const dialog = $("#one"), stage = $("canvas", dialog);
async function open(c) {
  const [m, b] = await Promise.all([mesh(c), build(c)]); current = { c, m, b, move: "idle", since: performance.now(), yaw: current?.yaw ?? 0.5, pitch: current?.pitch ?? 0.34, zoom: 1, turn: !current };
  const moves = c.anims.map((move) => { const k = el("button", { textContent: nameOf(move, c), onclick: () => play(move) }); k.dataset.move = move; return k; }), turn = el("button", { textContent: "Keep turning", onclick: () => { current.turn = !current.turn; turn.setAttribute("aria-pressed", current.turn); } }); turn.setAttribute("aria-pressed", current.turn); $(".moves", dialog).replaceChildren(...moves, turn);
  const rows = [["Level", c.level], ["Kind", c.family], ["Theme", c.theme], ["Takes up", tiles(c.size)], ["Fights with", { crush: "Crushing blows", slash: "Slashes", stab: "Stabs", magic: "Magic", ranged: "Arrows or stones" }[c.style]], ["Hitpoints", c.stats.hitpoints], ["Highest hit", c.stats.maxHit], ["NPC id", c.npc], ["Triangles", c.faces]];
  const note = el("textarea", { value: review[c.key]?.note ?? "", placeholder: "What should be different? I read these notes.", onchange: () => judge(c, { note: note.value }) }); note.setAttribute("aria-label", "Note");
  $(".side", dialog).replaceChildren(el("div", {}, el("h2", { textContent: c.name }), el("p", { className: "quote", textContent: c.examine })), el("dl", {}, ...rows.flatMap(([a, b]) => [el("dt", { textContent: a }), el("dd", { textContent: b })])), el("div", { className: "row" }, ...verdicts(c)), note, el("div", { className: "foot" }, el("button", { textContent: "Previous", onclick: () => step(-1) }), el("button", { textContent: "Next", onclick: () => step(1) }), el("button", { className: "close", textContent: "Close", onclick: () => dialog.close() })));
  marked(); play("idle"); if (!dialog.open) dialog.showModal();
}
function play(move) { current.move = move; current.since = performance.now(); for (const b of dialog.querySelectorAll("[data-move]")) b.setAttribute("aria-pressed", b.dataset.move === move); }
function step(d) { const i = shown.findIndex((x) => x.c === current.c); open(shown[(i + d + shown.length) % shown.length].c); }
dialog.onclose = () => { current = null; }; dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
stage.onpointerdown = (e) => { stage.setPointerCapture(e.pointerId); current.turn = false; }; stage.onpointermove = (e) => { if (!stage.hasPointerCapture(e.pointerId)) return; current.yaw += e.movementX * 0.01; current.pitch = Math.max(-0.15, Math.min(1.45, current.pitch + e.movementY * 0.008)); };
stage.addEventListener("wheel", (e) => { e.preventDefault(); current.zoom = Math.max(0.35, Math.min(3, current.zoom * Math.exp(e.deltaY * 0.001))); }, { passive: false });
addEventListener("keydown", (e) => { if (current && !/TEXTAREA|INPUT/.test(e.target.tagName)) { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); } });

// ---- drawing
let last = 0;
async function draw(now) {
  requestAnimationFrame(draw); if (now - last < 30) return; const dt = Math.min(100, now - last); last = now;
  if (current) {
    const { c, m, b, move } = current, a = b.anims[move]; let cycles = (now - current.since) / 20; if (!a.loop && cycles > lengthOf(a) + (move === "death" ? 90 : 40)) { current.since = now; cycles = 0; }
    if (current.turn) current.yaw += dt * 0.0006; const w = Math.round(stage.clientWidth * devicePixelRatio), h = Math.round(stage.clientHeight * devicePixelRatio); if (stage.width !== w || stage.height !== h) { stage.width = w; stage.height = h; }
    const f = frameOf(m); painter.draw(stage, m, pose(m, b, frameAt(a, cycles)), { yaw: current.yaw, pitch: current.pitch, reach: Math.max(f.reach, m.wide * 2.3 / (w / h)) * 1.2 * current.zoom, look: f.look }, Math.max(5, c.size * 2 + 5)); return;
  }
  for (const x of cards) {
    if (!x.seen || !x.card.isConnected) continue; if (!x.ready) { if (!x.asked) { x.asked = true; Promise.all([mesh(x.c), build(x.c)]).then((r) => { x.ready = r; }); } continue; }
    const [m, b] = x.ready, move = x.over ? "walk" : "idle", a = b.anims[move]; painter.draw(x.canvas, m, pose(m, b, frameAt(a, now / 20 + x.start)), { yaw: x.over ? 0.5 + (now - x.over) * 0.0012 : 0.5, pitch: 0.3, ...frameOf(m) });
  }
}
$("#find").oninput = show; $("#sort").onchange = show;
$("#install").onclick = async () => { $("#install").disabled = true; say("Putting them in the game…", 0); try { const r = await post("/api/install", { keys: [...chosen] }); installed.splice(0, installed.length, ...r.installed); say(r.message, 12000); } catch (e) { say(`That didn't work: ${e.message}`, 0); } counted(); };
filters(); show(); marked(); counted(); requestAnimationFrame(draw);
window.library = { open: (key) => open(creatures.find((c) => c.key === key)), play, creatures, painter, prepare, pose, frameAt, mesh, build, get current() { return current; } };

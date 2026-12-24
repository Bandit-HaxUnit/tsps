"use strict";
// Pictures from the running gallery: node shoot.cjs sheet OUT.png [creatures...] | node shoot.cjs faces OUT.png [creatures...] | node shoot.cjs page OUT.png [creature move]
const { spawn } = require("node:child_process"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const [mode, file, ...rest] = process.argv.slice(2), url = process.env.GALLERY ?? "http://localhost:4184/", dir = fs.mkdtempSync(path.join(os.tmpdir(), "gallery-"));
const env = { ...process.env }; delete env.DISPLAY;
const chrome = spawn("google-chrome", ["--headless=new", "--no-first-run", "--use-angle=swiftshader-webgl", "--enable-unsafe-swiftshader", "--window-size=1500,950", `--user-data-dir=${dir}`, "--remote-debugging-port=0", url], { env, stdio: ["ignore", "ignore", "pipe"] });
const stop = (code) => { chrome.kill(); setTimeout(() => { fs.rmSync(dir, { recursive: true, force: true }); process.exit(code); }, 400); }; setTimeout(() => { console.error("took too long"); stop(1); }, 50000);
const full = `(async (keys) => { const L = window.library, S = 640, big = document.createElement("canvas"), cell = document.createElement("canvas"); cell.width = cell.height = S; big.width = S * 3; big.height = S * keys.length; const pen = big.getContext("2d"); pen.fillStyle = "#565d45"; pen.fillRect(0, 0, big.width, big.height);
  for (const [r, k] of keys.entries()) { const c = L.creatures.find((x) => x.key === k), m = await L.mesh(c); for (const [i, yaw] of [.45, -.9, 3.5].entries()) { L.painter.draw(cell, m, m.rest, { yaw, pitch: .2, reach: Math.max(m.height * 1.12, m.wide * 1.9), look: m.height * .48 }); pen.drawImage(cell, i * S, r * S); } }
  return big.toDataURL("image/png"); })(${JSON.stringify(rest)})`;
const faces = `(async (keys) => { const L = window.library, S = 420, list = keys.length ? keys.map((k) => L.creatures.find((c) => c.key === k)) : L.creatures, big = document.createElement("canvas"), cell = document.createElement("canvas"), W = Math.min(4, list.length); cell.width = cell.height = S; big.width = S * W; big.height = S * Math.ceil(list.length / W); const pen = big.getContext("2d"); pen.fillStyle = "#4a5236"; pen.fillRect(0, 0, big.width, big.height);
  for (const [i, c] of list.entries()) { const m = await L.mesh(c); L.painter.draw(cell, m, m.rest, { yaw: .45, pitch: .12, reach: 34 + m.height * .3, at: c.head }); pen.drawImage(cell, i % W * S, Math.floor(i / W) * S); }
  return big.toDataURL("image/png"); })(${JSON.stringify(rest)})`;
const sheet = `(async (keys) => {
  const L = window.library, S = 210, list = keys.length ? keys.map((k) => L.creatures.find((c) => c.key === k)) : L.creatures, big = document.createElement("canvas"), cell = document.createElement("canvas"); cell.width = cell.height = S;
  const shots = (c) => [["idle", 0, .5, .28], ["idle", 0, 1.57, .1], ["idle", 0, 3.6, .28], ["idle", 0, .45, .12, 1], ["walk", .15, .9, .25], ["walk", .5, .5, .4], [c.attack, .36, 1.1, .25], [c.attack, .55, 1.1, .25], ["death", 1, .6, .55]];
  big.width = S * 9; big.height = S * list.length; const pen = big.getContext("2d"); pen.fillStyle = "#4a5236"; pen.fillRect(0, 0, big.width, big.height);
  for (const [r, c] of list.entries()) { const m = await L.mesh(c), b = await L.build(c); for (const [k, [move, t, yaw, pitch]] of shots(c).entries()) { const a = b.anims[move], n = a.frames.length; L.painter.draw(cell, m, L.pose(m, b, a.frames[Math.min(n - 1, Math.floor(t * n))]), { yaw, pitch, reach: k === 3 ? 34 + m.height * .28 : Math.max(m.height * 1.25, m.wide * 2.1), look: m.height * .47, ...(k === 3 ? { at: c.head } : {}) }, 3); pen.drawImage(cell, k * S, r * S); } pen.fillStyle = "#fff"; pen.font = "13px sans-serif"; pen.fillText(c.name + "  " + c.faces, 6, r * S + 15); }
  return big.toDataURL("image/png"); })(${JSON.stringify(rest)})`;
let text = ""; chrome.stderr.on("data", async (d) => {
  text += d; const at = /ws:\/\/([^/]+)\//.exec(text); if (!at || stop.on) return; stop.on = true;
  let page; for (let i = 0; i < 40 && !page; i++) { page = (await (await fetch(`http://${at[1]}/json`)).json()).find((p) => p.type === "page" && p.url.startsWith("http")); await new Promise((r) => setTimeout(r, 100)); }
  const ws = new WebSocket(page.webSocketDebuggerUrl), waits = new Map(); let id = 0; await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) waits.get(d.id)(d.result ?? d); else if (d.method === "Runtime.exceptionThrown") console.error("page:", d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); };
  const call = (method, params = {}) => new Promise((r) => { waits.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }), run = async (expression) => { const r = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "failed"); return r.result.value; };
  try {
    await call("Runtime.enable"); for (let i = 0; i < 100 && !(await run("!!window.library")); i++) await new Promise((r) => setTimeout(r, 100)); let data;
    if (["sheet", "faces", "full"].includes(mode)) data = (await run({ faces, full, sheet }[mode])).split(",")[1];
    else { if (rest[0]) await run(`library.open(${JSON.stringify(rest[0])}).then(() => ${rest[1] ? `library.play(${JSON.stringify(rest[1])})` : 0})`); await new Promise((r) => setTimeout(r, 1500)); data = (await call("Page.captureScreenshot", { format: "png" })).data; }
    fs.writeFileSync(file, Buffer.from(data, "base64")); console.log(file); stop(0);
  } catch (e) { console.error(e.message); stop(1); }
});

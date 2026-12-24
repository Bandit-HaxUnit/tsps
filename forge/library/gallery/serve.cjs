"use strict";
// The creature library in the browser: node forge/library/gallery/serve.cjs [port]     (this machine only)
const http = require("node:http"), fs = require("node:fs"), path = require("node:path"), Install = require("../install.cjs");
const port = Number(process.argv[2]) || 4184, out = path.join(__dirname, "../out"), REVIEW = path.join(__dirname, "../review.json"), TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json" };
const review = () => fs.existsSync(REVIEW) ? JSON.parse(fs.readFileSync(REVIEW, "utf8")) : {};
const body = (req) => new Promise((done, fail) => { let text = ""; req.on("data", (d) => { text += d; if (text.length > 1e6) req.destroy(); }); req.on("end", () => { try { done(JSON.parse(text)); } catch (e) { fail(e); } }); });
const actions = {
  "GET /api/library": () => { const built = Math.round(fs.statSync(path.join(out, "library.json")).mtimeMs); return { creatures: Install.library().map((c) => ({ ...c, built })), review: review(), installed: Install.installed() }; },
  "POST /api/review": async (req) => { const { key, verdict, note } = await body(req), all = review(); if (!Install.library().some((c) => c.key === key)) throw new Error("no such creature"); if (verdict || note) all[key] = { ...(verdict ? { verdict: String(verdict) } : {}), ...(note ? { note: String(note) } : {}) }; else delete all[key]; fs.writeFileSync(REVIEW, `${JSON.stringify(all, null, 1)}\n`); return { ok: true }; },
  "POST /api/install": async (req) => { const { keys } = await body(req), installed = Install.install(keys.map(String)); return { installed, message: `${installed.length} creatures are in the game files. The game server restarts by itself (about half a minute); then reload the game.` }; },
};
http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost"), send = (code, type, data) => { res.writeHead(code, { "content-type": type, "cache-control": "no-cache" }); res.end(data); };
  if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return send(403, "text/plain", "not from here");
  try {
    const action = actions[`${req.method} ${url.pathname}`]; if (action) return send(200, "application/json", JSON.stringify(await action(req)));
    const from = url.pathname.startsWith("/view/") ? out : __dirname, file = path.join(from, path.normalize(url.pathname === "/" ? "/index.html" : url.pathname));
    if (!file.startsWith(from + path.sep) || !TYPES[path.extname(file)] || !fs.existsSync(file)) return send(404, "text/plain", "not found"); send(200, TYPES[path.extname(file)], fs.readFileSync(file));
  } catch (error) { send(400, "application/json", JSON.stringify({ error: error.message })); }
}).listen(port, "127.0.0.1", () => console.log(`creature library: http://localhost:${port}`));

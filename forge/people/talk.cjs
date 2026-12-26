"use strict";
/** What the storytellers of the areas (SPEAKERS in Talk.People.js) say, and what the player asks them, as JSON { name: [who, words] }, for voice.py --area people --talk. */
const dir = "../../server/plugins/areas", Talk = require(`${dir}/people/Talk.People`), out = {}, up = (s) => s[0].toUpperCase() + s.slice(1);
/** What is done and not said stands between stars. */
const words = (text) => text.replace(/\*[^*]*\*|\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
for (const [area, keys] of Object.entries(Talk.SPEAKERS)) {
  const { TALK, DENY = {} } = require(`${dir}/${area}/People.${up(area)}`), { pages = (l) => [l] } = require(`${dir}/${area}/Shared.${up(area)}`);
  const say = (who, text) => { for (const [, page] of pages([who, text])) if (/[a-z]/i.test(words(page))) out[Talk.nameOf(who, page)] = [who, words(page)]; };
  for (const key of keys) {
    const them = TALK[key] ?? TALK[key.replace(/^[a-z]+_/, "")], [greets, topics] = Array.isArray(them) ? them : [them.greets, them.topics];
    // a greeting that depends on how far somebody is: every one of them
    for (const text of typeof greets === "function" ? [...String(greets).matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((q) => JSON.parse(`"${q[1]}"`)).filter((q) => / /.test(q)) : greets) say(key, text);
    for (const topic of topics) if (Array.isArray(topic)) { const [label, said, { deny } = {}] = topic, lines = deny ? [DENY[deny]?.[key.replace(/^[a-z]+_/, "")]].filter(Boolean) : said; if (!Array.isArray(lines) || !lines.length) continue; for (const who of Object.values(Talk.PLAYER)) say(who, label.replace(/\.\.\.$/, ".")); for (const text of lines) say(key, text); }
  }
}
process.stdout.write(JSON.stringify(out));

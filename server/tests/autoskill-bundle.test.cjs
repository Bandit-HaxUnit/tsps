// From server/: node --test tests/autoskill-bundle.test.cjs
// The Auto Skill package builds into one file the importer accepts, with its config readable
// without running it (tools/autoskill/build.mjs checks both and fails the build otherwise).
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const AdmZip = require('adm-zip');

const root = path.resolve(__dirname, '..', '..');

test('the bundle builds, stays small and loads as a plugin', () => {
  const out = execFileSync(process.execPath, [path.join(root, 'tools/autoskill/build.mjs')], { cwd: root, encoding: 'utf8' });
  const [, file] = /^(\S+\.zip):/m.exec(out);
  const zip = new AdmZip(path.join(root, file));
  assert.deepEqual(zip.getEntries().map((entry) => entry.entryName).sort(), ['AutoSkill.plugin.js', 'plugin.json']);
  const manifest = JSON.parse(zip.readAsText('plugin.json'));
  assert.equal(manifest.id, 'auto-skill');
  assert.equal(manifest.name, 'AutoSkill');
  const source = zip.readAsText('AutoSkill.plugin.js');
  assert.ok(Buffer.byteLength(source) < 600 * 1024);
  const loaded = path.join(fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'autoskill-')), 'AutoSkill.plugin.js');
  fs.writeFileSync(loaded, source);
  const plugin = require(loaded);
  assert.equal(plugin.name, manifest.name);
  assert.equal(typeof plugin.register, 'function');
  assert.equal(plugin.config['AutoSkill:enabled'].default, true);
});

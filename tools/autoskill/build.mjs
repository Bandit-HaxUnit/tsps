// Builds the Auto Skill plugin package: the one-file bundle the Plugin Hub installs, from
// server/plugins/tools/AutoSkill.entry.js and the units it requires.
//
//   node tools/autoskill/build.mjs            -> tools/autoskill/dist/auto-skill-<version>.zip
//   node tools/autoskill/build.mjs --dev      -> also installs it into server/plugins/imported/
//
// The importer takes exactly plugin.json and AutoSkill.plugin.js, each at most 1 MiB, and the
// Hub reads the plugin's `config` from the file without running it, so the bundle must keep
// `module.exports = { ... config: { literals } ... }` as a top-level statement. Both are checked.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const requireClient = createRequire(path.join(root, 'client/package.json'));
const requireServer = createRequire(path.join(root, 'server/package.json'));
const esbuild = requireClient('esbuild');
const { parse } = requireClient('acorn');
const AdmZip = requireServer('adm-zip');

const MANIFEST = {
  format: 1, id: 'auto-skill', name: 'AutoSkill', version: '0.1.0',
  description: 'Players pick a skilling activity and their character does it by itself: walking there, gathering and banking, with ordinary clicks. Whole-world travel needs the Travel plugin of TSPS.',
};
const MAX_BYTES = 1024 * 1024;
const WARN_BYTES = 600 * 1024;
const ENTRY = path.join(root, 'server/plugins/tools/AutoSkill.entry.js');

// The Plugin Hub's own reading of a plugin's config (tsps-plugins scripts/plugin-config.cjs):
// the last top-level `module.exports = { ... }` and its `config` property, literals only.
function staticConfig(source) {
  const program = parse(source, { ecmaVersion: 'latest', allowHashBang: true });
  let config;
  for (const statement of program.body) {
    const assignment = statement.type === 'ExpressionStatement' && statement.expression;
    const target = assignment?.left;
    if (assignment?.type !== 'AssignmentExpression' || target?.type !== 'MemberExpression' || target.object.name !== 'module'
      || target.property.name !== 'exports' || assignment.right.type !== 'ObjectExpression') continue;
    config = assignment.right.properties.findLast((property) => (property.key?.name ?? property.key?.value) === 'config')?.value;
  }
  const json = (node) => {
    if (node?.type === 'Literal') return node.value;
    if (node?.type === 'UnaryExpression' && node.operator === '-') return -json(node.argument);
    if (node?.type === 'ArrayExpression') return node.elements.map(json);
    if (node?.type === 'ObjectExpression') return Object.fromEntries(node.properties.map((p) => [p.key.name ?? p.key.value, json(p.value)]));
    throw new Error('config must be written as literals in the entry file');
  };
  if (!config) throw new Error('the bundle has no top-level module.exports = { config }');
  return json(config);
}

const result = await esbuild.build({
  entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs', target: 'node22', write: false,
  minify: false, legalComments: 'none', logLevel: 'warning',
  banner: { js: `// Auto Skill ${MANIFEST.version}. Built from the TSPS source (server/plugins/tools/AutoSkill.entry.js); edit that, not this file.` },
});
const source = result.outputFiles[0].text;
const bytes = Buffer.byteLength(source);
if (bytes > MAX_BYTES) throw new Error(`The bundle is ${bytes} bytes; the importer takes at most ${MAX_BYTES}.`);
if (bytes > WARN_BYTES) console.warn(`The bundle is ${bytes} bytes, over the ${WARN_BYTES} it should stay under.`);
const config = staticConfig(source);
if (!Object.keys(config).length) throw new Error('the bundle declares no config');

const zip = new AdmZip();
zip.addFile('plugin.json', Buffer.from(`${JSON.stringify(MANIFEST, null, 4)}\n`));
zip.addFile(`${MANIFEST.name}.plugin.js`, Buffer.from(source));
const packed = zip.toBuffer();
requireServer(path.join(root, 'server/plugins/tools/worldadmin/PluginZip.WorldAdmin.js')).readPluginZip(packed);

const dist = path.join(root, 'tools/autoskill/dist');
fs.mkdirSync(dist, { recursive: true });
const file = path.join(dist, `${MANIFEST.id}-${MANIFEST.version}.zip`);
fs.writeFileSync(file, packed);
console.log(`${path.relative(root, file)}: bundle ${bytes} bytes, zip ${packed.length} bytes, config ${Object.keys(config).join(', ')}`);

if (process.argv.includes('--dev')) {
  const installed = path.join(root, 'server/plugins/imported', MANIFEST.id);
  fs.mkdirSync(installed, { recursive: true });
  fs.writeFileSync(path.join(installed, 'plugin.json'), JSON.stringify(MANIFEST));
  fs.writeFileSync(path.join(installed, `${MANIFEST.name}.plugin.js`), source);
  console.log(`installed into ${path.relative(root, installed)} (restart the server)`);
}

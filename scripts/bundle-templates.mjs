import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { digest, validatePath } from '../src/utils/templateSource.js';

// Capture staged Git trees. Sibling changes and the generated bundles themselves
// cannot affect a template's revision, so a single commit can contain both.
const cwd = new URL('../', import.meta.url);
const git = (...args) => execFileSync('git', args, { cwd });

function snapshot(alias) {
  const name = 'bookpub-' + alias;
  const folder = 'templates/' + name + '/';
  const revision = git('write-tree', '--prefix=' + folder).toString().trim();
  const read = (file) => {
    validatePath(file);
    const entry = git('ls-tree', '-z', revision, '--', ':(literal)' + file).toString();
    if (!entry.startsWith('100644 blob ')) {
      throw new Error('Stage a regular, non-executable file at ' + folder + file);
    }
    const raw = git('show', revision + ':' + file);
    const text = raw.toString('utf8');
    if (!Buffer.from(text).equals(raw) || text.includes('\0')) {
      throw new Error('Expected UTF-8 text in ' + folder + file);
    }
    return text;
  };
  const paths = read('.bookpub-files').trim().split(/\r?\n/).sort();
  if (new Set(paths).size !== paths.length) throw new Error('Duplicate export path in ' + folder);
  const files = Object.fromEntries(paths.map((file) => [file, read(file)]));
  if (JSON.parse(files['package.json']).name !== name) throw new Error('Template identity mismatch.');
  return { name, revision, sha256: digest(files), files };
}

const bundles = ['ai', 'simple'].map((alias) => [alias, snapshot(alias)]);
for (const [alias, bundle] of bundles) {
  const target = new URL('../src/templates/' + alias + '.json', import.meta.url);
  writeFileSync(target, JSON.stringify(bundle, null, 2) + '\n');
  console.log(bundle.name, bundle.revision, Object.keys(bundle.files).length, 'files', bundle.sha256);
}

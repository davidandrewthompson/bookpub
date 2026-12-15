import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { digest, validatePath } from '../src/utils/templateSource.js';

// Read an approved commit, never the working tree or the remote's current tip.
const [alias, repo, revision] = process.argv.slice(2);
if (!['ai', 'simple'].includes(alias) || !repo || !/^[a-f0-9]{40}$/.test(revision)) {
  throw new Error('Usage: node scripts/bundle-template.mjs <ai|simple> <local-repo> <full-commit>');
}
const git = (...args) => execFileSync('git', args, { cwd: repo });
if (
  git('rev-parse', '--verify', revision + '^{commit}')
    .toString()
    .trim() !== revision
) {
  throw new Error('Expected an exact template commit.');
}
const read = (name) => {
  validatePath(name);
  if (
    !git('ls-tree', '-z', revision, '--', ':(literal)' + name)
      .toString()
      .startsWith('100644 blob ')
  ) {
    throw new Error('Expected a non-executable regular file at ' + name);
  }
  const raw = git('show', revision + ':' + name);
  const text = raw.toString('utf8');
  if (!Buffer.from(text).equals(raw) || text.includes('\0'))
    throw new Error('Expected UTF-8 text in ' + name);
  return text;
};
const paths = read('.bookpub-files').trim().split(/\r?\n/).sort();
if (new Set(paths).size !== paths.length) throw new Error('Duplicate export path.');
const files = Object.fromEntries(paths.map((file) => [file, read(file)]));
const name = 'bookpub-' + alias;
if (JSON.parse(files['package.json']).name !== name) throw new Error('Template identity mismatch.');
const snapshot = { name, revision, sha256: digest(files), files };
const target = new URL('../src/templates/' + alias + '.json', import.meta.url);
writeFileSync(target, JSON.stringify(snapshot, null, 2) + '\n');
console.log(name, revision, paths.length, 'files', snapshot.sha256);

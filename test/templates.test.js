import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { templateSource } from '../src/utils/templateSource.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const update = 'Stage the template edits and run pnpm templates:sync.';

for (const alias of ['ai', 'simple']) {
  test('the ' + alias + ' bundle matches its project and export list', () => {
    const { name, revision, files } = templateSource(alias);
    const folder = 'templates/' + name + '/';
    const dir = join(root, folder);
    const paths = readFileSync(join(dir, '.bookpub-files'), 'utf8').trim().split(/\r?\n/);
    assert.deepEqual([...files.keys()], paths, folder + '.bookpub-files must be sorted. ' + update);
    for (const [file, { data }] of files) {
      const path = join(dir, file);
      assert.ok(lstatSync(path).isFile() && realpathSync(path) === path, 'Expected a regular file at ' + path);
      assert.ok(readFileSync(path).equals(data), folder + file + ' differs from the bundle. ' + update);
    }
    // A source archive has the same content checks but no Git index.
    if (existsSync(join(root, '.git'))) {
      const tree = execFileSync('git', ['write-tree', '--prefix=' + folder], { cwd: root });
      assert.equal(revision, tree.toString().trim(), folder + ' has a new tree. ' + update);
    }
  });
}

test('standalone projects share the same preview and ignore rules', () => {
  for (const file of ['dev/preview.html', '.gitignore']) {
    const content = (alias) => readFileSync(join(root, 'templates', 'bookpub-' + alias, file), 'utf8');
    assert.equal(content('ai'), content('simple'), file);
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { load } from 'js-yaml';
import { configure } from '../src/utils/personalize.js';
import { materialize } from '../src/commands/new.js';

test('only explicit metadata changes, with book and software versions separate', () => {
  const bytes = Buffer.from(
    'global:\n  meta:\n    title: Old # keep\n    author: Ada\n    edition: proof\n    version: "01"\n'
  );
  const options = configure(bytes);
  assert.equal(options.update({ author: '  ' }), bytes);
  const text = options.update({ title: 'A: 雨', version: '02', author: '', edition: 'ignored' }).toString();
  assert.match(text, /# keep/);
  assert.deepEqual(load(text).global.meta, {
    title: 'A: 雨',
    author: 'Ada',
    edition: 'proof',
    version: '02',
  });
});
test('editing an anchor cannot mutate an unrelated alias', () => {
  const doc = configure(Buffer.from('global:\n  meta:\n    title: &title Old\ncopy: *title\n'));
  assert.throws(() => doc.update({ title: 'New' }), /shared/);
});
test('partial writes roll back and existing directories survive collisions', (t) => {
  const dir = fs.mkdtempSync(join(tmpdir(), 'bookpub-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const dest = join(dir, 'dest');
  const first = ['a/b', { data: Buffer.from('original') }];
  for (const name of ['a/b', '../outside', 'a/../../outside', 'C:/temp', 'a\\b']) {
    assert.throws(() => materialize(dest, [first, [name, { data: Buffer.from('late') }]]));
    assert.deepEqual(fs.readdirSync(dir), []);
  }
  materialize(dest, [first]);
  assert.throws(() => materialize(dest, [['file', { data: Buffer.from('other') }]]));
  assert.equal(fs.readFileSync(join(dest, 'a/b'), 'utf8'), 'original');
  assert.deepEqual(fs.readdirSync(dest), ['a']);
});

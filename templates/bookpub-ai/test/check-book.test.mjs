import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, rmSync, writeFileSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const tool = fileURLToPath(new URL('../tools/check-book.mjs', import.meta.url));
const body = "<%- include('./bodymatter/platform.md.ejs') %>";
const other = body.replace('platform', 'timetable');
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'book-check-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const root = join(cwd, 'manuscript');
  cpSync(new URL('../manuscript', import.meta.url), root, { recursive: true });
  return {
    root,
    write: (value, name = 'contents.md.ejs') => writeFileSync(join(root, name), value),
    check: (status, expected) => {
      const result = spawnSync(process.execPath, [tool], { cwd, encoding: 'utf8' });
      const log = result.stdout + result.stderr;
      assert.equal(result.status, status, log);
      assert.match(log, expected);
      assert.ok(!existsSync(join(cwd, 'unexpected')));
    },
  };
}
test('order and multiplicity are visible', (t) => {
  const { write, check } = fixture(t);
  check(0, /platform, timetable/);
  write(other + '\n\n' + body);
  check(0, /timetable, platform/);
  write(body + '\n\n' + body);
  check(1, /platform, platform/);
});
test('reject missing, adjacent, unsafe and malformed entries', (t) => {
  const { write, check } = fixture(t);
  for (const bad of [
    '../outside',
    '/absolute',
    './bodymatter/../../outside',
    './bodymatter/3',
    './bodymatter/BAD',
    './bodymatter/missing',
  ]) {
    write("<%- include('" + bad + ".md.ejs') %>");
    check(1, /contents.md.ejs:1/);
  }
  write(body + '\n' + other);
  check(1, /blank line/);
  write('prose');
  check(1, /literal/);
});
test('a second ID outside the selection is detected', (t) => {
  const { root, write, check } = fixture(t);
  mkdirSync(join(root, 'scenes'));
  write('# Alternative', 'scenes/platform.md.ejs');
  check(1, /duplicate ID/);
});
test('unsupported expressions and scenes are never executed', (t) => {
  const { write, check } = fixture(t);
  write('<%- include(variable) %>');
  check(2, /incomplete/);
  write('<% if (meta.flag) { %>\n' + body + '\n<% } %>');
  check(2, /incomplete/);
  write(body);
  write("<% process.getBuiltinModule('fs').writeFileSync('unexpected','') %>", 'bodymatter/platform.md.ejs');
  check(2, /nested/);
  write("<%- include('./scenes/nested.md.ejs') %>", 'bodymatter/platform.md.ejs');
  check(2, /nested/);
  write(body + '\n\n' + body);
  check(1, /duplicate/);
});
test('shell must select the list once', (t) => {
  const { write, check } = fixture(t);
  write('No order', 'index.md.ejs');
  check(1, /one literal/);
  write("<%- include('./contents.md.ejs') %>\n".repeat(2), 'index.md.ejs');
  check(1, /repeated/);
});
test('directory links are not followed', { skip: process.platform === 'win32' }, (t) => {
  const { root, check } = fixture(t);
  symlinkSync('bodymatter', join(root, 'scenes'), 'dir');
  check(1, /link/);
});

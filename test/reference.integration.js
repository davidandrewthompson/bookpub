import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { unzipSync, strFromU8 } from 'fflate';
import { createHash } from 'node:crypto';

const cli = fileURLToPath(new URL('../bin/bookpub.js', import.meta.url));
function temp(t) {
  const root = fs.mkdtempSync(join(tmpdir(), 'bookpub-suite-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}
function run(cwd, ...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8', timeout: 60000 });
  assert.equal(result.status, 0, result.stdout + result.stderr);
}
function project(t, template) {
  const cwd = temp(t);
  run(cwd, 'new', 'project', '--template', template);
  return join(cwd, 'project');
}
function proof(cwd) {
  run(cwd, 'build');
  return fs.readFileSync(join(cwd, 'build/html/index.html'), 'utf8');
}

test('two creators race for one project, with one winner only', async (t) => {
  const cwd = temp(t);
  const status = await Promise.all(
    ['simple', 'ai'].map(async (name) => {
      const child = spawn(process.execPath, [cli, 'new', 'dest', '--template', name], {
        cwd,
        stdio: 'ignore',
      });
      return (await once(child, 'exit'))[0];
    })
  );
  assert.deepEqual(status.sort(), [0, 1]);
  assert.deepEqual(fs.readdirSync(cwd), ['dest']);
  const pkg = JSON.parse(fs.readFileSync(join(cwd, 'dest/package.json')));
  assert.equal(fs.existsSync(join(cwd, 'dest/AGENTS.md')), pkg.bookpubTemplate.name === 'bookpub-ai');
});

for (const name of ['simple', 'ai']) {
  test('generated ' + name + ' matches the complete distribution and renders HTML', (t) => {
    const cwd = project(t, name);
    const { files, revision } = JSON.parse(
      fs.readFileSync(new URL('../src/templates/' + name + '.json', import.meta.url))
    );
    function walk(dir) {
      return fs
        .readdirSync(dir, { withFileTypes: true })
        .flatMap((entry) =>
          entry.isDirectory() ? walk(join(dir, entry.name)).map((f) => entry.name + '/' + f) : [entry.name]
        );
    }
    assert.deepEqual(walk(cwd).sort(), Object.keys(files).sort());
    for (const [path, expected] of Object.entries(files)) {
      const actual = fs.readFileSync(join(cwd, path), 'utf8');
      if (path === 'package.json' || path === 'package-lock.json') {
        const pkg = JSON.parse(actual);
        const source = JSON.parse(expected);
        if (path === 'package.json') {
          assert.equal(pkg.bookpubTemplate.revision, revision);
          delete pkg.bookpubTemplate;
        } else if (source.packages?.['']) source.packages[''].name = 'project';
        source.name = 'project';
        assert.deepEqual(pkg, source);
      } else assert.equal(actual, expected, path);
    }
    const html = proof(cwd);
    assert.match(html, /^<!DOCTYPE html>/i);
    assert.match(html, /themes\/css\/styles.html.css/);
    assert.ok(fs.statSync(join(cwd, 'build/html/themes/css/styles.html.css')).size > 0);
    assert.doesNotMatch(html, /DEMO-|&lt;!DOCTYPE|<%/);
    assert.equal((html.match(/<h1\b/g) || []).length, name === 'ai' ? 2 : 1);
  });
}

test('one edited include sequence controls HTML and the EPUB spine even without editorial material', (t) => {
  const cwd = project(t, 'ai');
  const manuscript = join(cwd, 'manuscript');
  const before = proof(cwd);
  fs.appendFileSync(join(cwd, 'development/notes.md'), '\nPRIVATE-FIXTURE\n');
  assert.equal(proof(cwd), before);
  for (const path of ['development', 'editorial', 'tools', 'AGENTS.md', 'ARCHITECTURE.md']) {
    fs.rmSync(join(cwd, path), { recursive: true });
  }
  fs.writeFileSync(join(manuscript, 'bodymatter/unplaced.md.ejs'), '# PRIVATE-FIXTURE\n');
  assert.equal(proof(cwd), before);
  const order = join(manuscript, 'contents.md.ejs');
  const lines = fs.readFileSync(order, 'utf8').trim().split('\n\n').reverse();
  fs.writeFileSync(join(manuscript, 'bodymatter/extra.md.ejs'), '# Interlude\n\nA short pause.\n');
  lines.splice(1, 0, "<%- include('./bodymatter/extra.md.ejs') %>");
  fs.writeFileSync(order, lines.join('\n\n') + '\n');
  assert.match(proof(cwd), /Room on the card[\s\S]*Interlude[\s\S]*What the hands held/);
  run(cwd, 'build', 'epub');
  const zip = unzipSync(fs.readFileSync(join(cwd, 'build/epub/book.epub')));
  for (const [name, bytes] of Object.entries(zip))
    assert.doesNotMatch(strFromU8(bytes), /PRIVATE-FIXTURE|DEMO-/, name);
  assert.match(
    strFromU8(zip['EPUB/nav.xhtml']),
    /Room on the card[\s\S]*Interlude[\s\S]*What the hands held/
  );
  for (const [index, heading] of ['Room on the card', 'Interlude', 'What the hands held'].entries()) {
    assert.ok(strFromU8(zip['EPUB/text/ch00' + (index + 1) + '.xhtml']).includes(heading));
  }
});

test('template-local check is read-only and the demonstration cites exact revisions', (t) => {
  const cwd = project(t, 'ai');
  const read = (file) => fs.readFileSync(join(cwd, file), 'utf8');
  const before = read('manuscript/contents.md.ejs');
  const r = spawnSync(process.execPath, ['tools/check-book.mjs'], { cwd, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /platform, timetable/);
  assert.equal(read('manuscript/contents.md.ejs'), before);
  for (const [part, record] of [
    ['platform', 'development/state.md'],
    ['timetable', 'editorial/decisions.md'],
  ]) {
    const hash = createHash('sha256')
      .update(read('manuscript/bodymatter/' + part + '.md.ejs'))
      .digest('hex');
    assert.ok(read(record).includes(hash));
  }
});

test('custom EJS selects only the named edition and the starter reports incomplete coverage', (t) => {
  const cwd = project(t, 'ai');
  const manuscript = join(cwd, 'manuscript');
  const config = join(cwd, 'book.config.yml');
  fs.writeFileSync(join(manuscript, 'old.md.ejs'), '# Earlier edition\n\nOnly in the archive.\n');
  fs.writeFileSync(
    join(manuscript, 'index.md.ejs'),
    [
      "<% if (meta.edition === 'current') { %>",
      "<%- include('./contents.md.ejs') %>",
      "<% } else if (meta.edition === 'earlier') { %>",
      "<%- include('./old.md.ejs') %>",
      "<% } else { throw new Error('Unknown edition') } %>",
    ].join('\n')
  );
  fs.writeFileSync(
    config,
    fs.readFileSync(config, 'utf8').replace('    language: en', '    language: en\n    edition: current') +
      '\n  earlier:\n    meta: { edition: earlier }\n    stages: [{name: ejs}, {name: markdown}, {name: writeHtml}]\n'
  );
  const html = proof(cwd);
  assert.match(html, /Room on the card/);
  assert.doesNotMatch(html, /Only in the archive/);
  run(cwd, 'build', 'earlier');
  const earlier = fs.readFileSync(join(cwd, 'build/earlier/index.html'), 'utf8');
  assert.match(earlier, /Only in the archive/);
  assert.doesNotMatch(earlier, /Room on the card/);
  const check = spawnSync(process.execPath, ['tools/check-book.mjs'], { cwd, encoding: 'utf8' });
  assert.equal(check.status, 2, check.stderr);
});

test('all includes a declared empty EPUB mapping in a project without PDF', (t) => {
  const cwd = project(t, 'simple');
  const config = join(cwd, 'book.config.yml');
  fs.writeFileSync(config, fs.readFileSync(config, 'utf8').split('\n  pdf:')[0] + '\n');
  run(cwd, 'build', 'all');
  assert.ok(fs.statSync(join(cwd, 'build/html/index.html')).size);
  assert.equal(JSON.parse(fs.readFileSync(join(cwd, 'build/epub/epubcheck.json'))).passed, true);
  assert.ok(!fs.existsSync(join(cwd, 'build/pdf')));
});

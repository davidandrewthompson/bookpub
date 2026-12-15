import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import YAML from 'yaml';

const bin = fileURLToPath(new URL('../bin/', import.meta.url));
const version = JSON.parse(fs.readFileSync(join(bin, '../package.json'))).version;
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
function sandbox(t) {
  const dir = fs.mkdtempSync(join(tmpdir(), 'BookPub new '));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
function cli(cwd, args, alias = false) {
  const command = alias ? ['create-bookpub-project.js'] : ['bookpub.js', 'new'];
  const result = spawnSync(process.execPath, [join(bin, command[0]), ...command.slice(1), ...args], {
    cwd,
    encoding: 'utf8',
    timeout: 15000,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  assert.ifError(result.error);
  return { code: result.status, output: result.stdout + result.stderr };
}
const config = `# This setting belongs to the template.
global:
  meta:
    title: "A: 雨" # retain me
    language: en
    edition: custom
    version: '01'
  stages:
    - name: custom
      config: { keep: true, replace: 0 }
buildPipelines:
  html:
    meta: { title: Override }
    stages:
      - name: custom
        config: { replace: 1 }
`;

function fixture(dir, overrides = {}) {
  const source = join(dir, 'custom source');
  fs.mkdirSync(source);
  const files = {
    'book.config.yml': config,
    'package.json': JSON.stringify({
      name: 'old',
      type: 'module',
      version: '3.1.0',
      scripts: { postinstall: 'node make-marker.js' },
      dependencies: { bookpub: '1.2.3' },
    }),
    'package-lock.json': '{"name":"old","packages":{"":{"name":"old"}}}',
    '.gitignore': 'build/\n',
    '.editorconfig': 'root=true',
    '.env': 'ignore',
    'node_modules/local/cache': 'ignore',
    '.bookpub/cache': 'ignore',
    'build/index.html': 'ignore',
    '.npmrc': 'ignore',
    '.vscode/settings.json': 'ignore',
    '.cache/data': 'ignore',
    'make-marker.js': 'throw new Error("never run on copy")',
    'manuscript/index.md.ejs': '<% throw new Error("never render on copy") %>',
    'stages/custom/index.js': `import fs from 'node:fs';
export function run(m,{globalConfig,stageConfig}) {
  fs.writeFileSync('build/html/index.html', JSON.stringify([globalConfig.meta, stageConfig.config]));
  return m;
}`,
    ...overrides,
  };
  for (const [name, content] of Object.entries(files)) {
    if (content === null) continue;
    const f = join(source, name);
    fs.mkdirSync(join(f, '..'), { recursive: true });
    fs.writeFileSync(f, content);
  }
  git(source, 'init', '-q');
  git(source, 'add', '-f', '.');
  git(source, '-c', 'user.name=Tester', '-c', 'user.email=test@example.org', 'commit', '-qm', 'Fixture');
  return { url: pathToFileURL(source).href, source, rev: git(source, 'rev-parse', 'HEAD') };
}

for (const [selector, alias] of [
  [undefined, false],
  ['ai', true],
  ['simple', false],
  ['simple', true],
]) {
  test((alias ? 'alias ' : 'new ') + (selector ?? 'default') + ' creates a standalone project', (t) => {
    const dir = sandbox(t);
    const args = ['My Report', ...(selector ? ['--template', selector] : [])];
    const result = cli(dir, args, alias);
    assert.equal(result.code, 0, result.output);
    const project = join(dir, args[0]);
    const pkg = JSON.parse(fs.readFileSync(join(project, 'package.json')));
    assert.equal(pkg.name, 'my-report');
    assert.equal(pkg.private, true);
    assert.equal(pkg.bookpubTemplate.name, 'bookpub-' + (selector ?? 'ai'));
    assert.match(pkg.bookpubTemplate.revision, /^[0-9a-f]{40}$/);
    assert.equal(pkg.bookpubTemplate.creatorVersion, version);
    assert.ok(result.output.includes(pkg.bookpubTemplate.revision));
    assert.match(
      pkg.dependencies.bookpub,
      /^git\+https:\/\/github\.com\/davidandrewthompson\/bookpub\.git#[a-f0-9]{40}$/
    );
    for (const p of ['.gitignore', 'book.config.yml', 'dev/preview.html', 'manuscript/index.md.ejs']) {
      assert.ok(fs.existsSync(join(project, p)), p);
    }
    for (const p of ['.git', 'node_modules', '.bookpub', 'build', 'bin'])
      assert.ok(!fs.existsSync(join(project, p)), p);
    for (const p of [
      'manuscript/contents.md.ejs',
      'tools/check-book.mjs',
      'AGENTS.md',
      'development',
      'editorial',
    ]) {
      assert.equal(fs.existsSync(join(project, p)), selector !== 'simple', p);
    }
    const again = cli(dir, args, alias);
    assert.notEqual(again.code, 0);
    assert.equal(JSON.parse(fs.readFileSync(join(project, 'package.json'))).name, 'my-report');
  });
}

test('Git keeps YAML, package pins, dotfiles and local stage precedence but excludes clone state', (t) => {
  const dir = sandbox(t);
  const { url, rev } = fixture(dir);
  const r = cli(dir, ['local', '--template', url], true);
  assert.equal(r.code, 0, r.output);
  assert.ok(r.output.includes(rev));
  assert.ok(!r.output.includes(url));
  const dest = join(dir, 'local');
  const read = (name) => fs.readFileSync(join(dest, name), 'utf8');
  assert.equal(read('book.config.yml'), config);
  assert.equal(read('.gitignore'), 'build/\n');
  assert.equal(read('.editorconfig'), 'root=true');
  const pkg = JSON.parse(read('package.json'));
  assert.deepEqual(pkg, {
    name: 'local',
    type: 'module',
    version: '3.1.0',
    scripts: { postinstall: 'node make-marker.js' },
    dependencies: { bookpub: '1.2.3' },
  });
  assert.equal(JSON.parse(read('package-lock.json')).packages[''].name, 'local');
  for (const name of [
    '.git',
    '.bookpub',
    'node_modules',
    '.npmrc',
    'build',
    '.env',
    '.cache',
    '.vscode/settings.json',
  ]) {
    assert.ok(!fs.existsSync(join(dest, name)), name);
  }
  execFileSync(process.execPath, [join(bin, 'bookpub.js'), 'build', 'all'], { cwd: dest });
  const [meta, settings] = JSON.parse(read('build/html/index.html'));
  assert.deepEqual(meta, { ...YAML.parse(config).global.meta, title: 'Override' });
  assert.deepEqual(settings, { keep: true, replace: 1 });
  assert.ok(!fs.existsSync(join(dest, 'build/epub')));
});
test('a custom source without a package can use an installed CLI', (t) => {
  const dir = sandbox(t);
  const { url } = fixture(dir, { 'package.json': null, 'package-lock.json': null });
  const r = cli(dir, ['local', '--template', url]);
  assert.equal(r.code, 0, r.output);
  assert.ok(!fs.existsSync(join(dir, 'local/package.json')));
});
for (const invalid of [null, 'global: [', 'global: {}', 'global: { meta: false }']) {
  test('incompatible Git config fails before creating the project ' + invalid, (t) => {
    const dir = sandbox(t);
    const { url } = fixture(dir, { 'book.config.yml': invalid });
    const r = cli(dir, ['bad', '--template', url]);
    assert.notEqual(r.code, 0);
    assert.match(r.output, /book\.config\.yml|global\.meta/);
    assert.deepEqual(fs.readdirSync(dir), ['custom source']);
  });
}
test('a Git symlink never becomes a project input', { skip: process.platform === 'win32' }, (t) => {
  const dir = sandbox(t);
  const { source, url } = fixture(dir);
  fs.symlinkSync('../outside', join(source, 'link'));
  git(source, 'add', 'link');
  git(source, '-c', 'user.name=Tester', '-c', 'user.email=test@example.org', 'commit', '-qm', 'Link');
  const r = cli(dir, ['bad', '--template', url]);
  assert.notEqual(r.code, 0);
  assert.match(r.output, /link/i);
  assert.deepEqual(fs.readdirSync(dir), ['custom source']);
});
test('unknown, unreachable, credentialed and preexisting selections fail without fallback', (t) => {
  const dir = sandbox(t);
  fs.mkdirSync(join(dir, 'existing'));
  fs.writeFileSync(join(dir, 'kept'), 'keep');
  for (const args of [
    ['x', '--template', 'wrong'],
    ['x', '--template', pathToFileURL(join(dir, 'absent')).href],
    ['x', '--template', 'https://unused:private-marker@example.invalid/a.git'],
    ['existing'],
    ['kept'],
  ]) {
    const r = cli(dir, args);
    assert.notEqual(r.code, 0, r.output);
    assert.doesNotMatch(r.output, /private-marker/);
    assert.deepEqual(fs.readdirSync(dir), ['existing', 'kept']);
    assert.deepEqual(fs.readdirSync(join(dir, 'existing')), []);
    assert.equal(fs.readFileSync(join(dir, 'kept'), 'utf8'), 'keep');
  }
});

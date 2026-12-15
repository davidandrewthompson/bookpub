import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const excluded =
  /^(?:\.git|\.gitmodules|\.svn|\.hg|node_modules|build|\.bookpub|\.cache|\.pnpm-store|\.npm|\.npmrc|\.yarnrc(?:\.yml)?|\.netrc|\.env(?:\..*)?|\.ssh|\.aws|\.gnupg|\.DS_Store|\.idea|\.history|\.venv|__pycache__|.*\.(?:pem|key|p12|pfx|local|code-workspace)|id_rsa|id_ed25519|credentials\.json|secrets?(?:\..*)?)$/i;

export function validatePath(name) {
  const parts = name.split('/');
  if (
    /[\\:\x00-\x1f\x7f\ufffd]/.test(name) ||
    parts.some((p) => !p || /[. ]$/.test(p) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(p))
  ) {
    throw new Error('Unsafe path in template.');
  }
  return parts;
}

function included(name) {
  const parts = validatePath(name);
  return (
    !parts.some((p) => excluded.test(p)) &&
    !/(^|\/)(\.vscode\/settings\.json|\.claude\/settings\.local\.json)$/i.test(name)
  );
}

// The payload is generated from a reviewed, sorted Git inventory. Text snapshots
// keep package managers from filtering nested manifests, lockfiles and dotfiles.
export function digest(files) {
  return createHash('sha256').update(JSON.stringify(files)).digest('hex');
}

function bundled(alias) {
  const url = new URL('../templates/' + alias + '.json', import.meta.url);
  try {
    const { name, revision, sha256, files } = JSON.parse(readFileSync(url, 'utf8'));
    if (
      name !== 'bookpub-' + alias ||
      !/^[0-9a-f]{40}$/.test(revision) ||
      digest(files) !== sha256 ||
      !files['package.json'] ||
      !files['manuscript/index.md.ejs']
    ) {
      throw new Error();
    }
    const entries = Object.entries(files).map(([file, text]) => {
      if (!included(file) || typeof text !== 'string') throw new Error();
      return [file, { data: Buffer.from(text), mode: 0o644 }];
    });
    return { name, revision, official: true, files: new Map(entries) };
  } catch {
    throw new Error('Missing or invalid bundled template bookpub-' + alias + '. Reinstall this CLI.');
  }
}

function gitURL(source) {
  if (/[\x00-\x1f\x7f]/.test(source)) return false;
  if (/^git@[\w.-]+:[\w./-]+$/.test(source)) return true;
  try {
    const u = new URL(source);
    return (
      ['https:', 'http:', 'ssh:', 'git:', 'file:'].includes(u.protocol) &&
      !u.password &&
      (!u.username || u.protocol === 'ssh:') &&
      !u.search &&
      !u.hash &&
      (u.protocol !== 'file:' || !u.hostname)
    );
  } catch {
    return false;
  }
}

function git(args, cwd) {
  try {
    return execFileSync('git', ['-c', 'protocol.ext.allow=never', ...args], {
      cwd,
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: Infinity,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
  } catch (err) {
    if (err.code === 'ENOENT') throw new Error('Git is required for custom templates.');
    throw new Error('Cannot read Git template. Check the URL, access and default branch.');
  }
}

// Read tracked blobs directly. Neither checkout filters, submodules nor hooks
// get to run, and no clone metadata enters the generated project.
function fromGit(url) {
  const temp = mkdtempSync(path.join(tmpdir(), 'bookpub-'));
  const repo = path.join(temp, 'source.git');
  try {
    git(
      [
        'clone',
        '--bare',
        '--no-local',
        '--depth=1',
        '--no-tags',
        '--single-branch',
        '--template=',
        '--',
        url,
        repo,
      ],
      temp
    );
    const revision = git(['rev-parse', '--verify', 'HEAD^{commit}'], repo).toString().trim();
    const records = git(['ls-tree', '-rz', revision], repo).toString().split('\0');
    const files = new Map();
    for (const record of records) {
      if (!record) continue;
      const tab = record.indexOf('\t');
      const header = record.slice(0, tab);
      const file = record.slice(tab + 1);
      if (!included(file)) continue;
      const [mode, type, sha] = header.split(' ');
      if (type !== 'blob' || !['100644', '100755'].includes(mode)) {
        throw new Error('Unsupported link or submodule in Git template. Supply regular files.');
      }
      files.set(file, {
        data: git(['cat-file', 'blob', sha], repo),
        mode: mode === '100755' ? 0o755 : 0o644,
      });
    }
    return { name: 'Git template', revision, files };
  } finally {
    rmSync(temp, { force: true, recursive: true });
  }
}

export function templateSource(selector) {
  if (selector === 'ai' || selector === 'simple') return bundled(selector);
  if (gitURL(selector)) return fromGit(selector);
  throw new Error('Unknown template. Choose ai, simple or a Git URL without embedded credentials.');
}

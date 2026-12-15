import { createHash } from 'node:crypto';
import YAML from 'yaml';
import { load } from 'js-yaml';
import { isDeepStrictEqual } from 'node:util';

const questions = {
  title: 'Book title',
  subtitle: 'Subtitle',
  author: 'Author',
  description: 'Description',
  version: 'Book version',
};

export function configure(data) {
  if (!data) throw new Error('The template must include book.config.yml.');
  const raw = data.toString();
  const doc = YAML.parseDocument(raw);
  if (doc.errors.length) throw new Error('Invalid YAML in book.config.yml.');
  const global = doc.get('global', true);
  const meta = doc.getIn(['global', 'meta'], true);
  if (!YAML.isMap(meta)) throw new Error('book.config.yml needs a global.meta mapping.');
  let original;
  try {
    original = load(raw);
  } catch {
    throw new Error('BookPub cannot load the selected book.config.yml.');
  }
  return {
    prompts: Object.entries(questions).map(([name, label]) => ({
      type: 'input',
      name,
      message: label + ' (Enter keeps ' + JSON.stringify(original.global.meta[name] ?? '') + ')',
    })),
    update(answers) {
      let changed = false;
      for (const key of Object.keys(questions)) {
        if (!answers[key]?.trim()) continue;
        const previous = meta.get(key, true);
        if (global.anchor || meta.anchor || previous?.anchor || (previous && !YAML.isScalar(previous))) {
          throw new Error(
            'Cannot edit a shared or structured metadata value safely. Edit book.config.yml directly.'
          );
        }
        meta.set(key, answers[key]);
        original.global.meta[key] = answers[key];
        changed = true;
      }
      if (!changed) return data;
      const text = doc.toString({ lineWidth: 0 });
      if (!isDeepStrictEqual(load(text), original))
        throw new Error('Editing this YAML would change unrelated settings.');
      return Buffer.from(text);
    },
  };
}

function packageName(name) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^[._-]+|[._-]+$/g, '')
    .slice(0, 214);
  if (slug && !['node_modules', 'favicon.ico', 'bookpub'].includes(slug)) return slug;
  return 'book-' + createHash('sha256').update(name).digest('hex').slice(0, 12);
}

export function identifyProject(source, name, creatorVersion) {
  const { files, official, revision } = source;
  if (!files.has('package.json')) return;
  const identity = packageName(name);
  for (const path of ['package.json', 'package-lock.json', 'npm-shrinkwrap.json']) {
    const file = files.get(path);
    if (!file) continue;
    let pkg;
    try {
      pkg = JSON.parse(file.data);
      if (!pkg || typeof pkg !== 'object' || Array.isArray(pkg)) throw new Error();
    } catch {
      throw new Error('Invalid ' + path + ' in template.');
    }
    if (path === 'package.json' && official) {
      pkg.private = true;
      pkg.bookpubTemplate = { name: source.name, revision, creatorVersion };
    }
    pkg.name = identity;
    if (path !== 'package.json' && pkg.packages?.['']) pkg.packages[''].name = identity;
    file.data = Buffer.from(JSON.stringify(pkg, null, 2) + '\n');
  }
}

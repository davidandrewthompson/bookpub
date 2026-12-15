// Deliberately smaller than an EJS parser. Never load manuscript code.
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const areas = ['bodymatter', 'frontmatter', 'backmatter', 'scenes'];
const ids = new Map();
const selected = new Map();
const order = [];
const stem = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
let defects = 0;
let gaps = 0;

function problem(at, message, incomplete = false) {
  if (incomplete) gaps++;
  else defects++;
  console.error(at + ': ' + (incomplete ? 'coverage incomplete — ' : '') + message);
}

// Inventory by actual directory entries. Reject links before following any path.
function inspect(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = dir + '/' + entry.name;
    if (entry.isSymbolicLink()) problem(file, 'symbolic link');
    else if (entry.isDirectory()) inspect(file);
    else if (entry.name.endsWith('.md.ejs')) {
      const id = entry.name.slice(0, -7);
      if (!entry.isFile() || !stem.test(id)) problem(file, 'invalid part or ID');
      else if (ids.has(id)) problem(file, 'duplicate ID, first in ' + ids.get(id));
      else ids.set(id, file);
    }
  }
}

function read(file) {
  const path = join('manuscript', file);
  if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) {
    problem(file, 'expected a regular file');
    return '';
  }
  return readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
}

function shell(text) {
  const include = "<%- include('./contents.md.ejs') %>";
  const tokens = text.matchAll(/<%[\s\S]*?%>/g);
  let count = 0,
    header = false;
  const presentation = new Set([
    '<%= meta.language %>',
    '<%= meta.title %>',
    '<%= buildType %>',
    '<%= meta.subtitle %>',
    "<%= meta.author || '' %>",
  ]);
  for (const token of tokens) {
    const at = 'index.md.ejs:' + text.slice(0, token.index).split('\n').length;
    const code = token[0];
    if (code === include) {
      if (++count > 1) problem(at, 'repeated contents include');
      if (header) problem(at, 'contents must be unconditional');
    } else if (code === "<% if (buildType !== 'epub') { %>" && !header) header = true;
    else if (code === '<% } %>' && header) header = false;
    else if (!presentation.has(code)) problem(at, 'unknown shell expression or selection', true);
  }
  if (header || /<%|%>/.test(text.replace(/<%[\s\S]*?%>/g, '')))
    problem('index.md.ejs', 'unbalanced template syntax');
  if (!count && !gaps) problem('index.md.ejs', 'expected one literal contents include');
}

function sequence(text) {
  let previous = false;
  for (const [index, line] of text.split('\n').entries()) {
    const at = 'contents.md.ejs:' + (index + 1);
    if (!line.trim()) {
      previous = false;
      continue;
    }
    const match = /^<%- include\('([^']+)'\) %>$/.exec(line);
    if (!match) {
      problem(
        at,
        'expected a single unescaped literal include',
        line.includes('<%') && !line.includes('<%= include(')
      );
      previous = false;
      continue;
    }
    if (previous) problem(at, 'blank line required between entries');
    previous = true;
    const parts = match[1].split('/');
    const id = parts.at(-1).replace(/\.md\.ejs$/, '');
    if (
      parts[0] !== '.' ||
      !areas.includes(parts[1]) ||
      parts.length < 3 ||
      !parts.at(-1).endsWith('.md.ejs') ||
      !stem.test(id) ||
      !parts.slice(2, -1).every((x) => stem.test(x))
    ) {
      problem(at, 'invalid ID or unsafe path');
      continue;
    }
    const file = parts.slice(1).join('/');
    order.push(id);
    if (selected.has(id)) problem(at, 'duplicate selection, first at ' + selected.get(id));
    else selected.set(id, at);
    if (ids.get(id) !== 'manuscript/' + file) {
      problem(at, 'missing or ambiguous target ' + file);
      continue;
    }
    const content = read(file);
    if (!content.trim()) problem(at, 'empty part ' + file);
    const atTag = content.indexOf('<%');
    if (atTag !== -1)
      problem(file + ':' + content.slice(0, atTag).split('\n').length, 'nested or dynamic part', true);
  }
  if (!order.length && !gaps) problem('contents.md.ejs', 'empty selection');
}

try {
  if (!lstatSync('manuscript', { throwIfNoEntry: false })?.isDirectory()) {
    problem('manuscript', 'expected a directory, not a link');
  } else {
    for (const area of areas) {
      const dir = 'manuscript/' + area;
      const stat = lstatSync(dir, { throwIfNoEntry: false });
      if (!stat) continue;
      if (stat.isDirectory()) inspect(dir);
      else problem(dir, 'expected a directory, not a link');
    }
    shell(read('index.md.ejs'));
    sequence(read('contents.md.ejs'));
  }
} catch (error) {
  problem('manuscript', error.message, true);
}
console.log('Top-level literal order (' + order.length + '): ' + order.join(', '));
console.log(
  defects
    ? 'Structural defects found.'
    : gaps
      ? 'Coverage incomplete.'
      : 'Consistent within the literal reading order.'
);
process.exitCode = defects ? 1 : gaps ? 2 : 0;

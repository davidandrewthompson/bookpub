import fs from 'node:fs';
import path from 'node:path';
import { templateSource, validatePath } from '../utils/templateSource.js';
import { configure, identifyProject } from '../utils/personalize.js';

function destination(input) {
  if (!input.trim() || input.split(/[\\/]/).includes('..') || input.includes('\0')) {
    throw new Error('Choose a project path without traversal.');
  }
  const target = path.resolve(input);
  if (fs.lstatSync(target, { throwIfNoEntry: false }))
    throw new Error('The project destination already exists.');
  if (!fs.statSync(path.dirname(target), { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error('Create the destination parent directory first.');
  }
  return target;
}

// Validate and personalize before reserving the destination. Each creation is
// exclusive. Rollback never recursively deletes someone else's files.
export function materialize(target, files) {
  const created = [];
  const dirs = new Set();
  function mkdir(dir) {
    fs.mkdirSync(dir);
    dirs.add(dir);
    created.push([dir, true, fs.lstatSync(dir)]);
  }
  try {
    mkdir(target);
    for (const [file, { data, mode }] of files) {
      const parts = validatePath(file);
      let dir = target;
      for (const part of parts.slice(0, -1)) {
        dir = path.join(dir, part);
        if (!dirs.has(dir)) mkdir(dir);
      }
      const full = path.join(target, file);
      const fd = fs.openSync(full, 'wx', mode);
      try {
        created.push([full, false, fs.fstatSync(fd)]);
        fs.writeFileSync(fd, data);
      } finally {
        fs.closeSync(fd);
      }
    }
  } catch (err) {
    let residue = false;
    for (const [name, dir, original] of created.reverse()) {
      try {
        const now = fs.lstatSync(name);
        if (now.dev !== original.dev || now.ino !== original.ino) {
          residue = true;
          continue;
        }
        if (dir) fs.rmdirSync(name);
        else fs.unlinkSync(name);
      } catch {
        residue = true;
      }
    }
    const message =
      err.code === 'EEXIST'
        ? 'The destination already exists or has conflicting paths.'
        : 'Cannot create the project.';
    throw new Error(message + (residue ? ' Inspect the incomplete destination before retrying.' : ''), {
      cause: err,
    });
  }
}

export async function newProject(projectName, { template } = {}, creatorVersion) {
  const target = destination(projectName);
  const interactive = process.stdin.isTTY && process.stdout.isTTY;
  const ask = interactive ? (await import('inquirer')).default.prompt : async () => ({});
  if (template === undefined && interactive) {
    const answer = await ask([
      { type: 'input', name: 'source', message: 'Template (ai, simple or Git URL)', default: 'ai' },
    ]);
    template = answer.source.trim();
  }
  const source = templateSource(template ?? 'ai');
  const config = source.files.get('book.config.yml');
  const settings = configure(config?.data);
  identifyProject(source, path.basename(target), creatorVersion);
  config.data = settings.update(await ask(settings.prompts));
  // Write the build entry point last. An interrupted copy cannot look buildable.
  source.files.delete('book.config.yml');
  source.files.set('book.config.yml', config);
  materialize(target, source.files);
  console.log(`Created with BookPub ${creatorVersion} from ${source.name} at ${source.revision}.`);
  console.log(
    'In the new directory, review the files before installing dependencies or running bookpub build html.'
  );
}

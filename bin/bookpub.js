#!/usr/bin/env node
/**
 * @fileOverview
 * Entry point for the Bookpub CLI application.
 *
 * Bookpub is a modular pipeline tool for building books from EJS + Markdown.
 * It supports multiple build pipelines (HTML, PDF, EPUB, etc.), project scaffolding,
 * and live reloading in development mode.
 *
 * Available Commands:
 *   - build [buildtype]: Builds the manuscript into the specified output format.
 *     Example: `bookpub build html`
 *
 *   - new <projectName>: Scaffolds a new Bookpub project with the necessary boilerplate.
 *     Example: `bookpub new my-book`
 *
 *   - dev <buildType>: Runs Bookpub in development mode with live reloading.
 *     Example: `bookpub dev html`
 *
 * @module bookpubCLI
 * @requires commander
 * @requires chalk
 * @requires ../src/commands/build.js
 * @requires ../src/commands/new.js
 * @requires ../src/commands/dev.js
 */

import { program } from 'commander';
import { readFileSync } from 'node:fs';
import { build } from '../src/commands/build.js';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
program.name('bookpub').description('Build books with modular publishing pipelines').version(version);

program
  .command('build [buildtype]')
  .description('Build a pipeline (default html) or all declared pipelines')
  .action((buildtype) => build({ buildtype }));

program
  .command('new <projectName>')
  .description('Create a book from a bundled example or Git')
  .option('--template <source>', 'ai (default), simple or a Git URL')
  .action(async (projectName, options) => {
    const { newProject } = await import('../src/commands/new.js');
    await newProject(projectName, options, version);
  });

program
  .command('dev <buildType>')
  .description('Serve a local proof and refresh it on edits')
  .action(async (buildType) => {
    const { dev } = await import('../src/commands/dev.js');
    await dev(buildType);
  });

try {
  await program.parseAsync(process.argv);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

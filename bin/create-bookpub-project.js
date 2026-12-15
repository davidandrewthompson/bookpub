#!/usr/bin/env node
// Use the installed sibling entry point and the same options, prompts and exit status.
process.argv.splice(2, 0, 'new');
await import('./bookpub.js');

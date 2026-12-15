import path from 'node:path';
import { spawn } from 'node:child_process';
import { copyFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import chokidar from 'chokidar';
import open from 'open';
import express from 'express';
import { WebSocketServer } from 'ws';

const cli = fileURLToPath(new URL('../../bin/bookpub.js', import.meta.url));
const viewer = 'dev/preview.html';
const reload = `<script>
  const connection = new WebSocket("ws://" + location.host);
  connection.onmessage = event => { if (event.data === "reload") location.reload() };
</script>`;

function build(type) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, 'build', type], { stdio: 'inherit' });
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error('Build failed for ' + type))));
  });
}

export async function dev(type) {
  const output = path.resolve('build', type);
  const pdf = type === 'pdf' || type === 'portfolio';
  async function compile() {
    await build(type);
    if (pdf) await copyFile(viewer, path.join(output, 'preview.html'));
  }
  await compile();

  const app = express();
  if (pdf) {
    // Also support viewers from the previous bundled example.
    app.get('/pdf/book.pdf', (req, res) => res.sendFile(path.join(output, 'book.pdf')));
  } else {
    // Inject only into the served page. Never edit the proof on disk.
    app.get(['/', '/index.html'], async (req, res, next) => {
      try {
        const html = await readFile(path.join(output, 'index.html'), 'utf8');
        res
          .set('Cache-Control', 'no-store')
          .type('html')
          .send(/<\/body>/i.test(html) ? html.replace(/<\/body>/i, reload + '</body>') : html + reload);
      } catch (err) {
        if (err.code === 'ENOENT') return next();
        next(err);
      }
    });
  }
  app.use(express.static(output, { cacheControl: false }));
  const server = await new Promise((resolve, reject) => {
    const listener = app.listen(3000, '127.0.0.1', () => resolve(listener));
    listener.once('error', reject);
  });
  const ws = new WebSocketServer({ server });
  const paths = ['manuscript', 'book.config.yml'];
  if (pdf) paths.push(viewer);
  const watcher = chokidar.watch(paths, { ignoreInitial: true, ignored: /(^|[/\\])\../ });
  let timer;
  let pending = Promise.resolve();
  watcher.on('all', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      pending = pending
        .then(compile)
        .then(() => {
          for (const client of ws.clients) if (client.readyState === 1) client.send('reload');
        })
        .catch((err) => console.error(err.message));
    }, 300);
  });
  const url = 'http://127.0.0.1:3000/' + (pdf ? 'preview.html' : '');
  console.log('Preview at ' + url);
  if (process.env.BROWSER !== 'none') open(url).catch((err) => console.error(err.message));
}

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const SERVE_DIR = fs.existsSync(DIST) ? DIST : ROOT;
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

const contactFn = await import(pathToFileURL(path.join(ROOT, 'functions/api/contact.js')).href);
const waitlistFn = await import(pathToFileURL(path.join(ROOT, 'functions/api/waitlist.js')).href);

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'POST' && (urlPath === '/api/contact' || urlPath === '/api/waitlist')) {
    let body = '';
    for await (const chunk of req) body += chunk;
    const webReq = new Request(`http://127.0.0.1:${PORT}${urlPath}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body
    });
    const fn = urlPath === '/api/contact' ? contactFn : waitlistFn;
    const fnRes = await fn.onRequestPost({ request: webReq, env: {} });
    const text = await fnRes.text();
    res.writeHead(fnRes.status, { 'Content-Type': 'application/json' });
    res.end(text);
    return;
  }

  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const filePath = path.join(SERVE_DIR, rel);
  if (!filePath.startsWith(SERVE_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`LagOut Technologies serving ${SERVE_DIR} at http://127.0.0.1:${PORT}/`);
});


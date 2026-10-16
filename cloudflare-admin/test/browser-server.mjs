// Local QA only. No credentials or live GitHub/Cloudflare calls. Never deploy this server.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHarness } from './harness.mjs';
const h = await createHarness();
const root = fileURLToPath(new URL('../../dist/', import.meta.url));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const server = http.createServer(async (req, res) => {
  try {
    if (req.url.startsWith('/muser_faw')) {
      const chunks = []; for await (const chunk of req) chunks.push(chunk);
      const response = await h.request(req.url.slice('/muser_faw'.length), {
        method: req.method, body: chunks.length ? Buffer.concat(chunks).toString() : undefined,
        cookie: req.headers.cookie, csrf: req.headers['x-csrf-token'],
        headers: { 'Content-Type': req.headers['content-type'] || 'application/json' }
      });
      res.writeHead(response.status, Object.fromEntries(response.headers)); res.end(Buffer.from(await response.arrayBuffer())); return;
    }
    const clean = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let file = path.resolve(root, '.' + clean);
    if (file !== path.resolve(root) && !file.startsWith(root)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }); res.end(fs.readFileSync(file));
  } catch (e) { res.writeHead(500); res.end(e.message); }
});
server.listen(8765, '127.0.0.1', () => console.log('Local-only QA server ready on 8765; all outbound GitHub calls mocked.'));
async function stop() { server.close(); await h.dispose(); process.exit(0); }
process.on('SIGTERM', stop); process.on('SIGINT', stop);

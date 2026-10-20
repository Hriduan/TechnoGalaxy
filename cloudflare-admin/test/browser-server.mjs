// Local QA only. No credentials or live GitHub/Cloudflare calls. Never deploy this server.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHarness, fixture } from './harness.mjs';
const h = await createHarness();
const {handleRequest} = await import('../src/worker.mjs');
h.remote.set('src/author.json',JSON.parse(fs.readFileSync(new URL('../../src/author.json',import.meta.url))));
h.remote.set('src/config.json',JSON.parse(fs.readFileSync(new URL('../../src/config.json',import.meta.url))));
const sources = fileURLToPath(new URL('../../blogposts/', import.meta.url));
const originals = fs.readdirSync(sources).filter(slug => fs.existsSync(path.join(sources, slug, 'article.json'))).map(slug => JSON.parse(fs.readFileSync(path.join(sources, slug, 'article.json'), 'utf8')));
for (const article of originals) {
  h.remote.set(`blogposts/${article.slug}/article.json`, article);
  for (const image of [article.image, article.thumbnail, ...article.images.flatMap(x => [x.src, x.darkSrc, x.mobileSrc].filter(Boolean))]) h.remote.set(image, 'QA image');
}
h.remote.set('assets/js/public-data.js', 'window.TG_POSTS=' + JSON.stringify(originals.map(p => ({slug:p.slug,title:p.title}))) + ';');
const editor = await h.login(); const post = fixture(); post.title = 'A contributor’s source-linked technology story';
await h.request('/api/posts', {...editor, method:'POST', body:{post}});
const root = fileURLToPath(new URL('../../dist/', import.meta.url));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const server = http.createServer(async (req, res) => {
  try {
    if(req.url.startsWith('/api/student-offers')){const r=await handleRequest(new Request('https://technogalaxy.tech'+req.url),h.env);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());return;}
    if (req.url.startsWith('/muser_faw')) {
      const chunks = []; for await (const chunk of req) chunks.push(chunk);
      const response = await h.request(req.url.slice('/muser_faw'.length), {
        entry: false, method: req.method, body: chunks.length ? Buffer.concat(chunks).toString() : undefined,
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
server.listen(8766, '127.0.0.1', () => console.log('Local-only QA server ready on 8766; all outbound GitHub calls mocked.'));
async function stop() { server.close(); await h.dispose(); process.exit(0); }
process.on('SIGTERM', stop); process.on('SIGINT', stop);

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Miniflare } from 'miniflare';
import { passwordHash, sha256 } from '../src/security.mjs';
import { fixture } from './harness.mjs';

test('Production Worker executes login and draft writes inside the Cloudflare runtime', async t => {
  const entry = '2'.repeat(64);
  const salt = 'a'.repeat(48), password = 'isolated-runtime-test-password';
  const users = [{ id: 'runtime_editor', username: 'runtime_editor', displayName: 'Runtime test contributor', salt, passwordHash: await passwordHash(password, salt) }];
  const modules = {};
  for (const name of ['worker.mjs', 'security.mjs', 'github.mjs', 'features.mjs', 'approvals.mjs', 'contact.mjs', 'accounts.mjs', 'author.mjs', 'profile-upload.mjs', 'discovery.mjs', 'runtime-control.mjs', 'shared-originals.mjs', 'admin.html']) modules[name] = { type: name.endsWith('.html') ? 'text' : 'esm', contents: fs.readFileSync(new URL('../src/' + name, import.meta.url), 'utf8') };
  const mf = new Miniflare({ telemetry: { enabled: false }, workers: [{ config: {
    name: 'runtime', compatibilityDate: '2026-10-01', manifest: { mainModule: 'worker.mjs', modules },
    env: { DB: { type: 'd1', id: 'runtime-db', name: 'runtime-db' }, ENTRY_KEY_HASH: { type: 'json', value: await sha256(entry) }, SITE_ORIGIN: { type: 'json', value: 'https://technogalaxy.tech' }, ADMIN_USERS_JSON: { type: 'json', value: JSON.stringify(users) } }
  } }] });
  t.after(() => mf.dispose());
  const db = await mf.getD1Database('DB', 'runtime');
  for (const name of fs.readdirSync(new URL('../migrations/', import.meta.url)).sort()) {
    const schema = fs.readFileSync(new URL('../migrations/' + name, import.meta.url), 'utf8');
    for (const sql of schema.split(';').map(x => x.trim()).filter(Boolean)) await db.prepare(sql).run();
  }
  const origin = 'https://technogalaxy.tech', api = origin + '/muser_faw/api';
  // Real workerd coverage: public discovery routes never require a private invitation.
  // No GitHub token in this isolated runtime: explicitly degraded but valid HTTP 200 XML.
  const news=await mf.dispatchFetch(origin+'/news-sitemap.xml');
  assert.equal(news.status,200);assert.equal(news.headers.get('x-tg-news'),'rolling-48h-v3');
  assert.equal(news.headers.get('x-tg-news-catalog'),'persistent-fallback');assert.match(await news.text(),/<urlset[^>]*>[\s\S]*<\/urlset>/);
  const topics=await mf.dispatchFetch(origin+'/topics/', { redirect: 'manual' });assert.equal(topics.status,301);assert.equal(topics.headers.get('location'),origin+'/articles/#topics');

  const login = await mf.dispatchFetch(api + '/login', { method: 'POST', headers: { Cookie: '__Secure-tg_entry=' + entry, Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'runtime_editor', password }) });
  assert.equal(login.status, 200, await login.clone().text());
  const cookie = '__Secure-tg_entry=' + entry + '; ' + login.headers.get('Set-Cookie').split(';')[0];
  const me = await mf.dispatchFetch(api + '/me', { headers: { Cookie: cookie } }); assert.equal(me.status, 200);
  const csrf = (await me.json()).csrf;
  const save = await mf.dispatchFetch(api + '/posts', { method: 'POST', headers: { Origin: origin, Cookie: cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify({ post: fixture() }) });
  assert.equal(save.status, 201, await save.clone().text());
  const created = await save.json();
  const read = await mf.dispatchFetch(api + '/posts/' + created.id, { headers: { Cookie: cookie } });
  assert.equal(read.status, 200); assert.equal((await read.json()).post.title, fixture().title);
});

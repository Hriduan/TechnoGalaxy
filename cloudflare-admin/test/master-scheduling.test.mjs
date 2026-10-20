import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHarness, fixture } from './harness.mjs';
import { editableArticle, validatePost, imageOptions, articleFiles } from '../src/security.mjs';

test('Master, contributor removal, and durable scheduled publications', async t => {
  const h = await createHarness(); t.after(() => h.dispose());
  const master = await h.login('master_owner', '192.0.2.100'), editor = await h.login(), other = await h.login('editor_two', '192.0.2.101');
  // Immutable compatibility fixtures: live masters may edit/remove every original.
  const originals = JSON.parse(fs.readFileSync(new URL('./fixtures/original-articles.json', import.meta.url), 'utf8'));
  for (const p of originals) {
    h.remote.set(`blogposts/${p.slug}/article.json`, p);
    for (const image of [p.image, p.thumbnail, ...p.images.flatMap(x => [x.src, x.darkSrc, x.mobileSrc].filter(Boolean))]) h.remote.set(image, 'mock-public-image');
    h.remote.set(`blogposts/${p.slug}/index.html`, 'old generated article'); h.remote.set(`posts/${p.slug}/index.html`, 'old generated redirect');
  }
  h.remote.set('src/client/app.js', 'protected code');
  h.remote.set('assets/js/public-data.js', 'window.TG_POSTS=' + JSON.stringify(originals.map(p => ({ slug: p.slug, title: p.title }))) + ';\n');
  const create = async (user = editor, post = fixture()) => {
    const response = await h.request('/api/posts', { ...user, method: 'POST', body: { post, role: 'master', owner_id: 'master_owner' } });
    assert.equal(response.status, 201, await response.clone().text()); return response.json();
  };
  const command = (post, op, user = editor, extra = {}) => h.request(`/api/posts/${post.id}/${op}`, { ...user, method: 'POST', body: { version: post.version, confirmed: true, ...extra } });
  let owned, imported;
  await t.test('All admins can see the shared original catalog; unrelated imports remain owner-only', async () => {
    assert.equal((await (await h.request('/api/catalog', editor)).json()).posts.length,25);
    assert.equal((await h.request('/api/import', { ...editor, method: 'POST', body: { slug: 'unrelated-private-story' } })).status, 403);
    const catalog = await (await h.request('/api/catalog', master)).json(); assert.equal(catalog.posts.length, 25); assert(catalog.posts.some(p => p.title === originals[0].title));
  });
  await t.test('All 25 originals can be opened without losing paragraphs, citations, FAQ or artwork', async () => {
    for (const source of originals) {
      const row = { id: crypto.randomUUID(), slug: source.slug, owner_id: 'master_owner', version: 1, source_json: JSON.stringify(source), published_at: source.datePublished };
      const post = validatePost(editableArticle(source), imageOptions(row));
      const files = articleFiles(row, post, 'Master', new Date().toISOString());
      assert.equal(files.length, 1, 'Existing image files must not be rewritten');
      const output = JSON.parse(files[0].content);
      for (const field of ['sections', 'faq', 'takeaways', 'image', 'thumbnail', 'imageCaption', 'imageAlt', 'images', 'author', 'datePublished']) assert.deepEqual(output[field], source[field], `${source.slug}: ${field}`);
    }
  });
  await t.test('Master imports and edits an original without changing its URL or original byline', async () => {
    const r = await h.request('/api/import', { ...master, method: 'POST', body: { slug: originals[0].slug } }); assert.equal(r.status, 201, await r.clone().text());
    const id = (await r.json()).id; imported = await (await h.request('/api/posts/' + id, master)).json();
    assert.equal((await h.request('/api/posts/' + id, editor)).status, 200);
    const post = structuredClone(imported.post); post.description += ' Updated by the master.';
    const save = await h.request('/api/posts/' + id, { ...master, method: 'POST', body: { version: imported.version, post } }); assert.equal(save.status, 200); imported.version = (await save.json()).version;
    assert.equal((await command(imported, 'publish', master)).status, 200);
    const remote = h.remote.get(`blogposts/${originals[0].slug}/article.json`); assert.equal(remote.author, originals[0].author); assert.equal(remote.datePublished, originals[0].datePublished); assert.deepEqual(remote.sections, originals[0].sections);
  });
  await t.test('Master can manage contributor posts; role escalation from browser input fails', async () => {
    owned = await create();
    const me = await (await h.request('/api/me', editor)).json(); assert.equal(me.role, 'editor');
    const post = fixture(); post.title = 'Updated by master but still owned by the contributor';
    const saved = await h.request('/api/posts/' + owned.id, { ...master, method: 'POST', body: { post, version: owned.version, role: 'master' } }); assert.equal(saved.status, 200); owned.version = (await saved.json()).version;
    assert.equal((await command(owned, 'publish', master)).status, 200);
    const remote = h.remote.get(`blogposts/${owned.slug}/article.json`); assert.equal(remote.adminOrigin.ownerId, 'editor_one'); assert.equal(remote.author, 'First contributor');
    assert.equal((await command(owned, 'delete', other, { confirmSlug: owned.slug })).status, 404);
  });
  await t.test('Contributor may remove only their own article; no other post or code is touched', async () => {
    const before = h.remote.size;
    assert.equal((await command(owned, 'delete', editor, { confirmSlug: 'wrong' })).status, 400);
    assert.equal((await command(owned, 'delete', editor, { confirmSlug: owned.slug })).status, 200);
    assert(!h.remote.has(`blogposts/${owned.slug}/article.json`)); assert(h.remote.size < before);
    assert.equal(h.remote.get('src/client/app.js'), 'protected code'); assert(h.remote.has(`blogposts/${originals[1].slug}/article.json`));
    assert.equal((await h.request('/api/posts/' + owned.id, editor)).status, 404);
  });
  await t.test('Master may remove an original and its generated redirect, never website settings', async () => {
    assert.equal((await command(imported, 'delete', master, { confirmSlug: imported.slug })).status, 200);
    assert(!h.remote.has(`blogposts/${imported.slug}/article.json`)); assert(!h.remote.has(`posts/${imported.slug}/index.html`)); assert.equal(h.remote.get('src/client/app.js'), 'protected code');
  });
  await t.test('Short drafts save but cannot publish or schedule with missing ad-slot sections', async () => {
    const post = fixture(); post.sections = post.sections.slice(0, 1); const short = await create(editor, post);
    assert.equal((await command(short, 'publish')).status, 400);
    assert.equal((await command(short, 'schedule', editor, { scheduledAt: new Date(Date.now() + 120000).toISOString() })).status, 400);
  });
  await t.test('Both roles can schedule; one account cannot schedule another account’s post', async () => {
    const p = await create(), when = Date.now() + 120000;
    assert.equal((await command(p, 'schedule', other, { scheduledAt: new Date(when).toISOString() })).status, 404);
    assert.equal((await command(p, 'schedule', editor, { scheduledAt: new Date(when).toISOString() })).status, 200);
    assert.equal((await command(p, 'publish')).status, 409);
    const edit = await h.request('/api/posts/' + p.id, { ...editor, method: 'POST', body: { version: p.version, post: fixture() } }); assert.equal(edit.status, 400);
    await h.runScheduled(when - 1); assert(!h.remote.has(`blogposts/${p.slug}/article.json`));
    await h.runScheduled(when + 1); assert(h.remote.has(`blogposts/${p.slug}/article.json`));
    const article = h.remote.get(`blogposts/${p.slug}/article.json`); assert.equal(article.datePublished, new Date(when).toISOString());
    const row = await h.DB.prepare('SELECT schedule_state FROM posts WHERE id = ?').bind(p.id).first(); assert.equal(row.schedule_state, 'published');
    const writes = h.calls.filter(c => c.route === '/git/refs/heads/main').length; await h.runScheduled(when + 120000); assert.equal(h.calls.filter(c => c.route === '/git/refs/heads/main').length, writes);
    const m = await create(master); assert.equal((await command(m, 'schedule', master, { scheduledAt: new Date(Date.now() + 240000).toISOString() })).status, 200);
    assert.equal((await command(m, 'cancel-schedule', master)).status, 200);
  });
  await t.test('Cancelled schedules never publish, and master can cancel a contributor schedule', async () => {
    const p = await create(), when = Date.now() + 120000;
    await command(p, 'schedule', editor, { scheduledAt: new Date(when).toISOString() });
    assert.equal((await command(p, 'cancel-schedule', master)).status, 200); await h.runScheduled(when + 1); assert(!h.remote.has(`blogposts/${p.slug}/article.json`));
  });
  await t.test('Revoked scheduler permission blocks a queued publication', async () => {
    const p = await create(), when = Date.now() + 120000;
    await command(p, 'schedule', editor, { scheduledAt: new Date(when).toISOString() });
    h.env.ADMIN_USERS_JSON = JSON.stringify(h.users.filter(u => u.id !== 'editor_one'));
    await h.runScheduled(when + 1); assert(!h.remote.has(`blogposts/${p.slug}/article.json`));
    const row = await h.DB.prepare('SELECT schedule_state FROM posts WHERE id = ?').bind(p.id).first(); assert.equal(row.schedule_state, 'failed'); h.env.ADMIN_USERS_JSON = JSON.stringify(h.users);
  });
  await t.test('Transient scheduling failures retry safely rather than losing the post', async () => {
    const p = await create(), when = Date.now() + 120000;
    await command(p, 'schedule', editor, { scheduledAt: new Date(when).toISOString() }); h.setRace(true); await h.runScheduled(when + 1); h.setRace(false);
    let row = await h.DB.prepare('SELECT * FROM posts WHERE id = ?').bind(p.id).first(); assert.equal(row.schedule_state, 'scheduled'); assert.equal(row.schedule_attempts, 1);
    await h.runScheduled(row.next_attempt_at + 1); row = await h.DB.prepare('SELECT * FROM posts WHERE id = ?').bind(p.id).first(); assert.equal(row.schedule_state, 'published');
  });
  await t.test('Changing a role revokes old sessions; neither role has code/configuration routes', async () => {
    for (const actor of [editor, master]) for (const route of ['/api/files', '/api/code', '/api/config', '/api/ads']) assert.equal((await h.request(route, actor)).status, 404);
    assert.equal((await h.request('/api/accounts',editor)).status,403);assert.equal((await h.request('/api/accounts',master)).status,200);
    h.env.ADMIN_USERS_JSON = JSON.stringify(h.users.map(u => u.id === 'master_owner' ? { ...u, role: 'editor' } : u)); assert.equal((await h.request('/api/me', master)).status, 401);
  });
});

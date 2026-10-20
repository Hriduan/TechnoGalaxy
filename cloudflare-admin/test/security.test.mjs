import test from 'node:test';
import assert from 'node:assert/strict';
import { createHarness, fixture, ORIGIN } from './harness.mjs';
import { validatePost, articleFiles, HttpError } from '../src/security.mjs';

test('Restricted editorial backend: real D1 and mocked GitHub boundary', async t => {
  const h = await createHarness(); t.after(() => h.dispose());
  let one, two, saved;
  await t.test('Login page has no credentials, no ads, secure headers and per-response CSP nonce', async () => {
    const page = await h.request('/'); assert.equal(page.status, 200);
    assert.match(page.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
    assert.match(page.headers.get('X-Robots-Tag'), /noindex/);
    assert.match(page.headers.get('Cache-Control'), /no-store/);
    const text = await page.text(); assert(!text.includes('__NONCE__')); assert(!text.includes(h.env.GITHUB_TOKEN)); assert(!text.includes('adsbygoogle'));
  });
  await t.test('Missing authentication denies post list and writes', async () => {
    assert.equal((await h.request('/api/posts')).status, 401);
    assert.equal((await h.request('/api/posts', { method: 'POST', body: {} })).status, 401);
  });
  await t.test('Cross-origin login and non-JSON bodies are rejected', async () => {
    assert.equal((await h.request('/api/login', { method: 'POST', body: {}, origin: 'https://evil.example' })).status, 403);
    assert.equal((await h.request('/api/login', { method: 'POST', body: '{}', headers: { 'Content-Type': 'text/plain' } })).status, 415);
  });
  await t.test('Wrong password returns a generic error', async () => {
    const r = await h.request('/api/login', { method: 'POST', body: { username: 'editor_one', password: 'not-the-password' }, ip: '192.0.2.11' });
    assert.equal(r.status, 401); assert.equal((await r.json()).error, 'Incorrect username or password.');
  });
  await t.test('Valid login creates an HttpOnly, Secure, same-site cookie', async () => {
    one = await h.login(); two = await h.login('editor_two', '192.0.2.12');
    const r = await h.request('/api/login', { method: 'POST', body: { username: 'editor_one', password: 'test-editor-passphrase-only' }, ip: '192.0.2.13' });
    for (const flag of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/muser_faw/']) assert(r.headers.get('Set-Cookie').includes(flag));
  });
  await t.test('Missing CSRF is rejected', async () => {
    assert.equal((await h.request('/api/posts', { method: 'POST', cookie: one.cookie, body: { post: fixture() } })).status, 403);
  });
  await t.test('Post creation ignores forged owner IDs and slugs', async () => {
    const r = await h.request('/api/posts', { ...one, method: 'POST', body: { post: { ...fixture(), owner_id: 'editor_two', slug: '../../src/client/app' } } });
    assert.equal(r.status, 201); saved = await r.json(); assert.equal(saved.slug, 'a-useful-test-story-about-technology');
    const row = await h.DB.prepare('SELECT * FROM posts WHERE id = ?').bind(saved.id).first(); assert.equal(row.owner_id, 'editor_one'); assert(!row.body.includes('../../'));
  });
  await t.test('Another admin cannot list, read, edit or publish this post', async () => {
    const posts = await (await h.request('/api/posts', two)).json(); assert.deepEqual(posts.posts, []);
    assert.equal((await h.request('/api/posts/' + saved.id, two)).status, 404);
    assert.equal((await h.request('/api/posts/' + saved.id, { ...two, method: 'POST', body: { post: fixture(), version: 1 } })).status, 404);
    assert.equal((await h.request('/api/posts/' + saved.id + '/publish', { ...two, method: 'POST', body: { version: 1, confirmed: true } })).status, 404);
  });
  await t.test('HTTP DELETE and arbitrary source-file routes are unavailable', async () => {
    assert.equal((await h.request('/api/posts/' + saved.id, { ...one, method: 'DELETE' })).status, 405);
    for (const route of ['/api/files', '/api/settings', '/api/source', '/api/posts/adc-sampling-aliasing-and-antialias-filters']) assert.equal((await h.request(route, one)).status, 404);
  });
  await t.test('Stale versions cannot overwrite a draft', async () => {
    assert.equal((await h.request('/api/posts/' + saved.id, { ...one, method: 'POST', body: { post: fixture(), version: 99 } })).status, 409);
    const r = await h.request('/api/posts/' + saved.id, { ...one, method: 'POST', body: { post: fixture(), version: 1 } }); assert.equal(r.status, 200); saved.version = (await r.json()).version;
  });
  await t.test('Publish requires rights confirmation', async () => {
    assert.equal((await h.request('/api/posts/' + saved.id + '/publish', { ...one, method: 'POST', body: { version: saved.version } })).status, 400);
  });
  await t.test('Publication writes only the server-owned article and image paths', async () => {
    const r = await h.request('/api/posts/' + saved.id + '/publish', { ...one, method: 'POST', body: { version: saved.version, confirmed: true } }); assert.equal(r.status, 200, await r.clone().text());
    const result = await r.json(); assert.equal(result.url, `${ORIGIN}/blogposts/${saved.slug}/`);
    const tree = h.calls.find(c => c.route === '/git/trees').body.tree;
    assert.equal(tree.length, 3); assert.equal(tree.filter(x=>x.path==='assets/news-index.json').length,1); for (const item of tree) { assert(item.path==='assets/news-index.json'||item.path.startsWith('blogposts/' + saved.slug + '/')); assert(item.sha); }
    const updateRef = h.calls.find(c => c.route === '/git/refs/heads/main'); assert.equal(updateRef.body.force, false);
    const article = h.remote.get(`blogposts/${saved.slug}/article.json`); assert.equal(article.adminOrigin.ownerId, 'editor_one'); assert.equal(article.author, 'First contributor');
    assert.equal(article.publicationChannel, 'restricted-admin'); assert.equal(article.sections[0].paragraphs[0].sourceIds[0], 1);
  });
  await t.test('Updating an owned published post preserves original publication date', async () => {
    const key = `blogposts/${saved.slug}/article.json`, originalDate = h.remote.get(key).datePublished;
    const post = fixture(); post.title = 'Updated headline for our own published story';
    const updated = await h.request('/api/posts/' + saved.id, { ...one, method: 'POST', body: { post, version: saved.version } }); saved.version = (await updated.json()).version;
    const r = await h.request('/api/posts/' + saved.id + '/publish', { ...one, method: 'POST', body: { version: saved.version, confirmed: true } }); assert.equal(r.status, 200);
    assert.equal(h.remote.get(key).datePublished, originalDate); assert.equal(h.remote.get(key).title, post.title);
  });
  await t.test('Existing non-admin content cannot be overwritten, even on a namespace collision', async () => {
    const key = `blogposts/${saved.slug}/article.json`, original = h.remote.get(key); h.remote.set(key, { ...original, publicationChannel: 'legacy' });
    const before = h.calls.length;
    assert.equal((await h.request('/api/posts/' + saved.id + '/publish', { ...one, method: 'POST', body: { version: saved.version, confirmed: true } })).status, 403);
    assert(!h.calls.slice(before).some(c => c.method === 'POST' || c.method === 'PATCH')); h.remote.set(key, original);
  });
  await t.test('Repository races return a safe conflict and release the post lock', async () => {
    delete h.remote.get(`blogposts/${saved.slug}/article.json`).deskRevision;
    h.setRace(true);
    assert.equal((await h.request('/api/posts/' + saved.id + '/publish', { ...one, method: 'POST', body: { version: saved.version, confirmed: true } })).status, 409); h.setRace(false);
    assert.equal((await h.DB.prepare('SELECT lock_until FROM posts WHERE id = ?').bind(saved.id).first()).lock_until, 0);
  });
  await t.test('Oversized bodies are rejected before parsing', async () => {
    assert.equal((await h.request('/api/posts', { ...one, method: 'POST', body: 'a'.repeat(1500001) })).status, 413);
  });
  await t.test('Login throttling persists in D1', async () => {
    let r; for (let i = 0; i < 9; i++) r = await h.request('/api/login', { method: 'POST', body: { username: 'missing_account', password: 'bad' }, ip: '192.0.2.55' });
    assert.equal(r.status, 429); assert.equal(r.headers.get('Retry-After'), '900');
  });
  await t.test('Password rotation invalidates the existing account session', async () => {
    h.env.ADMIN_USERS_JSON = JSON.stringify(h.users.map(u => u.id === 'editor_two' ? { ...u, passwordHash: 'f'.repeat(64) } : u));
    assert.equal((await h.request('/api/me', two)).status, 401);
  });
  await t.test('Sign out revokes the session server-side', async () => {
    assert.equal((await h.request('/api/logout', { ...one, method: 'POST', body: {} })).status, 200);
    assert.equal((await h.request('/api/me', one)).status, 401);
  });
});

test('Structured article input rejects unsafe or invalid content', () => {
  for (const change of [p => p.sources[0].url = 'javascript:alert(1)', p => p.sections[0].sourceIds = [99],
    p => p.cover.data = Buffer.from('<svg onload="alert(1)">').toString('base64'), p => p.category = '__proto__',
    p => p.cover.data = 'a'.repeat(327684), p => p.images = Array(4).fill(p.cover), p => p.sections = []]) {
    const p = fixture(); change(p); assert.throws(() => validatePost(p), HttpError);
  }
  const p = fixture(); p.title = '<script>alert("x")</script> safe text';
  const valid = validatePost(p); assert(valid.title.includes('<script>')); // preserved as text; renderer escapes it.
  const files = articleFiles({ slug: 'admin-test-12345678', id: '12345678-1234-1234-1234-123456789abc', owner_id: 'editor_one' }, valid, 'Contributor', new Date().toISOString());
  assert(files.every(f => f.path.startsWith('blogposts/admin-test-12345678/')));
});

import page from './admin.html';
import { PREFIX, CATEGORIES, HttpError, fail, equal, random, sha256, passwordHash, validatePost } from './security.mjs';
import { publishToGitHub } from './github.mjs';
const COOKIE = '__Secure-tg_editor';
const TTL = 8 * 60 * 60;
const MAX_BODY = 1500000;
const json = (value, status = 200, headers = {}) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });
async function body(request, max = MAX_BODY) {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) fail(415, 'Use JSON requests.');
  if (Number(request.headers.get('content-length')) > max) fail(413, 'Request too large.');
  if (!request.body) fail(400, 'A request body is required.');
  const reader = request.body.getReader(), chunks = []; let size = 0;
  while (true) { const { value, done } = await reader.read(); if (done) break; size += value.byteLength; if (size > max) { await reader.cancel(); fail(413, 'Request too large.'); } chunks.push(value); }
  const data = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { data.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder().decode(data)); } catch { fail(400, 'Invalid JSON.'); }
}
function accounts(env) {
  let values; try { values = JSON.parse(env.ADMIN_USERS_JSON || '[]'); } catch { fail(503, 'Admin accounts are not configured.'); }
  if (!Array.isArray(values) || !values.length || values.length > 50 || values.some(u => !/^[a-zA-Z0-9_-]{3,50}$/.test(u.id || '') || !/^[a-zA-Z0-9_.-]{3,60}$/.test(u.username || '') || !/^[a-f0-9]{64}$/.test(u.passwordHash || '') || !/^[a-f0-9]{32,64}$/.test(u.salt || '') || typeof u.displayName !== 'string' || u.displayName.length < 2 || u.displayName.length > 100) || new Set(values.map(u => u.id)).size !== values.length || new Set(values.map(u => u.username)).size !== values.length) fail(503, 'The owner must configure valid editor accounts.');
  return values;
}
const cookie = (token, age) => `${COOKIE}=${token}; Path=${PREFIX}/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
async function authenticate(request, env, users) {
  const token = request.headers.get('cookie')?.split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) fail(401, 'Please sign in.');
  const tokenHash = await sha256(token);
  const session = await env.DB.prepare('SELECT * FROM sessions WHERE token_hash = ? AND expires_at > ?').bind(tokenHash, Date.now()).first();
  const user = session && users.find(u => u.id === session.owner_id);
  if (!user || !equal(session.credential_version, await sha256(user.passwordHash))) fail(401, 'Your session expired. Please sign in again.');
  return { user, session, tokenHash };
}
async function ownPost(env, id, user) {
  if (!/^[a-f0-9-]{36}$/.test(id)) fail(404, 'Post not found.');
  const row = await env.DB.prepare('SELECT * FROM posts WHERE id = ? AND owner_id = ?').bind(id, user.id).first();
  if (!row) fail(404, 'Post not found.');
  return row;
}
async function route(request, env, githubFetch) {
  const url = new URL(request.url), pathname = url.pathname;
  if (url.origin !== env.SITE_ORIGIN) fail(404, 'Not found.');
  if (pathname === PREFIX && request.method === 'GET') return new Response(null, { status: 308, headers: { Location: PREFIX + '/' } });
  if (!pathname.startsWith(PREFIX + '/')) fail(404, 'Not found.');
  if (!env.DB) fail(503, 'The owner must configure the private database.');
  if (request.method !== 'GET') {
    if (request.method !== 'POST') fail(405, 'Method not allowed.');
    if (request.headers.get('origin') !== env.SITE_ORIGIN) fail(403, 'Requests must originate from this website.');
  }
  if (request.method === 'GET' && pathname === PREFIX + '/') {
    const nonce = random();
    return new Response(page.replaceAll('__NONCE__', nonce), { headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src data: blob:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'`
    } });
  }
  const users = accounts(env);
  if (pathname === PREFIX + '/api/login' && request.method === 'POST') {
    const input = await body(request, 2048);
    if (typeof input.username !== 'string' || typeof input.password !== 'string' || input.username.length > 80 || input.password.length > 256) fail(400, 'Enter a valid username and password.');
    const now = Date.now(), ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const keys = ['ip:' + await sha256(ip), 'account:' + await sha256(input.username.toLowerCase())];
    for (let i = 0; i < keys.length; i++) {
      const counter = await env.DB.prepare(`INSERT INTO login_limits (key, attempts, expires_at) VALUES (?, 1, ?)
        ON CONFLICT(key) DO UPDATE SET attempts = CASE WHEN expires_at < ? THEN 1 ELSE attempts + 1 END,
        expires_at = CASE WHEN expires_at < ? THEN excluded.expires_at ELSE expires_at END RETURNING attempts`).bind(keys[i], now + 900000, now, now).first();
      if (counter.attempts > (i === 0 ? 8 : 30)) return json({ error: 'Too many sign-in attempts. Try again in 15 minutes.' }, 429, { 'Retry-After': '900' });
    }
    const user = users.find(u => equal(u.username, input.username));
    const expected = user?.passwordHash || '0'.repeat(64), salt = user?.salt || '0'.repeat(32);
    const valid = equal(await passwordHash(input.password, salt), expected);
    if (!user || !valid) fail(401, 'Incorrect username or password.');
    const token = random(), csrf = random();
    await env.DB.prepare('INSERT INTO sessions (token_hash, owner_id, credential_version, csrf, expires_at) VALUES (?, ?, ?, ?, ?)')
      .bind(await sha256(token), user.id, await sha256(user.passwordHash), csrf, now + TTL * 1000).run();
    return json({ ok: true }, 200, { 'Set-Cookie': cookie(token, TTL) });
  }
  const { user, session, tokenHash } = await authenticate(request, env, users);
  if (request.method === 'POST' && !equal(request.headers.get('x-csrf-token'), session.csrf)) fail(403, 'Security token expired. Reload the editor.');
  if (pathname === PREFIX + '/api/me' && request.method === 'GET') return json({ username: user.username, displayName: user.displayName, csrf: session.csrf, categories: CATEGORIES });
  if (pathname === PREFIX + '/api/logout' && request.method === 'POST') {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) });
  }
  if (pathname === PREFIX + '/api/posts' && request.method === 'GET') {
    const rows = await env.DB.prepare('SELECT id, slug, body, version, created_at, updated_at, published_at, published_version, commit_sha FROM posts WHERE owner_id = ? ORDER BY updated_at DESC LIMIT 200').bind(user.id).all();
    return json({ posts: rows.results.map(({ body, ...row }) => ({ ...row, title: JSON.parse(body).title })) });
  }
  if (pathname === PREFIX + '/api/posts' && request.method === 'POST') {
    const input = await body(request), post = validatePost(input.post);
    const total = await env.DB.prepare('SELECT COUNT(*) AS total FROM posts WHERE owner_id = ?').bind(user.id).first();
    if (total.total >= 200) fail(400, 'Your account has reached 200 posts. Contact the site owner.');
    const id = crypto.randomUUID(), titlePart = post.title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 55).replace(/-$/g, '') || 'story';
    const slug = `admin-${titlePart}-${id.slice(0, 8)}`, now = new Date().toISOString();
    await env.DB.prepare('INSERT INTO posts (id, owner_id, slug, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)').bind(id, user.id, slug, JSON.stringify(post), now, now).run();
    return json({ id, slug, version: 1 }, 201);
  }
  const match = pathname.match(/^\/muser_faw\/api\/posts\/([a-f0-9-]{36})(\/publish)?$/);
  if (match) {
    const row = await ownPost(env, match[1], user);
    if (request.method === 'GET' && !match[2]) return json({ id: row.id, slug: row.slug, version: row.version, publishedAt: row.published_at, post: JSON.parse(row.body) });
    if (request.method === 'POST') {
      const input = await body(request);
      if (!Number.isInteger(input.version) || input.version !== row.version) fail(409, 'This post changed in another tab. Reload it before saving.');
      if (!match[2]) {
        const post = validatePost(input.post);
        const result = await env.DB.prepare('UPDATE posts SET body = ?, version = version + 1, updated_at = ? WHERE id = ? AND owner_id = ? AND version = ? AND lock_until < ?')
          .bind(JSON.stringify(post), new Date().toISOString(), row.id, user.id, row.version, Date.now()).run();
        if (!result.meta.changes) fail(409, 'The post is being published or has changed. Please reload.');
        return json({ id: row.id, slug: row.slug, version: row.version + 1 });
      }
      if (input.confirmed !== true) fail(400, 'Confirm your permission to publish the text and images.');
      const lock = Date.now() + 120000;
      const locked = await env.DB.prepare('UPDATE posts SET lock_until = ? WHERE id = ? AND owner_id = ? AND version = ? AND lock_until < ?').bind(lock, row.id, user.id, row.version, Date.now()).run();
      if (!locked.meta.changes) fail(409, 'This post is already being published. Wait a moment, then reload.');
      try {
        const result = await publishToGitHub(env, row, validatePost(JSON.parse(row.body)), user.displayName, githubFetch);
        await env.DB.prepare('UPDATE posts SET published_at = ?, commit_sha = ?, published_version = version, lock_until = 0 WHERE id = ? AND owner_id = ? AND lock_until = ?').bind(result.publishedAt, result.commit, row.id, user.id, lock).run();
        return json({ ...result, message: 'Committed to GitHub. The article becomes live after the GitHub Pages build succeeds.' });
      } finally {
        await env.DB.prepare('UPDATE posts SET lock_until = 0 WHERE id = ? AND owner_id = ? AND lock_until = ?').bind(row.id, user.id, lock).run();
      }
    }
  }
  fail(404, 'Not found.');
}
export async function handleRequest(request, env, githubFetch = fetch) {
  let response;
  try { response = await route(request, env, githubFetch); }
  catch (error) {
    response = json({ error: error instanceof HttpError ? error.message : 'The editorial service is unavailable. Contact the site owner.' }, error instanceof HttpError ? error.status : 503);
  }
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries({
    'Cache-Control': 'private, no-store, max-age=0', 'CDN-Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
  })) headers.set(key, value);
  return new Response(response.body, { status: response.status, headers });
}
export default {
  fetch(request, env) { return handleRequest(request, env); },
  async scheduled(_event, env) {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()),
      env.DB.prepare('DELETE FROM login_limits WHERE expires_at < ?').bind(Date.now())
    ]);
  }
};

import { registerHooks } from 'node:module';
import fs from 'node:fs';
import { Miniflare } from 'miniflare';
import { passwordHash } from '../src/security.mjs';
registerHooks({ load(url, context, next) {
  if (url.endsWith('.html')) return { format: 'module', shortCircuit: true, source: 'export default ' + JSON.stringify(fs.readFileSync(new URL(url), 'utf8')) };
  return next(url, context);
} });
const { handleRequest } = await import('../src/worker.mjs');
export const ORIGIN = 'https://technogalaxy.tech';
export const PASSWORD = 'test-editor-passphrase-only';
export function fixture() {
  return { title: 'A useful test story about technology', description: 'An accurate and useful summary for this technology article.', category: 'web',
    keywords: ['Technology', 'Testing'], takeaways: ['Keep the sources visible for your readers.'],
    sources: [{ title: 'Public documentation', url: 'https://example.com/documentation', publisher: 'Example publisher' }],
    sections: [{ heading: 'Why the details matter', paragraphs: ['This paragraph has enough detail for our source-linked publishing test.'], sourceIds: [1] }],
    cover: { data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZfQAAAAASUVORK5CYII=', extension: 'png', width: 1, height: 1, alt: 'A test pixel for the automated check', caption: 'Test fixture only, not a published editorial image.' }, images: [] };
}
export async function createHarness() {
  const mf = new Miniflare({ telemetry: { enabled: false }, workers: [{ config: {
    name: 'admin-test', compatibilityDate: '2026-10-01',
    manifest: { mainModule: 'index.mjs', modules: { 'index.mjs': { type: 'esm', contents: 'export default {fetch(){return new Response("test")}}' } } },
    env: { DB: { type: 'd1', id: 'test-database', name: 'test-database' } }
  } }] });
  const DB = await mf.getD1Database('DB', 'admin-test');
  const schema = fs.readFileSync(new URL('../migrations/0001_admin.sql', import.meta.url), 'utf8');
  for (const sql of schema.split(';').map(x => x.trim()).filter(Boolean)) await DB.prepare(sql).run();
  const salt = 'e'.repeat(48), password = await passwordHash(PASSWORD, salt);
  const users = [
    { id: 'editor_one', username: 'editor_one', displayName: 'First contributor', salt, passwordHash: password },
    { id: 'editor_two', username: 'editor_two', displayName: 'Second contributor', salt, passwordHash: password }
  ];
  const env = { DB, SITE_ORIGIN: ORIGIN, ADMIN_USERS_JSON: JSON.stringify(users), GITHUB_TOKEN: 'test-token-not-a-real-credential', GITHUB_OWNER: 'test-owner', GITHUB_REPO: 'test-repository', GITHUB_BRANCH: 'main' };
  const calls = [], remote = new Map();
  let serial = 0, race = false;
  async function github(requestUrl, options) {
    const url = new URL(requestUrl), route = url.pathname.split('/test-repository')[1];
    const value = options.body ? JSON.parse(options.body) : null;
    calls.push({ route, method: options.method, body: value });
    let response;
    if (route === '/git/ref/heads/main') response = { object: { sha: 'head' } };
    else if (route === '/git/commits/head') response = { tree: { sha: 'base-tree' } };
    else if (route.startsWith('/contents/')) {
      const content = remote.get(route.slice('/contents/'.length));
      if (!content) return Response.json({ message: 'Not found' }, { status: 404 });
      response = { content: Buffer.from(JSON.stringify(content)).toString('base64') };
    } else if (route === '/git/blobs') response = { sha: 'blob-' + (++serial) };
    else if (route === '/git/trees') response = { sha: 'next-tree' };
    else if (route === '/git/commits') response = { sha: 'commit-' + (++serial) };
    else if (route === '/git/refs/heads/main') {
      if (race) return Response.json({ message: 'Not fast forward' }, { status: 422 });
      const article = [...calls].reverse().find(c => c.route === '/git/blobs' && c.body.encoding === 'utf-8');
      const source = JSON.parse(article.body.content); remote.set(`blogposts/${source.slug}/article.json`, source); response = { ref: 'refs/heads/main' };
    } else throw Error('Unexpected GitHub API call: ' + route);
    return Response.json(response);
  }
  async function request(path, { method = 'GET', body, cookie, csrf, origin = ORIGIN, ip = '192.0.2.10', headers = {} } = {}) {
    const response = await handleRequest(new Request(ORIGIN + '/muser_faw' + path, {
      method, headers: { Origin: origin, 'CF-Connecting-IP': ip, 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...(csrf ? { 'X-CSRF-Token': csrf } : {}), ...headers },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
    }), env, github);
    return response;
  }
  async function login(username = 'editor_one', ip = '192.0.2.10') {
    const response = await request('/api/login', { method: 'POST', body: { username, password: PASSWORD }, ip });
    if (!response.ok) throw Error('Test login failed: ' + await response.text());
    const cookie = response.headers.get('Set-Cookie').split(';')[0];
    const me = await request('/api/me', { cookie });
    return { cookie, csrf: (await me.json()).csrf, ip };
  }
  return { DB, env, users, request, login, calls, remote, setRace(value) { race = value; }, dispose: () => mf.dispose() };
}

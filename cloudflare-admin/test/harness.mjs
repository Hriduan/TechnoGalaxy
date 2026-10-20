import { registerHooks } from 'node:module';
import fs from 'node:fs';
import { Miniflare } from 'miniflare';
import { passwordHash } from '../src/security.mjs';
registerHooks({ load(url, context, next) {
  if (url.endsWith('.html')) return { format: 'module', shortCircuit: true, source: 'export default ' + JSON.stringify(fs.readFileSync(new URL(url), 'utf8')) };
  return next(url, context);
} });
const { handleRequest, runScheduled } = await import('../src/worker.mjs');
export const ORIGIN = 'https://technogalaxy.tech';
export const ENTRY_TOKEN = '1'.repeat(64);
export const PASSWORD = 'test-editor-passphrase-only';
export function fixture() {
  return { title: 'A useful test story about technology', description: 'An accurate and useful summary for this technology article.', category: 'web',
    keywords: ['Technology', 'Testing'], takeaways: ['Keep the sources visible for your readers.'],
    sources: [{ title: 'Public documentation', url: 'https://example.com/documentation', publisher: 'Example publisher' }],
    sections: Array.from({ length: 8 }, (_, i) => ({ heading: 'Why the details matter ' + (i + 1), paragraphs: ['This paragraph has enough detail for our source-linked publishing test, section ' + (i + 1) + '.'], sourceIds: [1] })),
    cover: { data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZfQAAAAASUVORK5CYII=', extension: 'png', width: 1, height: 1, alt: 'A test pixel for the automated check', caption: 'Test fixture only, not a published editorial image.' }, images: [] };
}
export async function createHarness() {
  const mf = new Miniflare({ telemetry: { enabled: false }, workers: [{ config: {
    name: 'admin-test', compatibilityDate: '2026-10-01',
    manifest: { mainModule: 'index.mjs', modules: { 'index.mjs': { type: 'esm', contents: 'export default {fetch(){return new Response("test")}}' } } },
    env: { DB: { type: 'd1', id: 'test-database', name: 'test-database' } }
  } }] });
  const DB = await mf.getD1Database('DB', 'admin-test');
  for (const name of fs.readdirSync(new URL('../migrations/', import.meta.url)).sort()) {
    const schema = fs.readFileSync(new URL('../migrations/' + name, import.meta.url), 'utf8');
    for (const sql of schema.split(';').map(x => x.trim()).filter(Boolean)) await DB.prepare(sql).run();
  }
  const salt = 'e'.repeat(48), password = await passwordHash(PASSWORD, salt);
  const users = [
    { role: 'editor', id: 'editor_one', username: 'editor_one', displayName: 'First contributor', salt, passwordHash: password },
    { role: 'editor', id: 'editor_two', username: 'editor_two', displayName: 'Second contributor', salt, passwordHash: password },
    { role: 'master', id: 'master_owner', username: 'master_owner', displayName: 'Master editorial', salt, passwordHash: password }
  ];
  const env = { DB, ENTRY_KEY_HASH: await (await import('../src/security.mjs')).sha256(ENTRY_TOKEN), SITE_ORIGIN: ORIGIN, ADMIN_USERS_JSON: JSON.stringify(users), GITHUB_TOKEN: 'test-token-not-a-real-credential', GITHUB_OWNER: 'test-owner', GITHUB_REPO: 'test-repository', GITHUB_BRANCH: 'main' };
  const calls = [], remote = new Map(), blobs = new Map(), trees = new Map(), commits = new Map();
  let serial = 0, race = false;
  async function github(requestUrl, options) {
    const url = new URL(requestUrl), route = url.pathname.split('/test-repository')[1];
    const value = options.body ? JSON.parse(options.body) : null;
    calls.push({ route, method: options.method, body: value });
    let response;
    if (route === '/git/ref/heads/main') response = { object: { sha: 'head' } };
    else if (route === '/git/commits/head') response = { tree: { sha: 'base-tree' } };
    else if (route.startsWith('/contents/')) {
      const content = remote.get(route.slice('/contents/'.length)) ?? (route==='/contents/assets/news-index.json'?'[]':null);
      if (!content) return Response.json({ message: 'Not found' }, { status: 404 });
      response = { content: Buffer.from(typeof content === 'string' ? content : JSON.stringify(content)).toString('base64') };
    } else if (route.startsWith('/git/trees/') && options.method === 'GET') response = { truncated: false, tree: [...remote.keys()].map(path => ({ path, type: 'blob', mode: '100644', sha: 'existing' })) };
    else if (route === '/git/blobs') { const sha = 'blob-' + (++serial); blobs.set(sha, value); response = { sha }; }
    else if (route === '/git/trees') { const sha = 'tree-' + (++serial); trees.set(sha, value.tree); response = { sha }; }
    else if (route === '/git/commits') { const sha = 'commit-' + (++serial); commits.set(sha, value); response = { sha }; }
    else if (route === '/git/refs/heads/main') {
      if (race) return Response.json({ message: 'Not fast forward' }, { status: 422 });
      const tree = trees.get(commits.get(value.sha).tree);
      for (const item of tree) {
        if (item.sha === null) remote.delete(item.path);
        else { const blob = blobs.get(item.sha); remote.set(item.path, item.path.endsWith('article.json') ? JSON.parse(blob.content) : blob.content); }
      }
      response = { ref: 'refs/heads/main' };
    } else throw Error('Unexpected GitHub API call: ' + route);
    return Response.json(response);
  }
  async function request(path, { method = 'GET', body, cookie, csrf, origin = ORIGIN, ip = '192.0.2.10', headers = {}, entry = true } = {}) {
    const response = await handleRequest(new Request(ORIGIN + '/muser_faw' + path, {
      method, headers: { Origin: origin, 'CF-Connecting-IP': ip, 'Content-Type': 'application/json', ...((cookie || entry) ? { Cookie: [entry ? '__Secure-tg_entry=' + ENTRY_TOKEN : '', cookie || ''].filter(Boolean).join('; ') } : {}), ...(csrf ? { 'X-CSRF-Token': csrf } : {}), ...headers },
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
  return { DB, env, users, request, login, calls, remote, runScheduled: (now = Date.now()) => runScheduled(env, github, now), setRace(value) { race = value; }, dispose: () => mf.dispose() };
}

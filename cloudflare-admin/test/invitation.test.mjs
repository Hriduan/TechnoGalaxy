import test from 'node:test';
import assert from 'node:assert/strict';
import { createHarness, ENTRY_TOKEN, PASSWORD, ORIGIN } from './harness.mjs';
import { sha256 } from '../src/security.mjs';
const { handleRequest } = await import('../src/worker.mjs');
const setup = async t => { const h = await createHarness(); t.after(() => h.dispose()); return h; };
test('Uninvited visitors cannot see the desk or use even valid login credentials', async t => {
  const h = await setup(t);
  for (const path of ['/', '', '/api/me', '/api/posts']) {
    const r = await h.request(path, {entry:false}); assert.equal(r.status,404); assert.doesNotMatch(await r.text(), /<html|password|username/i);
    assert.equal(r.headers.get('x-tg-desk'),'private');
  }
  const r = await h.request('/api/login', {entry:false,method:'POST',body:{username:'editor_one',password:PASSWORD}});
  assert.equal(r.status,404); assert.equal(r.headers.get('set-cookie'),null);
  assert.equal((await h.DB.prepare('SELECT COUNT(*) AS n FROM sessions').first()).n,0);
});
test('Only the full valid invitation issues a private, scoped entry cookie and removes the URL key', async t => {
  const h = await setup(t);
  for (const token of ['', 'bad', '0'.repeat(64), ENTRY_TOKEN.slice(1)]) assert.equal((await h.request('/?invite='+token,{entry:false})).status,404);
  const r=await h.request('/?invite='+ENTRY_TOKEN,{entry:false});
  assert.equal(r.status,303); assert.equal(r.headers.get('location'),'/muser_faw/');
  const cookie=r.headers.get('set-cookie');
  for(const value of ['__Secure-tg_entry='+ENTRY_TOKEN,'HttpOnly','Secure','SameSite=Lax','Path=/muser_faw/','Max-Age=28800']) assert.ok(cookie.includes(value));
  assert.equal(r.headers.get('referrer-policy'),'no-referrer'); assert.match(r.headers.get('cache-control'),/no-store/); assert.match(r.headers.get('x-robots-tag'),/noindex/);
  assert.equal(await r.text(),'');
  const loginPage=await h.request('/',{entry:false,cookie:cookie.split(';')[0]});
  assert.equal(loginPage.status,200); assert.match(await loginPage.text(),/Welcome to/);
  assert.equal((await h.request('/api/me',{entry:false,cookie:cookie.split(';')[0]})).status,401);
});
test('Invitation is not a substitute for account authentication or contributor ownership', async t=>{
  const h=await setup(t);
  assert.equal((await h.request('/api/posts')).status,401);
  const session=await h.login();
  assert.equal((await h.request('/api/catalog',session)).status,403);
  assert.equal((await h.request('/api/me',{...session,entry:false})).status,404);
  assert.equal((await h.request('/api/me?invite='+ENTRY_TOKEN,{...session,entry:false})).status,404);
});
test('Invitation rotation revokes old links and cookies including logged-in sessions',async t=>{
  const h=await setup(t), session=await h.login(), replacement='3'.repeat(64);
  h.env.ENTRY_KEY_HASH=await sha256(replacement);
  assert.equal((await h.request('/api/me',session)).status,404);
  assert.equal((await h.request('/?invite='+ENTRY_TOKEN,{entry:false})).status,404);
  assert.equal((await h.request('/?invite='+replacement,{entry:false})).status,303);
  const r=await h.request('/api/me',{...session,entry:false,cookie:'__Secure-tg_entry='+replacement+'; '+session.cookie}); assert.equal(r.status,200);
});
test('Missing invitation configuration fails closed before database/account configuration',async t=>{
  const h=await setup(t); h.env.ENTRY_KEY_HASH=undefined; h.env.DB=null; h.env.ADMIN_USERS_JSON='broken';
  assert.equal((await h.request('/')).status,404);
  assert.equal((await h.request('/?invite='+ENTRY_TOKEN,{entry:false})).status,404);
});
test('Only the configured origin serves the desk; www GETs redirect and workers.dev stays closed',async t=>{
  const h=await setup(t);
  const get=await handleRequest(new Request('https://www.technogalaxy.tech/muser_faw/?invite='+ENTRY_TOKEN),h.env);
  assert.equal(get.status,308); assert.equal(get.headers.get('location'),ORIGIN+'/muser_faw/?invite='+ENTRY_TOKEN);
  for(const address of ['https://example.workers.dev/muser_faw/','https://technogalaxy.tech/muser_faw-lookalike/']){
    const r=await handleRequest(new Request(address,{headers:{Cookie:'__Secure-tg_entry='+ENTRY_TOKEN}}),h.env); assert.equal(r.status,404);
  }
  assert.equal((await handleRequest(new Request('https://www.technogalaxy.tech/muser_faw/api/login',{method:'POST'}),h.env)).status,404);
});
test('Malformed entry cookies and invitation keys on non-root paths remain closed',async t=>{
  const h=await setup(t);
  for(const value of ['', 'short', 'f'.repeat(64), ENTRY_TOKEN+'extra']) {
    const r=await h.request('/',{entry:false,cookie:'__Secure-tg_entry='+value}); assert.equal(r.status,404); assert.equal(r.headers.get('set-cookie'),null);
  }
  for(const path of ['/api/me','/api/login','/anything']) assert.equal((await h.request(path+'?invite='+ENTRY_TOKEN,{entry:false})).status,404);
  const good=await h.request('?invite='+ENTRY_TOKEN,{entry:false});assert.equal(good.status,303);
  const redirect=await h.request('',{entry:false,cookie:'__Secure-tg_entry='+ENTRY_TOKEN});assert.equal(redirect.status,308);assert.equal(redirect.headers.get('location'),'/muser_faw/');
  for(const header of ['cache-control','referrer-policy','x-robots-tag'])assert.ok(good.headers.get(header));
});

test('Backend source paths never serve editor HTML even with valid credentials/invitation',async t=>{
 const h=await setup(t),session=await h.login();
 for(const path of ['/cloudflare-admin/src/admin.html','/cloudflare-admin/scripts/setup.mjs','/cloudflare-admin/']){
  const r=await handleRequest(new Request(ORIGIN+path,{headers:{Cookie:'__Secure-tg_entry='+ENTRY_TOKEN+'; '+session.cookie}}),h.env);
  assert.equal(r.status,404);assert.doesNotMatch(await r.text(),/<html|password|<script/i);
 }
 const fs=await import('node:fs'); const config=JSON.parse(fs.readFileSync(new URL('../wrangler.jsonc',import.meta.url)));
 for(const host of ['technogalaxy.tech','www.technogalaxy.tech'])assert.ok(config.routes.some(r=>r.pattern===host+'/cloudflare-admin*'));
});

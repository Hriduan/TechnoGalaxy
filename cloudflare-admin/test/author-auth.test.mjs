import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createHarness} from './harness.mjs';
const profile=JSON.parse(fs.readFileSync(new URL('../../src/author.json',import.meta.url)));
test('Author settings require invitation, login, master role, origin and CSRF; master can read/write',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());h.remote.set('src/author.json',profile);
 assert.equal((await h.request('/api/author',{entry:false})).status,404);
 assert.equal((await h.request('/api/author')).status,401);
 const editor=await h.login();assert.equal((await h.request('/api/author',editor)).status,403);
 const master=await h.login('master_owner','192.0.2.11');const r=await h.request('/api/author',master);assert.equal(r.status,200);const x=await r.json();
 const body={revision:x.revision,profile:{...profile,name:'Hriduan Omor Siam updated'}};
 assert.equal((await h.request('/api/author',{...master,csrf:'bad',method:'POST',body})).status,403);
 assert.equal((await h.request('/api/author',{...master,origin:'https://evil.example',method:'POST',body})).status,403);
 const saved=await h.request('/api/author',{...master,method:'POST',body});assert.equal(saved.status,200);
 assert.equal(JSON.parse(h.remote.get('src/author.json')).name,body.profile.name);
 assert.equal((await h.request('/api/author',{...master,method:'POST',body})).status,409);
});

test('Public News route does not inherit private admin headers or require an invitation',async()=>{const {handleRequest}=await import('../src/worker.mjs');const r=await handleRequest(new Request('https://technogalaxy.tech/news-sitemap.xml',{method:'POST'}),{SITE_ORIGIN:'https://technogalaxy.tech'});assert.equal(r.status,405);assert.equal(r.headers.get('x-tg-desk'),null);assert.equal(r.headers.get('x-robots-tag'),null);});

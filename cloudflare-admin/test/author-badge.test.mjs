import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHarness,fixture} from './harness.mjs';
const profile=JSON.parse(fs.readFileSync(new URL('../../src/author.json',import.meta.url)));
const badge={mode:'custom',portraitText:'CEO & Founder · TechnoGalaxy',logoText:'TechnoGalaxy · Publication mark'};
test('Only authenticated master can read or change portrait badge; CSRF remains required',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());h.remote.set('src/author.json',profile);
 const editor=await h.login(),master=await h.login('master_owner');
 assert.equal((await h.request('/api/author')).status,401);
 assert.equal((await h.request('/api/author',editor)).status,403);
 assert.equal((await h.request('/api/author',{...editor,method:'POST',body:{profile:{...profile,badge}}})).status,403);
 const current=await (await h.request('/api/author',master)).json();
 assert.equal((await h.request('/api/author',{...master,csrf:'',method:'POST',body:{profile:{...profile,badge},revision:current.revision}})).status,403);
 assert.equal(h.calls.filter(c=>c.method==='POST').length,0);
});
test('Master saves bounded badge text only to author profile, rejects stale writes and invalid labels',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());h.remote.set('src/author.json',profile);const u=await h.login('master_owner');
 const current=await (await h.request('/api/author',u)).json();
 const invalid=await h.request('/api/author',{...u,method:'POST',body:{revision:current.revision,profile:{...profile,badge:{...badge,logoText:''}}}});assert.equal(invalid.status,400);
 const r=await h.request('/api/author',{...u,method:'POST',body:{revision:current.revision,profile:{...profile,badge}}});assert.equal(r.status,200,await r.clone().text());
 assert.deepEqual((await r.json()).profile.badge,badge);
 const paths=h.calls.filter(c=>c.route==='/git/trees'&&c.method==='POST').at(-1).body.tree.map(x=>x.path);assert.deepEqual(paths,['src/author.json']);
 assert.equal((await h.request('/api/author',{...u,method:'POST',body:{revision:current.revision,profile}})).status,409);
 const loaded=await (await h.request('/api/author',u)).json();assert.deepEqual(loaded.profile.badge,badge);
 assert.equal(loaded.profile.jobTitle,profile.jobTitle);assert.equal(loaded.profile.name,profile.name);
});
test('Badge settings survive image upload and removal; author URL and article sources are untouched',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());h.remote.set('src/author.json',profile);const u=await h.login('master_owner');
 const current=await (await h.request('/api/author',u)).json();const pixel=fixture().cover;
 const uploaded=await h.request('/api/author',{...u,method:'POST',body:{revision:current.revision,profile:{...profile,badge},imageUpload:pixel}});
 assert.equal(uploaded.status,200,await uploaded.clone().text());const saved=await uploaded.json();assert(saved.profile.image);assert.deepEqual(saved.profile.badge,badge);
 const removed=await h.request('/api/author',{...u,method:'POST',body:{revision:saved.revision,profile:{...saved.profile,image:null}}});
 assert.equal(removed.status,200,await removed.clone().text());const result=await removed.json();assert.equal(result.profile.image,null);assert.deepEqual(result.profile.badge,badge);
 assert(h.calls.filter(c=>c.route==='/git/trees'&&c.method==='POST').every(c=>c.body.tree.every(x=>x.path==='src/author.json'||x.path.startsWith('src/assets/images/author-profile-'))));
});

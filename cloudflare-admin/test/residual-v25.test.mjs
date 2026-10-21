import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {serveNewsSitemap,topicsRedirect,validateAuthor} from '../src/discovery.mjs';
import {originalProfileUpload} from '../src/profile-upload.mjs';
import {createHarness,fixture,ORIGIN} from './harness.mjs';
const profile=JSON.parse(fs.readFileSync(new URL('../../src/author.json',import.meta.url)));
test('v2.6: ten bare News requests and query variants use the same persistent D1 catalog',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());
 const now=Date.now(),hours=[1,47,48,49,-1];
 const items=hours.map(hours=>({url:ORIGIN+'/blogposts/test-'+String(hours).replace('-','future')+'/',title:'Evidence & <facts>',datePublished:new Date(now-hours*3600000).toISOString()}));
 const {replaceNews}=await import('../src/runtime-control.mjs');
 assert.equal(await replaceNews(h.env,items,1),true);
 let calls=0;const send=async()=>{calls++;throw Error('Fresh persistent catalog must not fetch GitHub');};
 const {handleRequest}=await import('../src/worker.mjs');
 let expected;
 for(let i=0;i<10;i++){
  const r=await serveNewsSitemap(new Request(ORIGIN+'/news-sitemap.xml'),h.env,send,now);
  assert.equal(r.status,200);assert.equal(r.headers.get('x-tg-residual-release'),'v2.6');
  assert.equal(r.headers.get('x-tg-news'),'rolling-48h-v3');assert.equal(r.headers.get('x-tg-news-catalog'),'persistent-fresh');
  assert.match(r.headers.get('cache-control'),/no-store/);
  const xml=await r.text();assert.equal((xml.match(/<url>/g)||[]).length,2);
  assert(xml.includes('<news:name>TechnoGalaxy</news:name>'));assert(xml.includes('<news:language>en</news:language>'));
  assert(xml.includes('<news:publication_date>'));assert(xml.includes('Evidence &amp; &lt;facts&gt;'));
  if(expected===undefined)expected=xml;else assert.equal(xml,expected);
 }
 for(const url of ['/news-sitemap.xml','/news-sitemap.xml?cb=verify21']){
  const r=await handleRequest(new Request(ORIGIN+url),h.env,send);
  assert.equal(r.status,200);assert.equal(r.headers.get('x-tg-residual-release'),'v2.6');assert.equal(await r.text(),expected);
 }
 assert.equal(calls,0);
 for(const method of ['GET','HEAD']){const r=topicsRedirect(new Request(ORIGIN+'/topics/',{method}));assert.equal(r.status,301);assert.equal(r.headers.get('location'),ORIGIN+'/articles/#topics');assert.equal(r.headers.get('cache-control'),'no-store');}
});
test('v2.5: profile original intake validates bytes rather than trusting extensions',()=>{
 const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZfQAAAAASUVORK5CYII=';
 assert.equal(originalProfileUpload({kind:'original',data:png}).extension,'png');
 for(const bytes of ['<svg onload="evil()"/>','not an image','<html>no</html>'])assert.throws(()=>originalProfileUpload({kind:'original',data:Buffer.from(bytes).toString('base64')}));
 assert.throws(()=>originalProfileUpload({kind:'original',data:png.repeat(300000)}));
 assert.throws(()=>validateAuthor({...profile,image:{...profile.image,source:'../../secret'}}));
});
test('v2.5: owner original uploads commit only managed source plus profile, preserving articles; stale source paths rejected',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());h.remote.set('src/author.json',profile);const u=await h.login('master_owner');
 let view=await (await h.request('/api/author',u)).json();
 const png=fixture().cover.data;
 const result=await h.request('/api/author',{...u,method:'POST',body:{profile,revision:view.revision,imageUpload:{kind:'original',data:png,alt:'Original portrait fixture'}}});
 assert.equal(result.status,200,await result.clone().text());const saved=await result.json();
 assert.match(saved.profile.image.src,/author-profile-[a-f0-9]{64}\.jpg$/);assert.match(saved.profile.image.source,/^assets\/author-originals\/author-source-[a-f0-9]{64}\.png$/);
 const paths=h.calls.filter(x=>x.route==='/git/trees'&&x.method==='POST').at(-1).body.tree.map(x=>x.path);assert.deepEqual(paths,['src/'+saved.profile.image.source,'src/author.json']);
 const forged={...saved.profile,image:{...saved.profile.image,source:'assets/author-originals/author-source-'+'f'.repeat(64)+'.heic'}};
 const bad=await h.request('/api/author',{...u,method:'POST',body:{profile:forged,revision:saved.revision}});assert.equal(bad.status,400);
});
test('v2.5: editor API reads public modified time from imported snapshot without writing article content or publication date',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());const u=await h.login();const p=await (await h.request('/api/posts',{...u,method:'POST',body:{post:fixture()}})).json();
 await h.DB.prepare('UPDATE posts SET source_json=?,published_at=?,published_modified_at=NULL WHERE id=?').bind(JSON.stringify({dateModified:'2026-10-20T12:00:00Z'}),'2026-10-02T12:00:00Z',p.id).run();
 const r=await h.request('/api/posts/'+p.id,u),data=await r.json();assert.equal(data.publishedAt,'2026-10-02T12:00:00Z');assert.equal(data.modifiedAt,'2026-10-20T12:00:00Z');assert.equal(h.calls.filter(c=>c.method==='POST').length,0);assert.equal(r.headers.get('x-tg-desk-release'),'v2.5');
});

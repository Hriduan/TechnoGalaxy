import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {serveNewsSitemap,newsXml,topicsRedirect,personSchema} from '../src/discovery.mjs';
import {createHarness,fixture,ORIGIN} from './harness.mjs';
import {validatePost} from '../src/security.mjs';
const now=Date.parse('2026-10-21T10:00:00Z'),env={SITE_ORIGIN:ORIGIN,GITHUB_OWNER:'test-owner',GITHUB_REPO:'test-repository',GITHUB_TOKEN:'mock-only',GITHUB_BRANCH:'main'};
const item=h=>({url:ORIGIN+'/blogposts/story-'+h+'/',title:'Evidence & <sources>',datePublished:new Date(now-h*3600000).toISOString()});
const contents=items=>Response.json({content:Buffer.from(JSON.stringify(items)).toString('base64')});
test('News v2 uses authenticated source manifest, returns correct 48h XML, HEAD and explicit degraded 200',async()=>{
 let calls=0;
 const send=async(url,o)=>{calls++;assert(url.startsWith('https://api.github.com/repos/'));assert(!url.startsWith(ORIGIN));assert.equal(o.headers.Authorization,'Bearer mock-only');return contents([item(0),item(47.99),item(48),item(49),item(-1)]);};
 const r=await serveNewsSitemap(new Request(ORIGIN+'/news-sitemap.xml'),env,send,now);assert.equal(r.status,200);assert.equal(r.headers.get('x-tg-news'),'rolling-48h-v2');assert.equal(r.headers.get('x-tg-news-catalog'),'repository');assert.match(r.headers.get('content-type'),/application\/xml/);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(((await r.text()).match(/<url>/g)||[]).length,2);
 const aged=await serveNewsSitemap(new Request(ORIGIN+'/news-sitemap.xml'),env,send,now+72*3600000);assert.equal(await aged.text(),newsXml([],now));
 const head=await serveNewsSitemap(new Request(ORIGIN+'/news-sitemap.xml',{method:'HEAD'}),env,send,now);assert.equal(head.status,200);assert.equal(await head.text(),'');
 for(const failing of [async()=>{throw Error('edge failure');},async()=>new Response('403 challenge',{status:403}),async()=>new Response('not JSON'),async()=>contents({invalid:true})]){
  const failed=await serveNewsSitemap(new Request(ORIGIN+'/news-sitemap.xml'),env,failing,now);assert.equal(failed.status,200);assert.equal(failed.headers.get('x-tg-news-catalog'),'degraded-empty');assert.equal(await failed.text(),newsXml([],now));
 }
 assert.equal((await serveNewsSitemap(new Request(ORIGIN+'/news-sitemap.xml',{method:'POST'}),env,send,now)).status,405);assert.equal(calls,3);
});
test('Topics exact paths return real 301 and public headers, subcategories remain outside route',async()=>{
 const {handleRequest}=await import('../src/worker.mjs');
 for(const path of ['/topics','/topics/']){
  const r=await handleRequest(new Request(ORIGIN+path),env);assert.equal(r.status,301);assert.equal(r.headers.get('location'),ORIGIN+'/articles/#topics');assert.equal(r.headers.get('x-robots-tag'),null);
 }
 const cfg=JSON.parse(fs.readFileSync(new URL('../wrangler.jsonc',import.meta.url)));assert(cfg.routes.some(x=>x.pattern==='technogalaxy.tech/topics/'));assert(!cfg.routes.some(x=>x.pattern==='technogalaxy.tech/topics*'));
 assert.equal(topicsRedirect(new Request(ORIGIN+'/topics/')).status,301);
});
test('Publishing and updating preserve original date, URL and list order; draft saves do not change public modification time',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());const u=await h.login();
 const post=fixture();post.byline={name:'Hriduan Omor Siam',organization:'TechnoGalaxy',explicit:true};
 const created=await (await h.request('/api/posts',{...u,method:'POST',body:{post}})).json();
 let r=await h.request('/api/posts/'+created.id+'/publish',{...u,method:'POST',body:{version:1,confirmed:true}});assert.equal(r.status,200,await r.clone().text());const first=await r.json();
 const key='blogposts/'+created.slug+'/article.json';const original=h.remote.get(key);assert.equal(original.datePublished,original.dateModified);
 assert(JSON.parse(h.remote.get('assets/news-index.json')).some(x=>x.url===first.url));
 const saved=await h.request('/api/posts/'+created.id,{...u,method:'POST',body:{version:1,post:{...post,title:'Edited article title with a preserved publication date',byline:{name:'',organization:'',explicit:true}}}});assert.equal(saved.status,200,await saved.clone().text());
 let rows=(await (await h.request('/api/posts',u)).json()).posts;assert.equal(rows[0].published_modified_at,first.modifiedAt);
 const loaded=await (await h.request('/api/posts/'+created.id,u)).json();assert.deepEqual(loaded.post.byline,{name:'',organization:'',explicit:true});
 await new Promise(r=>setTimeout(r,10));
 r=await h.request('/api/posts/'+created.id+'/publish',{...u,method:'POST',body:{version:2,confirmed:true}});assert.equal(r.status,200,await r.clone().text());const changed=await r.json();
 const updated=h.remote.get(key);assert.equal(updated.datePublished,original.datePublished);assert(Date.parse(updated.dateModified)>Date.parse(original.dateModified));assert.equal(changed.url,first.url);
 rows=(await (await h.request('/api/posts',u)).json()).posts;assert.equal(rows[0].published_at,original.datePublished);assert.equal(rows[0].published_modified_at,updated.dateModified);
 const idx=JSON.parse(h.remote.get('assets/news-index.json'));assert.equal(idx.length,1);assert.equal(idx[0].datePublished,original.datePublished);assert.equal(idx[0].title,updated.title);
 const removed=await h.request('/api/posts/'+created.id+'/delete',{...u,method:'POST',body:{version:2,confirmed:true,confirmSlug:created.slug}});assert.equal(removed.status,200);assert.deepEqual(JSON.parse(h.remote.get('assets/news-index.json')),[]);
});
test('Explicitly cleared bylines persist; invalid author values remain rejected',()=>{
 const p=validatePost({...fixture(),byline:{name:'',organization:'',explicit:true}});assert.deepEqual(p.byline,{name:'',organization:'',explicit:true});
 assert.throws(()=>validatePost({...fixture(),byline:{name:'x'.repeat(121),organization:''}}));
 const a=JSON.parse(fs.readFileSync(new URL('../../src/author.json',import.meta.url)));assert.deepEqual(personSchema(a,ORIGIN).knowsAbout,a.expertise);
});
test('A legacy published row backfills modification metadata from public source, not its private draft timestamp',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());const u=await h.login();
 const p=await (await h.request('/api/posts',{...u,method:'POST',body:{post:fixture()}})).json();
 const first=await (await h.request('/api/posts/'+p.id+'/publish',{...u,method:'POST',body:{version:1,confirmed:true}})).json();
 const key='blogposts/'+p.slug+'/article.json',source=h.remote.get(key);source.dateModified='2026-10-21T12:30:00Z';
 await h.DB.prepare('UPDATE posts SET published_modified_at=NULL, updated_at=? WHERE id=?').bind('2026-10-22T13:00:00Z',p.id).run();
 const list=await (await h.request('/api/posts',u)).json();assert.equal(list.posts[0].published_modified_at,source.dateModified);assert.equal(list.posts[0].published_at,first.publishedAt);
 const row=await h.DB.prepare('SELECT published_modified_at FROM posts WHERE id=?').bind(p.id).first();assert.equal(row.published_modified_at,source.dateModified);
});

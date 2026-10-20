import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {newsXml,serveNewsSitemap,validateAuthor,personSchema} from '../src/discovery.mjs';
import {authorView,saveAuthor} from '../src/author.mjs';
const origin='https://technogalaxy.tech',now=Date.parse('2026-10-20T10:28:10.660Z');
const profile=JSON.parse(fs.readFileSync(new URL('../../src/author.json',import.meta.url)));
const item=(hours,title='A headline & <evidence>')=>({url:origin+'/blogposts/test-'+hours+'/',title,datePublished:new Date(now-hours*3600000).toISOString()});
test('News window is publication-based, excludes future and exact 48h boundary; XML escapes headlines',()=>{
 const xml=newsXml([item(1),item(47.999),item(48),item(49),item(-1)],now);
 assert.equal((xml.match(/<url>/g)||[]).length,2);assert(xml.includes('&amp; &lt;evidence&gt;'));assert(!xml.includes('/test-48/'));assert(!xml.includes('/test--1/'));
 assert(xml.includes('<news:name>TechnoGalaxy</news:name>'));assert(xml.includes('<news:language>en</news:language>'));
});
test('Empty News sitemap is valid; refresh ages out articles without a build',()=>{
 assert(newsXml([],now).endsWith('</urlset>\n'));assert.equal((newsXml([item(47)],now+2*3600000).match(/<url>/g)||[]).length,0);
 assert(!newsXml([{...item(1),url:'https://evil.example/blogposts/story/'}],now).includes('<url>'));
});
test('News handles offsets, rejects invalid timestamps, and preserves full titles',()=>{
 const p={...item(1),datePublished:'2026-10-20T15:28:10.660+06:00',title:'Full headline — no trimming & no keyword stuffing'};
 assert(newsXml([p],now).includes('2026-10-20T15:28:10.660+06:00'));assert(!newsXml([{...p,datePublished:'2026-10-20'}],now).includes('<url>'));
});
test('Request-time News endpoint returns 200 XML including an empty window, HEAD and failure behavior',async()=>{
 const env={SITE_ORIGIN:origin};let calls=0;
 const send=async(url,options)=>{calls++;assert.equal(url,origin+'/assets/news-index.json');assert.equal(options.cache,'no-store');return Response.json([item(1),item(49)]);};
 const r=await serveNewsSitemap(new Request(origin+'/news-sitemap.xml'),env,send,now);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/application\/xml/);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('x-tg-news'),'rolling-48h-v1');assert.equal(((await r.text()).match(/<url>/g)||[]).length,1);
 const aged=await serveNewsSitemap(new Request(origin+'/news-sitemap.xml'),env,send,now+72*3600000);assert.equal(aged.status,200);assert(!(await aged.text()).includes('<url>'));
 const head=await serveNewsSitemap(new Request(origin+'/news-sitemap.xml',{method:'HEAD'}),env,send,now);assert.equal(head.status,200);assert.equal(await head.text(),'');
 const fail=await serveNewsSitemap(new Request(origin+'/news-sitemap.xml'),env,async()=>new Response('missing',{status:404}),now);assert.equal(fail.status,503);
 assert.equal((await serveNewsSitemap(new Request(origin+'/news-sitemap.xml',{method:'POST'}),env,send,now)).status,405);
 assert.equal((await serveNewsSitemap(new Request('https://www.technogalaxy.tech/news-sitemap.xml'),env,send,now)).status,308);assert.equal(calls,3);
});
test('Author schema, fixed URL, optional managed raster image and unsafe URL rejection',()=>{
 const p=validateAuthor(profile);assert.deepEqual(p.image,profile.image||null);assert.throws(()=>validateAuthor({...profile,image:'https://example.com/person.jpg'}));
 assert.deepEqual(personSchema(p,origin),{'@context':'https://schema.org','@type':'Person',name:profile.name,jobTitle:profile.jobTitle,url:origin+'/author/hriduan-omor-siam/',worksFor:{'@type':'Organization',name:profile.organizationName||'TechnoGalaxy',url:profile.organizationUrl||origin+'/'},sameAs:profile.sameAs,...(profile.image?{image:origin+'/'+profile.image.src}:{})});
 for(const url of ['javascript:alert(1)','http://example.com','https://user:pass@example.com'])assert.throws(()=>validateAuthor({...profile,sameAs:[url]}));
});
function repo(){let current=JSON.stringify(profile),serial=0,race=false;const paths=[],blobs=new Map(),trees=new Map(),commits=new Map();const env={GITHUB_TOKEN:'mock-only',GITHUB_OWNER:'test',GITHUB_REPO:'test',GITHUB_BRANCH:'main'};
 const send=async(url,o)=>{const path=new URL(url).pathname.split('/repos/test/test')[1],body=o.body?JSON.parse(o.body):null;paths.push({path,method:o.method,body});
  if(path.startsWith('/contents/src/author.json'))return Response.json({content:Buffer.from(current).toString('base64')});
  if(path==='/git/ref/heads/main')return Response.json({object:{sha:'head'}});
  if(path==='/git/commits/head')return Response.json({tree:{sha:'base'}});
  if(path==='/git/blobs'){const sha='blob'+serial++;blobs.set(sha,body.content);return Response.json({sha});}
  if(path==='/git/trees'){const sha='tree'+serial++;trees.set(sha,body.tree);return Response.json({sha});}
  if(path==='/git/commits'){const sha='commit'+serial++;commits.set(sha,body);return Response.json({sha});}
  if(path==='/git/refs/heads/main'){if(race)return Response.json({error:'conflict'},{status:422});for(const f of trees.get(commits.get(body.sha).tree))if(f.path==='src/author.json')current=blobs.get(f.sha);return Response.json({ok:true});}
  throw Error('Unexpected request '+path);
 };return {env,send,paths,setRace(){race=true;}};
}
test('Author update commits only src/author.json; unchanged saves are no-ops; stale saves rejected',async()=>{
 const r=repo(),x=await authorView(r.env,r.send);assert.deepEqual(x.profile,profile);
 const unchanged=await saveAuthor(r.env,{profile,revision:x.revision},r.send);assert.match(unchanged.message,/No author details/);assert(!r.paths.some(x=>x.method==='POST'));
 const next={...profile,location:'Dhaka, Bangladesh · independent journal'};const saved=await saveAuthor(r.env,{profile:next,revision:x.revision},r.send);assert(saved.commit);
 const tree=r.paths.find(x=>x.path==='/git/trees'&&x.method==='POST').body.tree;assert.deepEqual(tree.map(x=>x.path),['src/author.json']);assert.equal(r.paths.at(-1).body.force,false);
 await assert.rejects(saveAuthor(r.env,{profile,revision:x.revision},r.send),e=>e.status===409);
});
test('Author update never force-pushes if repository changes during commit',async()=>{const r=repo(),x=await authorView(r.env,r.send);r.setRace();await assert.rejects(saveAuthor(r.env,{profile:{...profile,name:'Updated author name'},revision:x.revision},r.send),e=>e.status===409);});
test('Optional profile upload commits only a content-addressed raster and profile; removal restores default',async()=>{
 const r=repo(),x=await authorView(r.env,r.send);
 const imageUpload={data:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZfQAAAAASUVORK5CYII=',width:1,height:1,alt:'Author-selected test artwork'};
 const saved=await saveAuthor(r.env,{profile,revision:x.revision,imageUpload},r.send);
 assert.match(saved.profile.image.src,/^assets\/images\/author-profile-[a-f0-9]{64}\.png$/);assert.equal(saved.profile.image.alt,imageUpload.alt);
 const tree=r.paths.find(x=>x.path==='/git/trees').body.tree;assert.deepEqual(tree.map(x=>x.path),['src/'+saved.profile.image.src,'src/author.json']);
 assert.equal(personSchema(saved.profile,origin).image,origin+'/'+saved.profile.image.src);
 const removed=await saveAuthor(r.env,{profile:{...saved.profile,image:null},revision:saved.revision},r.send);assert.equal(removed.profile.image,null);assert(!('image' in personSchema(removed.profile,origin)));
 await assert.rejects(saveAuthor(r.env,{profile,revision:removed.revision,imageUpload:{...imageUpload,data:Buffer.from('<svg>unsafe-script</svg>').toString('base64')}},r.send),e=>e.status===400);
 await assert.rejects(saveAuthor(r.env,{profile:{...profile,image:{src:'assets/images/author-profile-'+'a'.repeat(64)+'.jpg',alt:'Not uploaded'}},revision:removed.revision},r.send),e=>e.status===400);
});

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url),read=p=>fs.readFileSync(new URL(p,root),'utf8');
test('Explicit search and AI crawler groups allow public content',()=>{
 const text=read('src/robots.txt');
 for(const agent of ['*','Googlebot','Google-Extended','bingbot','GPTBot','OAI-SearchBot','ChatGPT-User','ClaudeBot','Claude-SearchBot','Claude-User','anthropic-ai'])assert(text.includes('User-agent: '+agent+'\n'));
 for(const agent of ['Googlebot','Google-Extended']){const group=text.split('User-agent: '+agent+'\n')[1].split('\n\n')[0];assert(group.includes('Allow: /'));assert(!group.includes('Disallow:'));}
 assert(!/^Disallow:\s*\/\s*$/m.test(text));
 for(const p of ['/muser_faw','/cloudflare-admin/','/api/','/drafts/','/assets/article-preview.json'])assert(text.includes('Disallow: '+p+'\n'));
 assert(text.trimEnd().endsWith('Sitemap: https://technogalaxy.tech/sitemap.xml'));
 assert(text.includes('Sitemap: https://technogalaxy.tech/news-sitemap.xml'));
});
test('Public content remains indexable; custom 404 is intentionally noindex',()=>{
 function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
 let total=0;for(const file of walk(fileURLToPath(new URL('dist/',root))).filter(x=>x.endsWith('.html'))){
 const head=fs.readFileSync(file,'utf8').split('</head>')[0];
 if(/(?:^|\/)404(?:\/index)?\.html$/.test(file)){assert.match(head,/content="noindex, follow"/);continue;}
 for(const meta of head.matchAll(/<meta\b[^>]*>/gi))if(/(?:name|http-equiv)=["'](?:robots|googlebot|bingbot|x-robots-tag)["']/i.test(meta[0]))assert(!/\b(?:noindex|nofollow|noai|none)\b/i.test(meta[0]),file);
 total++;
 }assert(total>30);
 assert.equal(read('dist/robots.txt'),read('src/robots.txt'));
 assert.equal(read('robots.txt'),read('src/robots.txt'));
 const xml=read('dist/sitemap.xml');assert(xml.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'));assert(xml.includes('https://technogalaxy.tech/author/hriduan-omor-siam/'));
});
test('Private desk and inert editor preview retain noindex; public Worker routes remain exempt',()=>{
 assert(read('cloudflare-admin/src/admin.html').includes('noindex,nofollow,noarchive'));
 assert(JSON.parse(read('dist/assets/article-preview.json')).html.includes('noindex,nofollow'));
 const worker=read('cloudflare-admin/src/worker.mjs');
 assert(worker.includes("'X-Robots-Tag': 'noindex, nofollow, noarchive'"));
 assert(worker.includes("'/news-sitemap.xml','/topics','/topics/','/api/ad-policy','/api/ad-policy/'"));
});

test('Crawler gate is part of the same CI validation as editorial publishing',()=>{
 const workflow=read('.github/workflows/publish.yml');
 assert(workflow.includes('npm test --prefix cloudflare-admin'));
 assert(workflow.includes('node --test automation/test-crawler-access.mjs'));
 assert(!workflow.includes('continue-on-error: true'));
});

test('HTTP headers distinguish actual public responses from the private desk',async()=>{
 // Exercise real Worker routing/header code without provisioning a private database.
 const {registerHooks}=await import('node:module');
 const hook=registerHooks({load(url,context,next){
  if(url.endsWith('/admin.html'))return {format:'module',shortCircuit:true,source:'export default '+JSON.stringify(fs.readFileSync(new URL(url),'utf8'))};
  return next(url,context);
 }});
 try{
  const {handleRequest}=await import('../cloudflare-admin/src/worker.mjs');
  const origin='https://technogalaxy.tech',env={SITE_ORIGIN:origin};
  for(const pathname of ['/topics','/topics/']){
   const response=await handleRequest(new Request(origin+pathname),env);
   assert.equal(response.status,301);assert.equal(response.headers.get('location'),origin+'/articles/#topics');
   assert.equal(response.headers.get('x-robots-tag'),null);assert.equal(response.headers.get('x-tg-desk'),null);
  }
  // A public route must not inherit private headers even on method errors.
  const xml=await handleRequest(new Request(origin+'/news-sitemap.xml',{method:'POST'}),env);
  assert.equal(xml.status,405);assert.equal(xml.headers.get('x-robots-tag'),null);
  for(const pathname of ['/muser_faw/','/muser_faw/preview','/cloudflare-admin/']){
   const response=await handleRequest(new Request(origin+pathname),env);
   assert.equal(response.status,404);assert.match(response.headers.get('x-robots-tag'),/noindex/);
   assert.match(response.headers.get('cache-control'),/no-store/);
  }
 }finally{hook.deregister();}
});

test('Sitemap entries resolve to canonical public documents, never private routes',()=>{
 const origin='https://technogalaxy.tech',xml=read('dist/sitemap.xml');
 const urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>new URL(x[1].replaceAll('&amp;','&')));
 assert(urls.length>0);assert.equal(new Set(urls.map(u=>u.href)).size,urls.length);
 for(const url of urls){
  assert.equal(url.origin,origin);assert(!/^\/(?:muser_faw|cloudflare-admin|api|drafts)(?:\/|$)/.test(url.pathname));
  const rel=url.pathname.replace(/^\//,'');
  let file=path.join(fileURLToPath(new URL('dist/',root)),rel);
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  assert(fs.existsSync(file),url.href+': missing public document');
  const html=fs.readFileSync(file,'utf8');assert(html.includes('rel="canonical" href="'+url.href+'"'),url.href+': canonical mismatch');
 }
});

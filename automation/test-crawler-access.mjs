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
test('All generated public HTML heads lack restrictive crawler meta directives',()=>{
 function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
 let total=0;for(const file of walk(fileURLToPath(new URL('dist/',root))).filter(x=>x.endsWith('.html'))){
 const head=fs.readFileSync(file,'utf8').split('</head>')[0];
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

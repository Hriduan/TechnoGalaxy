#!/usr/bin/env node
// Exhaustive local audit of the built public artifact. Read-only.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),out=path.join(root,'dist'),origin='https://technogalaxy.tech';
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(f=>f.isDirectory()?walk(path.join(d,f.name)):[path.join(d,f.name)]);
const titles=new Map(),descriptions=new Map(),schemas=h=>[...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(x=>JSON.parse(x[1]));
let htmlCount=0,redirects=0,articles=0;
for(const file of walk(out).filter(f=>f.endsWith('.html'))){
 const route=path.relative(out,file).replaceAll('\\','/'),html=fs.readFileSync(file,'utf8'),cs=[...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];assert.equal(cs.length,1,route+': one canonical');
 const redir=html.includes('http-equiv="refresh"');if(redir)redirects++;else if(route!=='404.html')assert.equal(cs[0][1],origin+'/'+route.replace(/index\.html$/,''),route+': self canonical');
 for(const [map,value,label] of [[titles,html.match(/<title>([^<]+)<\/title>/)?.[1],'title'],[descriptions,html.match(/<meta name="description" content="([^"]+)"/)?.[1],'description']]){assert(value,route+': missing '+label);assert(!map.has(value),route+': duplicate '+label+' with '+map.get(value));map.set(value,route);}
 const data=schemas(html),article=data.find(x=>x['@type']==='NewsArticle');
 if(article){articles++;const p=JSON.parse(fs.readFileSync(path.join(root,article.image[0].replace(origin+'/','').split('/images/')[0],'article.json')));assert.equal(article.datePublished,p.datePublished);assert.equal(article.dateModified,p.dateModified);assert.equal(article.author['@type'],'Person');assert.equal((html.match(/<meta name="robots"/g)||[]).length,1);assert(html.includes('max-image-preview:large, max-snippet:-1, max-video-preview:-1'));const crumbs=data.find(x=>x['@type']==='BreadcrumbList');assert.deepEqual(crumbs.itemListElement.map(x=>x.name),['Home','Articles',p.title]);assert.equal(crumbs.itemListElement[2].item,cs[0][1]);assert(html.includes('<link rel="preload" as="image"'));assert(html.includes('fetchpriority="high"'));assert.equal(html.includes('data-last-modified'),Date.parse(p.dateModified)>Date.parse(p.datePublished));}
 // Every image reserves its intrinsic size, including responsive picture fallback.
 for(const im of html.matchAll(/<img\b([^>]+)>/g)){assert(/\bwidth="[1-9]\d*"/.test(im[1]),route+': image width');assert(/\bheight="[1-9]\d*"/.test(im[1]),route+': image height');}
 htmlCount++;
}
const sitemap=fs.readFileSync(path.join(out,'sitemap.xml'),'utf8'),urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]);assert.equal(new Set(urls).size,urls.length);
const bundles=fs.readdirSync(path.join(root,'blogposts')).filter(d=>fs.existsSync(path.join(root,'blogposts',d,'article.json'))).map(d=>JSON.parse(fs.readFileSync(path.join(root,'blogposts',d,'article.json'))));
const published=bundles.filter(p=>!p.redirectTo);
for(const p of published)assert(urls.includes(origin+'/blogposts/'+(p.publicSlug||p.slug)+'/'),p.slug+': sitemap omission');
for(const p of bundles.filter(article=>article.redirectTo)){
 const target=published.find(article=>article.slug===p.redirectTo);assert(target,p.slug+': redirect target missing');
 const targetSlug=target.publicSlug||target.slug,redirect=fs.readFileSync(path.join(out,'blogposts',p.slug,'index.html'),'utf8');
 assert(redirect.includes(`http-equiv="refresh" content="0;url=../../blogposts/${targetSlug}/"`),p.slug+': redirect destination mismatch');
 assert(redirect.includes(`<link rel="canonical" href="${origin}/blogposts/${targetSlug}/">`),p.slug+': redirect canonical mismatch');
 assert(!urls.includes(origin+'/blogposts/'+p.slug+'/'),p.slug+': redirect must not be in sitemap');
}
assert.equal(urls.filter(u=>u.startsWith(origin+'/blogposts/')).length,published.length);
for(const route of ['/','/articles/','/updates/','/students/','/author/hriduan-omor-siam/','/about/','/editorial/','/contact/','/privacy/','/terms/','/corrections/'])assert(urls.includes(origin+route),route);
console.log(`PASS: ${htmlCount} HTML documents; ${redirects} preserved redirect documents; zero missing/duplicate/conflicting canonicals or duplicate titles/descriptions; ${articles} NewsArticle + BreadcrumbList pages; intrinsic image dimensions and priority covers; ${urls.length} sitemap URLs include exactly ${published.length} published articles.`);

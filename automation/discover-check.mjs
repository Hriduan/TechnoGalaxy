#!/usr/bin/env node
// Dependency-free integration check, including a NEW article in a disposable copy only.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),out=path.join(root,'dist'),profile=JSON.parse(fs.readFileSync(path.join(root,'src/author.json')));
const schema=html=>[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(x=>JSON.parse(x[1]));
const robots=html=>[...html.matchAll(/<meta\s+name="robots"\s+content="([^"]+)"/gi)];
const slots=['article-after-cover','article-section-4','article-section-8','article-sidebar','article-after-reading','page-close'];
let articleCount=0;
for(const dir of fs.readdirSync(path.join(root,'blogposts'))){const source=path.join(root,'blogposts',dir,'article.json');if(!fs.existsSync(source))continue;const post=JSON.parse(fs.readFileSync(source)),html=fs.readFileSync(path.join(out,'blogposts',post.publicSlug||post.slug,'index.html'),'utf8');const data=schema(html).find(x=>x['@type']==='NewsArticle');assert(data,post.slug);assert.deepEqual(data.author,{'@type':'Person',name:profile.name,url:'https://technogalaxy.tech/author/hriduan-omor-siam/'});assert.equal(robots(html).length,1);assert.equal(robots(html)[0][1],'max-image-preview:large, max-snippet:-1, max-video-preview:-1');assert.equal(data.image[0],'https://technogalaxy.tech/'+post.image);for(const slot of slots)assert.equal(html.split('data-ad-slot="'+slot+'"').length-1,1,post.slug+': '+slot);articleCount++;}
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(dir,x.name)):[path.join(dir,x.name)]);}
let htmlCount=0;for(const file of walk(out).filter(x=>x.endsWith('.html'))){const html=fs.readFileSync(file,'utf8');assert(robots(html).length<=1,file);const popup=html.match(/<dialog class="privacy-dialog"[\s\S]*?<\/dialog>/)?.[0];if(popup){const text=popup.replace(/<[^>]*>/g,'');assert(!/adsense|adsterra/i.test(text),'Provider brand in permission popup '+file);}htmlCount++;}
const author=fs.readFileSync(path.join(out,'author/hriduan-omor-siam/index.html'),'utf8');assert(author.includes(profile.bio));assert.deepEqual(schema(author).find(x=>x['@type']==='Person').sameAs,profile.sameAs);
const sitemap=fs.readFileSync(path.join(out,'sitemap.xml'),'utf8');assert(sitemap.includes('/author/hriduan-omor-siam/'));assert(!sitemap.includes('<loc>https://technogalaxy.tech/topics/</loc>'));assert(fs.readFileSync(path.join(out,'topics/index.html'),'utf8').includes('0;url=../articles/#topics'));
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'tg-discover-'));
try{
 for(const dir of ['src','blogposts'])fs.cpSync(path.join(root,dir),path.join(temp,dir),{recursive:true});
 fs.mkdirSync(path.join(temp,'automation'));fs.copyFileSync(path.join(root,'automation/build.mjs'),path.join(temp,'automation/build.mjs'));
 fs.mkdirSync(path.join(temp,'cloudflare-admin/src'),{recursive:true});fs.copyFileSync(path.join(root,'cloudflare-admin/src/discovery.mjs'),path.join(temp,'cloudflare-admin/src/discovery.mjs'));
 const bundle=fs.readdirSync(path.join(temp,'blogposts')).find(x=>fs.existsSync(path.join(temp,'blogposts',x,'article.json'))),post=JSON.parse(fs.readFileSync(path.join(temp,'blogposts',bundle,'article.json')));
 for(const key of ['image','thumbnail'])if(post[key])post[key]=post[key].replace('blogposts/'+bundle+'/','blogposts/readiness-new-article-test/');for(const image of post.images)for(const key of ['src','darkSrc','mobileSrc'])if(image[key])image[key]=image[key].replace('blogposts/'+bundle+'/','blogposts/readiness-new-article-test/');post.slug='readiness-new-article-test';delete post.publicSlug;post.datePublished=new Date(Date.now()-60000).toISOString();post.dateModified=post.datePublished;
 const dir=path.join(temp,'blogposts',post.slug);fs.mkdirSync(dir);fs.cpSync(path.join(temp,'blogposts',bundle,'images'),path.join(dir,'images'),{recursive:true});fs.writeFileSync(path.join(dir,'article.json'),JSON.stringify(post));
 execFileSync(process.execPath,['automation/build.mjs'],{cwd:temp,stdio:'pipe'});
 const html=fs.readFileSync(path.join(temp,'dist/blogposts',post.slug,'index.html'),'utf8'),data=schema(html).find(x=>x['@type']==='NewsArticle');assert(data);assert.equal(data.author.name,profile.name);assert.equal(robots(html).length,1);assert(fs.readFileSync(path.join(temp,'dist/news-sitemap.xml'),'utf8').includes('/blogposts/'+post.slug+'/'));
 console.log('PASS: isolated NEW article uses NewsArticle + Person + one robots tag and enters News sitemap. No test article published.');
}finally{fs.rmSync(temp,{recursive:true,force:true});}
console.log(`PASS: ${articleCount} existing articles; six fixed article ad slots each; ${htmlCount} HTML pages without duplicate robots; provider-free popup labels; author and topic integration.`);

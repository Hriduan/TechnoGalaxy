#!/usr/bin/env node
// Dependency-free integration check, including a NEW article in a disposable copy only.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),out=path.join(root,'dist'),profile=JSON.parse(fs.readFileSync(path.join(root,'src/author.json')));
const schema=html=>[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(x=>JSON.parse(x[1]));
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const robots=html=>[...html.matchAll(/<meta\s+name="robots"\s+content="([^"]+)"/gi)];
const slots=['article-after-cover','article-section-4','article-section-8','article-sidebar','article-after-reading','page-close'];
let articleCount=0;
for(const dir of fs.readdirSync(path.join(root,'blogposts'))){const source=path.join(root,'blogposts',dir,'article.json');if(!fs.existsSync(source))continue;const post=JSON.parse(fs.readFileSync(source));if(post.redirectTo)continue;const html=fs.readFileSync(path.join(out,'blogposts',post.publicSlug||post.slug,'index.html'),'utf8');const data=schema(html).find(x=>x['@type']==='NewsArticle');assert(data,post.slug);const name=post.byline?.name||profile.name,organization=post.byline?.organization||profile.organizationName||'TechnoGalaxy';assert.deepEqual(data.author,{'@type':'Person',name,...(name===profile.name?{url:'https://technogalaxy.tech/author/hriduan-omor-siam/'}:{}),...(post.byline?.organization||organization!=='TechnoGalaxy'?{affiliation:{'@type':'Organization',name:organization}}:{})});assert.equal(robots(html).length,1);assert.equal(robots(html)[0][1],'max-image-preview:large, max-snippet:-1, max-video-preview:-1');assert.equal(data.image[0],'https://technogalaxy.tech/'+post.image);for(const slot of slots)assert.equal(html.split('data-ad-slot="'+slot+'"').length-1,1,post.slug+': '+slot);articleCount++;}
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(dir,x.name)):[path.join(dir,x.name)]);}
let htmlCount=0;for(const file of walk(out).filter(x=>x.endsWith('.html'))){const html=fs.readFileSync(file,'utf8');assert(robots(html).length<=1,file);const popup=html.match(/<dialog class="privacy-dialog"[\s\S]*?<\/dialog>/)?.[0];if(popup){const text=popup.replace(/<[^>]*>/g,'');assert(!/adsense|adsterra/i.test(text),'Provider brand in permission popup '+file);}htmlCount++;}
const author=fs.readFileSync(path.join(out,'author/hriduan-omor-siam/index.html'),'utf8');assert(author.includes(esc(profile.bio)));assert.deepEqual(schema(author).find(x=>x['@type']==='Person').sameAs,profile.sameAs);
const sitemap=fs.readFileSync(path.join(out,'sitemap.xml'),'utf8');assert(sitemap.includes('/author/hriduan-omor-siam/'));assert(!sitemap.includes('<loc>https://technogalaxy.tech/topics/</loc>'));assert(fs.readFileSync(path.join(out,'topics/index.html'),'utf8').includes('0;url=../articles/#topics'));
// The topic hub is retired: only the journal owns the compact topic section.
const topicRedirect=fs.readFileSync(path.join(out,'topics/index.html'),'utf8');
assert(topicRedirect.includes('<link rel="canonical" href="https://technogalaxy.tech/articles/">'));
assert(!topicRedirect.includes('content="noindex'));
assert(!topicRedirect.includes('data-post-card'));
for(const file of walk(out).filter(x=>x.endsWith('.html'))){
 const html=fs.readFileSync(file,'utf8');
 for(const nav of [html.match(/<nav id="mobile-nav"[\s\S]*?<\/nav>/)?.[0],html.match(/<footer[\s\S]*?<\/footer>/)?.[0]])if(nav)assert(!nav.includes('>Browse topics</a>'),file);
}
const journal=fs.readFileSync(path.join(out,'articles/index.html'),'utf8');assert(journal.includes('id="topics"'));assert(journal.includes('class="journal-topics"'));
console.log('PASS: no duplicate Browse topics navigation; old topic hub is crawlable redirect with journal canonical; journal topic section retained.');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'tg-discover-'));
try{
 for(const dir of ['src','blogposts'])fs.cpSync(path.join(root,dir),path.join(temp,dir),{recursive:true});
 fs.mkdirSync(path.join(temp,'automation'));for(const f of ['build.mjs','author-image.mjs','convert-profile.py','site-policy.mjs','sitemap.mjs','validate-source.mjs','prune-public.mjs'])fs.copyFileSync(path.join(root,'automation',f),path.join(temp,'automation',f));
 fs.mkdirSync(path.join(temp,'cloudflare-admin/src'),{recursive:true});fs.copyFileSync(path.join(root,'cloudflare-admin/src/discovery.mjs'),path.join(temp,'cloudflare-admin/src/discovery.mjs'));
 const bundle=fs.readdirSync(path.join(temp,'blogposts')).find(x=>{const file=path.join(temp,'blogposts',x,'article.json');return fs.existsSync(file)&&!JSON.parse(fs.readFileSync(file,'utf8')).redirectTo;}),post=JSON.parse(fs.readFileSync(path.join(temp,'blogposts',bundle,'article.json')));
 for(const key of ['image','thumbnail'])if(post[key])post[key]=post[key].replace('blogposts/'+bundle+'/','blogposts/readiness-new-article-test/');for(const image of post.images)for(const key of ['src','darkSrc','mobileSrc'])if(image[key])image[key]=image[key].replace('blogposts/'+bundle+'/','blogposts/readiness-new-article-test/');post.slug='readiness-new-article-test';delete post.publicSlug;delete post.byline;post.datePublished=new Date(Date.now()-60000).toISOString();post.dateModified=post.datePublished;
 const dir=path.join(temp,'blogposts',post.slug);fs.mkdirSync(dir);fs.cpSync(path.join(temp,'blogposts',bundle,'images'),path.join(dir,'images'),{recursive:true});fs.writeFileSync(path.join(dir,'article.json'),JSON.stringify(post));
 execFileSync(process.execPath,['automation/build.mjs'],{cwd:temp,stdio:'pipe'});
 const html=fs.readFileSync(path.join(temp,'dist/blogposts',post.slug,'index.html'),'utf8'),data=schema(html).find(x=>x['@type']==='NewsArticle');assert(data);assert.equal(data.author.name,profile.name);assert.equal(robots(html).length,1);assert(fs.readFileSync(path.join(temp,'dist/news-sitemap.xml'),'utf8').includes('/blogposts/'+post.slug+'/'));
 // Exercise an optional profile picture and custom article attribution in this disposable copy only.
 post.byline={name:'Guest engineering author',organization:'Independent systems laboratory'};
 fs.writeFileSync(path.join(dir,'article.json'),JSON.stringify(post));
 const custom={...profile,organizationName:'TechnoGalaxy engineering desk',image:{src:'assets/images/author-profile-'+'a'.repeat(64)+'.png',alt:'Owner-selected TG artwork'}};
 const imagePath=path.join(temp,'src',custom.image.src);fs.mkdirSync(path.dirname(imagePath),{recursive:true});fs.copyFileSync(path.join(temp,'src/assets/icons/favicon.png'),imagePath);
 fs.writeFileSync(path.join(temp,'src/author.json'),JSON.stringify(custom));execFileSync(process.execPath,['automation/build.mjs'],{cwd:temp,stdio:'pipe'});
 const customHtml=fs.readFileSync(path.join(temp,'dist/blogposts',post.slug,'index.html'),'utf8'),customData=schema(customHtml).find(x=>x['@type']==='NewsArticle');
 assert.deepEqual(customData.author,{'@type':'Person',name:post.byline.name,affiliation:{'@type':'Organization',name:post.byline.organization}});assert(customHtml.includes('<span rel="author">Guest engineering author</span>'));assert(customHtml.includes(post.byline.organization));
 const profileHtml=fs.readFileSync(path.join(temp,'dist/author/hriduan-omor-siam/index.html'),'utf8');assert(profileHtml.includes('src="data:image/jpeg;base64,'));assert(profileHtml.includes('data-author-image-path="'+custom.image.src.replace(/\.png$/,'.jpg')+'"'));assert(fs.existsSync(path.join(temp,'dist',custom.image.src.replace(/\.png$/,'.jpg'))));assert.equal(schema(profileHtml).find(x=>x['@type']==='Person').worksFor.name,custom.organizationName);assert.equal(schema(profileHtml).find(x=>x['@type']==='Person').image,'https://technogalaxy.tech/'+custom.image.src.replace(/\.png$/,'.jpg'));assert(!profileHtml.split('<section class="section author-articles"')[1].split('<script type="application/ld+json">')[0].includes('/blogposts/'+post.slug+'/'));
 const navigation=[...customHtml.matchAll(/<nav class="nav"[\s\S]*?<\/nav>/g)][0][0];const footer=customHtml.match(/<footer[\s\S]*?<\/footer>/)[0];for(const href of [...navigation.matchAll(/href="([^"]+)"/g)].map(x=>x[1]))assert(footer.includes('href="'+href+'"'),'Missing header shortcut in footer: '+href);
 fs.writeFileSync(path.join(temp,'src/author.json'),JSON.stringify({...custom,image:null}));execFileSync(process.execPath,['automation/build.mjs'],{cwd:temp,stdio:'pipe'});
 const restored=fs.readFileSync(path.join(temp,'dist/author/hriduan-omor-siam/index.html'),'utf8');assert(restored.includes('src="../../assets/icons/mark.svg"'));assert(!('image' in schema(restored).find(x=>x['@type']==='Person')));
 console.log('PASS: optional profile artwork, removal-to-logo fallback, custom article Person/organisation, correct author archive and header/footer shortcut parity.');
 // Removal must also rebuild both sitemaps and the final artifact, without stale entries.
 fs.rmSync(dir,{recursive:true,force:true});execFileSync(process.execPath,['automation/build.mjs'],{cwd:temp,stdio:'pipe'});
 for(const name of ['sitemap.xml','news-sitemap.xml'])assert(!fs.readFileSync(path.join(temp,'dist',name),'utf8').includes('/blogposts/readiness-new-article-test/'));
 assert(!fs.existsSync(path.join(temp,'dist/blogposts/readiness-new-article-test/index.html')));
 assert(!fs.existsSync(path.join(temp,'blogposts/readiness-new-article-test/index.html')));
 assert(!fs.existsSync(path.join(temp,'posts/readiness-new-article-test/index.html')));
 console.log('PASS: isolated article addition/removal updates both sitemaps and final artifact. No test article published.');
}finally{fs.rmSync(temp,{recursive:true,force:true});}
console.log(`PASS: ${articleCount} existing articles; six fixed article ad slots each; ${htmlCount} HTML pages without duplicate robots; provider-free popup labels; author and topic integration.`);

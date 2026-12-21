import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {productionOrigin, publicRoute, ORIGIN, xmlEscape} from './site-policy.mjs';
import {createSitemap} from './sitemap.mjs';
import {prunePublic} from './prune-public.mjs';
import {validateArticle, rejectSymlinks} from './validate-source.mjs';

test('Production origin rejects foreign, preview, www, credential, query and path overrides',()=>{
  assert.equal(productionOrigin(ORIGIN+'/'),ORIGIN);
  assert.equal(productionOrigin(ORIGIN,ORIGIN+'/'),ORIGIN);
  for(const bad of ['http://technogalaxy.tech','https://www.technogalaxy.tech','https://preview.example','https://technogalaxy.tech/path','https://technogalaxy.tech?x=1','https://user@technogalaxy.tech','']) assert.throws(()=>productionOrigin(ORIGIN,bad),/SITE_URL/);
  assert.throws(()=>productionOrigin('https://other.example'),/siteUrl/);
});
test('Canonical routes reject traversal, parameters, uppercase and malformed slashes',()=>{
  assert.equal(publicRoute(''),ORIGIN+'/');assert.equal(publicRoute('topics/ai/'),ORIGIN+'/topics/ai/');
  for(const bad of ['../','/topics/','topics//ai/','topics/AI/','contact/?article=x','a%2fb/','a'])assert.throws(()=>publicRoute(bad),/route/);
  assert.equal(xmlEscape('a&<>"\''),'a&amp;&lt;&gt;&quot;&apos;');
});
test('Sitemap uses rendered eligibility, reliable dates, duplicates and self canonical safeguards',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tg-sitemap-'));
  const put=(route,extra='',canonical=publicRoute(route))=>{fs.mkdirSync(path.join(dir,route),{recursive:true});fs.writeFileSync(path.join(dir,route,'index.html'),`<head><link rel="canonical" href="${canonical}">${extra}</head>`)};
  try {
    put('');put('contact/');put('private/','<meta name="robots" content="noindex, follow">');put('moved/','<meta http-equiv="refresh" content="0;url=/">');put('404/');
    let xml=createSitemap(dir,['','contact/','private/','moved/','404/']);assert.equal((xml.match(/<loc>/g)||[]).length,2);assert(!xml.includes('lastmod'));assert(!xml.includes('private/'));
    const date='2026-10-22T12:00:00Z';assert(createSitemap(dir,['contact/'],new Map([['contact/',date]])).includes(`<lastmod>${date}</lastmod>`));
    assert.throws(()=>createSitemap(dir,['','']),/Duplicate/);assert.throws(()=>createSitemap(dir,['contact/'],new Map([['contact/','not-a-date']])),/lastmod/);
    put('contact/','',ORIGIN+'/');assert.throws(()=>createSitemap(dir,['contact/']),/canonical/);
    fs.rmSync(path.join(dir,'contact/index.html'));assert.throws(()=>createSitemap(dir,['contact/']),/ENOENT/);
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
test('Publisher input errors identify file and field without rejecting valid Unicode or numeric citation IDs',()=>{
  const dir=fs.readdirSync('blogposts').find(x=>fs.existsSync(`blogposts/${x}/article.json`));const file=`blogposts/${dir}/article.json`;
  const p=JSON.parse(fs.readFileSync(file)),cfg=JSON.parse(fs.readFileSync('src/config.json'));validateArticle(p,file,cfg.categories);
  validateArticle({...p,title:'日本語 — engineering & technology'},file,cfg.categories);
  validateArticle({...p,images:[]},file,cfg.categories); // valid cover-only article
  validateArticle({...p,redirectTo:'valid-article-target'},file,cfg.categories);
  for(const [field,value] of [['images',undefined],['sections',[]],['dateModified','2026-01-01'],['slug','../outside'],['redirectTo',p.slug],['category','__proto__']])assert.throws(()=>validateArticle({...p,[field]:value},file,cfg.categories),e=>e.message.includes(file)&&e.message.includes(field));
});
test('Publishing rejects symlinks before copying source assets',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tg-symlink-'));
  try{fs.symlinkSync(os.tmpdir(),path.join(dir,'external'));assert.throws(()=>rejectSymlinks(dir),/symlink/)}finally{fs.rmSync(dir,{recursive:true,force:true})}
});

test('Stale public pruning cannot delete source files, outside paths or hand-authored pages',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'tg-prune-'));
 try{
  fs.mkdirSync(path.join(root,'blogposts/old'),{recursive:true});fs.writeFileSync(path.join(root,'blogposts/old/article.json'),'{}');fs.writeFileSync(path.join(root,'blogposts/old/index.html'),'<style data-design-release="abc">');
  fs.mkdirSync(path.join(root,'about'));fs.writeFileSync(path.join(root,'about/index.html'),'hand authored');
  assert.deepEqual(prunePublic(root,['blogposts/old/index.html','blogposts/old/article.json','../outside','about/index.html'],[]),['blogposts/old/index.html']);
  assert(fs.existsSync(path.join(root,'blogposts/old/article.json')));assert(fs.existsSync(path.join(root,'about/index.html')));
 }finally{fs.rmSync(root,{recursive:true,force:true})}
});

test('Motion remains opt-out and decorative shortcut icons cannot force the narrow-screen CTA visible',()=>{
 const css=fs.readFileSync('src/client/styles.css','utf8'),motion=fs.readFileSync('src/client/motion.js','utf8');
 assert.match(css,/@media\(max-width:1100px\)\{\.actions>\.feed-button\.tg-icon-link\{display:none!important\}\}/);
 assert.match(css,/html\[data-motion=paused\]\{scroll-behavior:auto!important\}/);
 assert.match(motion,/prefers-reduced-motion:reduce/);assert.match(motion,/localStorage.setItem\('tg-motion'/);
 assert(!css.includes('opacity:0;/* reveal */'));
});

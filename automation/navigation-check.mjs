#!/usr/bin/env node
/** Run after npm run build. Read-only reader-navigation regression checks. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const cfg=JSON.parse(read('src/config.json'));
const home=read('dist/index.html'),archive=read('dist/articles/index.html');
const app=read('src/client/app.js');
for(const category of Object.keys(cfg.categories)){
 assert(home.includes(`class="filter" href="topics/${category}/"`),`Home topic chip must navigate: ${category}`);
 assert(archive.includes(`data-filter="${category}" aria-pressed="false"`),`Archive needs topic filter: ${category}`);
 const topic=read(`dist/topics/${category}/index.html`);
 assert(topic.includes('data-reader-back'),'Topic missing back link');
}
assert(archive.includes('data-archive-extra hidden'),'Filters must include off-page articles');
assert(app.includes("history.back()"),'Back handler missing');
assert(app.includes('ref.origin===location.origin'),'Back must not send direct-entry visitors to an unrelated origin');
assert(app.includes("history.replaceState"),'Filter URL persistence missing');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
let pages=0,articles=0;
for(const file of walk(path.join(root,'dist'))){
 if(!file.endsWith('.html'))continue;
 const html=fs.readFileSync(file,'utf8');pages++;
 if(html.includes('<body data-page="article">')){
  assert.equal((html.match(/data-reader-back/g)||[]).length,2,'Article must have top and end-of-reading back links');articles++;
 }
 const text=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<[^>]*>/g,' ').replace(/journal\.example/g,'technical-example');
 assert(!/\b(?:journal|stories)\b/i.test(text),'Old publication wording in '+path.relative(root,file));
}
assert(articles>0);console.log(`PASS: ${pages} pages; ${articles} articles; home topic links, archive filters, back-link coverage and publication terminology.`);

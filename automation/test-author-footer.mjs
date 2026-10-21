import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {validateAuthor,authorBadge,personSchema} from '../cloudflare-admin/src/discovery.mjs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const profile=JSON.parse(read('src/author.json'));
const picture={src:'assets/images/author-profile-'+'a'.repeat(64)+'.jpg',alt:'Author portrait'};
const custom={mode:'custom',portraitText:'CEO & Founder · TechnoGalaxy',logoText:'TechnoGalaxy · Publication mark'};
test('Existing author profiles remain compatible without a badge property',()=>{
 const legacy={...profile};delete legacy.badge;assert.deepEqual(validateAuthor(legacy),legacy);
 assert.equal(authorBadge({...legacy,image:null}),'TechnoGalaxy · Publication mark');
 assert.equal(authorBadge({...legacy,image:picture}),'CEO and Founder · TechnoGalaxy');
});
test('Custom badge follows the picture/logo state and never changes Person schema',()=>{
 const logo=validateAuthor({...profile,image:null,badge:custom});assert.equal(authorBadge(logo),custom.logoText);
 const portrait=validateAuthor({...profile,image:picture,badge:custom});assert.equal(authorBadge(portrait),custom.portraitText);
 assert.deepEqual(personSchema(portrait,'https://technogalaxy.tech'),personSchema({...portrait,badge:undefined},'https://technogalaxy.tech'));
 assert.equal(authorBadge({...portrait,badge:{mode:'auto'}}),'CEO and Founder · TechnoGalaxy');
});
test('Badge validation bounds both labels and rejects malformed, empty custom or control-character inputs',()=>{
 for(const badge of [null,[],{mode:'other'}, {...custom,portraitText:''},{...custom,logoText:'  '},{...custom,portraitText:'x'.repeat(81)},{...custom,logoText:1},{...custom,portraitText:'bad\nlabel'},{...custom,logoText:'bad\u202elabel'}])assert.throws(()=>validateAuthor({...profile,badge}));
 assert.equal(validateAuthor({...profile,badge:{mode:'auto',portraitText:'',logoText:''}}).badge.mode,'auto');
 assert.equal(validateAuthor({...profile,badge:{...custom,portraitText:'  Plain text  '}}).badge.portraitText,'Plain text');
});
test('Public author template has one escaped floating badge and no duplicate identity caption',()=>{
 const s=read('automation/build.mjs');assert(s.includes('data-author-badge>${esc(authorBadge(author))}'));
 assert(!s.includes("'TECHNOGALAXY · AUTHOR IDENTITY'"));assert(!s.includes("?'AUTHOR PROFILE'"));
 assert(s.includes('class="author-portrait"'));assert(s.includes('data-author-portrait-frame'));
});
test('Portrait animation keeps original sizes and timing, with teal colours and reduced-motion support',()=>{
 const s=read('src/client/styles.css');assert(s.includes('max-width:340px'));assert(s.includes('max-width:260px'));
 for(const marker of ['tg-author-float 6s ease-in-out infinite','tg-author-border-move 6s linear infinite','border-radius:26px','border-radius:24px','aspect-ratio:4/5','background-size:300% 300%','prefers-reduced-motion:reduce','data-motion=paused'])assert(s.includes(marker));
 assert(s.includes('linear-gradient(135deg,#17634b,#91e1c2,#51bfa4,#17634b)'));assert(s.includes('.author-portrait-badge{position:absolute'));
 assert(s.includes('bottom:-16px'));assert(s.includes('backdrop-filter:blur(8px)'));
});
test('Footer keeps content-safe social tracks, spanning newsletter and aligned navigation columns',()=>{
 const s=read('src/client/styles.css');assert(s.includes('repeat(2,minmax(max-content,1fr))'));
 assert(s.includes('min-width:max-content'));assert(s.includes('.social-actions .newsletter-button{grid-column:1 / -1;width:100%!important'));
 assert(s.includes('minmax(320px,.95fr) minmax(0,2fr)'));assert(s.includes('@media(max-width:359px)'));
 const b=read('automation/build.mjs');for(const url of ['https://www.facebook.com/profile.php?id=61595187130938','https://www.instagram.com/thetechnogalaxy/','https://technogalaxy.substack.com/'])assert(b.includes(url));
});
test('Admin badge controls are plain text, preview immediately and preserve master-only authenticated endpoint',()=>{
 const s=read('cloudflare-admin/src/admin.html');for(const id of ['author-badge-mode','author-badge-portrait','author-badge-logo','author-badge-preview'])assert(s.includes('id="'+id+'"'));
 assert(s.includes("$('author-badge-preview').textContent="));assert(s.includes('profile.badge={mode:'));assert(s.includes('renderAuthorBadge();'));
 assert(read('cloudflare-admin/src/worker.mjs').includes("if(pathname===PREFIX+'/api/author'){requireMaster(user);"));
 for(const script of s.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(script[1]);
});
test('Built author page exposes exactly one badge and retains fixed canonical and Person schema',()=>{
 const s=read('dist/author/hriduan-omor-siam/index.html');assert.equal((s.match(/data-author-badge/g)||[]).length,1);
 assert(s.includes('https://technogalaxy.tech/author/hriduan-omor-siam/'));assert(s.includes('"@type":"Person"'));
 assert(s.includes('TechnoGalaxy · Publication mark'));assert(!s.includes('AUTHOR IDENTITY'));
});
test('Actual admin preview switches labels immediately and uses textContent for custom text',()=>{
 const source=read('cloudflare-admin/src/admin.html'),start=source.indexOf('function renderAuthorBadge(){'),end=source.indexOf("$('author-image-file').addEventListener",start);
 const ids=['author-badge-mode','author-badge-portrait','author-badge-logo','author-organizationName','author-jobTitle','author-badge-preview','author-preview-wrap','author-image-preview','author-image-alt','author-image-status'];
 const nodes=Object.fromEntries(ids.map(id=>[id,{value:'',dataset:{}}]));nodes['author-badge-mode'].value='auto';nodes['author-organizationName'].value='TechnoGalaxy';nodes['author-jobTitle'].value='CEO and Founder';
 const ctx=vm.createContext({$:(id)=>nodes[id]});vm.runInContext('let authorImage=null,authorImageUpload=null;'+source.slice(start,end),ctx);
 vm.runInContext('renderAuthorImage()',ctx);assert.equal(nodes['author-badge-preview'].textContent,'TechnoGalaxy · Publication mark');assert.equal(nodes['author-preview-wrap'].dataset.imageKind,'logo');
 vm.runInContext("authorImageUpload={data:'test'};renderAuthorImage()",ctx);assert.equal(nodes['author-badge-preview'].textContent,'CEO and Founder · TechnoGalaxy');
 nodes['author-badge-mode'].value='custom';nodes['author-badge-portrait'].value='<script>not executable</script>';nodes['author-badge-logo'].value='Our publication mark';vm.runInContext('renderAuthorBadge()',ctx);
 assert.equal(nodes['author-badge-preview'].textContent,'<script>not executable</script>');assert.equal(nodes['author-badge-portrait'].required,true);
 vm.runInContext('authorImageUpload=null;renderAuthorImage()',ctx);assert.equal(nodes['author-badge-preview'].textContent,'Our publication mark');
});

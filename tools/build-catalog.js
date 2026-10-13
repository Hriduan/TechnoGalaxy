// Run from the repository root: node tools/build-catalog.js
// Each games/<slug>/game.json is the source of truth. No hand-edited catalog.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = process.cwd();
const config = JSON.parse(fs.readFileSync('site.config.json', 'utf8'));
const siteUrl = process.env.SITE_URL || config.siteUrl;
if (siteUrl && !/^https?:\/\//.test(siteUrl)) throw Error('siteUrl must be an absolute HTTP(S) URL');
const origin = siteUrl ? siteUrl.replace(/\/$/, '') + '/' : '';
const escape = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jsonScript = value => JSON.stringify(value).replace(/</g, '\\u003c');
const games = fs.readdirSync('games', {withFileTypes:true}).filter(d => d.isDirectory() && fs.existsSync(`games/${d.name}/game.json`)).map(d => {
  const base = `games/${d.name}/`;
  const g = JSON.parse(fs.readFileSync(base + 'game.json', 'utf8'));
  if (!/^[a-z0-9-]+$/.test(d.name) || !/^[a-z0-9-]+$/.test(g.id)) throw Error(`Invalid slug/id: ${d.name}`);
  for (const key of ['name','short','description','category','players','difficulty','accent','cover','card','module']) if (typeof g[key] !== 'string' || !g[key]) throw Error(`${d.name}: missing ${key}`);
  if (!/^#[a-f0-9]{6}$/i.test(g.accent)) throw Error(`${d.name}: accent must be hex`);
  for (const key of ['cover','card','module']) {
    if (!/^[A-Za-z0-9_./-]+$/.test(g[key]) || g[key].includes('..') || path.isAbsolute(g[key]) || !fs.existsSync(base + g[key])) throw Error(`${d.name}: missing or unsafe ${key}`);
  }
  const shapes={
    'ember-pinball':'<circle cx="32" cy="22" r="12" fill="none"/><path d="M10 50L25 40M54 50L39 40" fill="none"/><circle cx="32" cy="52" r="4"/>',
    'jewel-cascade':'<path d="M32 6L54 26L32 58L10 26Z" fill="none"/><path d="M10 26H54M32 6L23 26L32 58L41 26Z" fill="none"/>',
    'aurora-glide':'<path d="M8 16Q26 4 38 18T56 14M8 28Q26 16 38 30T56 26M14 54L32 36L50 54Z" fill="none"/>',
    'nova-rally':'<rect x="10" y="6" width="44" height="52" rx="8" fill="none"/><path d="M10 32H54" fill="none"/><circle cx="24" cy="19" r="5" fill="none"/><circle cx="40" cy="45" r="5" fill="none"/>',
    'fruit-slice':'<path d="M17 38Q25 59 47 43Q45 20 27 23Z"/><path d="M30 22Q28 12 40 10" fill="none"/>',
    'sky-hop':'<path d="M12 36Q15 15 36 20Q50 19 48 35L58 39L48 43Q35 59 19 46Z"/><path d="M19 35L33 40L25 46" fill="none"/>',
    'sudoku':'<rect x="12" y="12" width="40" height="40" rx="5" fill="none"/><path d="M25 12V52M39 12V52M12 25H52M12 39H52" fill="none"/>',
    'tic-tac-toe':'<path d="M12 14L30 32M30 14L12 32" fill="none"/><circle cx="43" cy="43" r="12" fill="none"/>',
    'archery':'<circle cx="32" cy="32" r="22" fill="none"/><circle cx="32" cy="32" r="12" fill="none"/><path d="M32 32L55 9M45 9H55V19" fill="none"/>',
    'vector-run':'<circle cx="38" cy="13" r="5"/><path d="M18 23L29 21L41 33L54 33M34 24L27 40L12 51M27 40L42 48L48 58" fill="none"/>',
    'bike-racing':'<circle cx="15" cy="46" r="10" fill="none"/><circle cx="49" cy="46" r="10" fill="none"/><path d="M15 46L27 26L49 46H15M27 26H40L47 18H36" fill="none"/>',
    'gravity-shift':'<circle cx="32" cy="32" r="12" fill="none"/><path d="M10 10H54M10 54H54M32 5V16M26 12L32 18L38 12M32 48V59M26 52L32 46L38 52" fill="none"/>',
    'memory-circuit':'<rect x="8" y="8" width="20" height="20" rx="3" fill="none"/><rect x="36" y="8" width="20" height="20" rx="3" fill="none"/><rect x="8" y="36" width="20" height="20" rx="3" fill="none"/><rect x="36" y="36" width="20" height="20" rx="3" fill="none"/>',
    'prism-breaker':'<rect x="8" y="12" width="48" height="18" rx="3" fill="none"/><path d="M16 53H48M24 12V30M40 12V30" fill="none"/><circle cx="32" cy="41" r="4"/>',
    'orbit-defender':'<path d="M32 7L54 52L32 42L10 52Z" fill="none"/><path d="M32 21V38" fill="none"/>',
    'car-racing':'<path d="M19 8H45L52 24V52Q50 58 44 58H20Q14 58 12 52V24Z"/><path d="M21 19H43L46 31H18Z" fill="#10182b"/><path d="M18 49H25M39 49H46" fill="none"/>'
  };
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g fill="${g.accent}" stroke="${g.accent}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${shapes[g.id]||shapes['car-racing']}</g></svg>`;
  fs.mkdirSync('assets/icons/games',{recursive:true});fs.writeFileSync(`assets/icons/games/${g.id}.svg`,svg);
  const controlMatch=fs.readFileSync(base+g.module,'utf8').match(/"?controls"?:\s*("(?:[^"\\]|\\.)*")/);const controls=controlMatch?JSON.parse(controlMatch[1]):g.description;
  return {...g,controls,slug:d.name,cover:base+g.cover,card:base+g.card,thumb:base+'images/thumb.jpg',icon:`assets/icons/games/${g.id}.svg`,iconData:'data:image/svg+xml,'+encodeURIComponent(svg),module:base+g.module,url:base,playUrl:base+'play/'};
}).sort((a,b) => (a.order ?? 999) - (b.order ?? 999) || a.name.localeCompare(b.name));
if (!games.length || new Set(games.map(g=>g.id)).size !== games.length) throw Error('Catalog must have games with unique IDs');
fs.writeFileSync('assets/js/data.js', '// Generated by tools/build-catalog.js. Edit games/<slug>/game.json instead.\nwindow.GAMEVERSE_GAMES = '+jsonScript(games)+';\n');
fs.writeFileSync('assets/js/site-config.js', '// Generated from site.config.json.\nwindow.GAMEVERSE_CONFIG = '+jsonScript({...config,siteUrl:origin})+';\n');
const runtime=fs.readFileSync('tools/runtime.template.js','utf8').replace('__CATALOG__',jsonScript(games));
fs.writeFileSync('assets/js/runtime.js',runtime.replace('__REVISION__','source'));
const engine=fs.readFileSync('assets/js/games/engine.js','utf8');
const bundle=engine+'\n'+games.map(g=>fs.readFileSync(g.module,'utf8')).join('\n');
fs.writeFileSync('assets/js/game-bundle.js','// Generated: engine and all game registrations; no per-game download needed.\n'+bundle);
const templates = Object.fromEntries(['detail','play'].map(k=>[k,fs.readFileSync(`templates/${k}.html`,'utf8')]));
function page(g,kind) {
  const depth = kind==='play' ? '../../../' : '../../';
  const url = kind==='play' ? g.playUrl : g.url;
  const title = `${g.name}${kind==='play'?' — Play Free Online':' — Browser Game & How to Play'} | GameVerse`;
  const schema = {'@context':'https://schema.org','@type':'VideoGame',name:g.name,description:g.description,genre:g.category,gamePlatform:'Web browser',operatingSystem:'Any OS with a modern browser',playMode:'SinglePlayer',inLanguage:'en',isAccessibleForFree:true,...(origin?{url:origin+g.url,image:origin+g.cover}:{})};
  const description=kind==='play'?g.controls:g.description;
  const seo = `<meta name="description" content="${escape(description)}"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(g.description)}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(description)}">${origin?`<link rel="canonical" href="${origin+url}"><meta property="og:url" content="${origin+url}"><meta property="og:image" content="${origin+g.cover}"><meta name="twitter:image" content="${origin+g.cover}">`:''}<script type="application/ld+json">${jsonScript({"@context":"https://schema.org","@graph":[{...schema,"@id":(origin||"")+g.url,offers:{"@type":"Offer",price:0,priceCurrency:"USD"}},...(origin?[{"@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"GameVerse",item:origin},{"@type":"ListItem",position:2,name:"Game library",item:origin+"games.html"},{"@type":"ListItem",position:3,name:g.name,item:origin+g.url}]}]:[])]})}</script><script>window.GAMEVERSE_GAME_ID=${jsonScript(g.id)};</script>`;
  let html = templates[kind].replace(/<meta name="description"[^>]*>/g,'').replace('<head>','<head><base href="'+depth+'">').replace(/<title>[^<]*<\/title>/,`<title>${escape(title)}</title>`).replace('</head>',seo+'</head>');
  if (kind==='detail') html=html.replace('<main id="main" data-game-detail>',`<main id="main" data-game-detail><section class="page-intro"><p class="eyebrow">${escape(g.category)} · Instant browser game</p><h1>${escape(g.name)}</h1><p>${escape(g.description)}</p><a class="button" href="${g.playUrl}">Play ${escape(g.name)}</a><noscript><p>Enable JavaScript to play this game.</p></noscript></section>`);
    if(kind==='detail')html=html.replace('</main>',`<section class="content-section seo-guide" data-game-guide><h2>How to play ${escape(g.name)}</h2><p>${escape(g.controls)}</p><h2>Tips for a better run</h2><p>${escape(g.guide||g.description)}</p><h2>Free play on mobile and desktop</h2><p>${escape(g.name)} is a free ${escape(g.category.toLowerCase())} browser game. No account or download is needed for online play. Scores are saved on this device; offline availability depends on cached game files.</p><a class="text-link" href="${g.playUrl}">Start ${escape(g.name)} ↗</a></section></main>`);
  if(kind==='play')html=html.replace('Loading controls…',escape(g.controls));
  return html;
}
for (const g of games) {
  fs.mkdirSync(g.url+'play',{recursive:true});
  fs.writeFileSync(g.url+'index.html',page(g,'detail'));
  fs.writeFileSync(g.playUrl+'index.html',page(g,'play'));
}
const categories=[...new Set(games.map(g=>g.category))];const categorySlug=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
const pages=['','games/','about/','support/','privacy/',...categories.map(c=>'genres/'+categorySlug(c)+'/'),...games.flatMap(g=>[g.url,g.playUrl])];
fs.writeFileSync('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+(origin?pages.map(p=>`\n<url><loc>${escape(origin+p)}</loc></url>`).join(''):'')+'\n</urlset>\n');
fs.writeFileSync('robots.txt','User-agent: *\nAllow: /\n'+(origin?`Sitemap: ${origin}sitemap.xml\n`:''));
// Authored pages live in site/. Root HTML is a directly deployable generated mirror.
const out='_site';fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
for(const f of fs.readdirSync('site').filter(f=>f.endsWith('.html')))fs.copyFileSync(path.join('site',f),path.join(out,f));
const publicFiles=fs.readdirSync(root).filter(f=>/\.(json|xml|txt|webmanifest)$/.test(f)&&!['site.config.json','build.json'].includes(f));
for(const f of [...publicFiles,'.nojekyll','sw.js'])if(fs.existsSync(f))fs.cpSync(f,path.join(out,f),{recursive:true});
fs.cpSync('assets',out+'/assets',{recursive:true,filter:p=>!path.relative('assets',p).replaceAll('\\','/').startsWith('releases')});
fs.cpSync('games',out+'/games',{recursive:true});
const rootSEO={
 'index.html':['Free Browser Games — 16 Arcade & Puzzle Games | GameVerse','Play 16 free browser games: fruit slicing, racing, Sudoku, air hockey, pinball and match-three puzzles. No download or login. Mobile and desktop controls.'],
 'games.html':['Free Online Game Library — Arcade, Racing & Puzzles | GameVerse','Browse original free online games by genre. Play Fruit Slice Rush, Aurora Glide, Nova Rally, Ember Pinball and Jewel Cascade in your browser.'],
 'about.html':['About GameVerse — Original Free Browser Arcade','Learn about GameVerse, an independent browser arcade with original games, local personal bests, free restarts and player-first advertising.'],
 'support.html':['Browser Game Help — Controls, Offline Play & Loading | GameVerse','Get help with GameVerse controls, touch input, offline installation, saved scores, browser compatibility and game loading repair.'],
 'privacy.html':['Privacy Policy | GameVerse','Read the GameVerse privacy policy: local game saves, cookies, Google AdSense, Adsterra, consent choices and privacy contact details.']
};
function decorate(html,title,description,route,image='games/fruit-slice-rush/images/cover.jpg',schema){html=html.replace(/<title>[^<]*<\/title>/,`<title>${escape(title)}</title>`).replace(/<meta name="description"[^>]*>/g,'');const tags=`<meta name="description" content="${escape(description)}"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(description)}">${origin?`<link rel="canonical" href="${escape(origin+route)}"><meta property="og:url" content="${escape(origin+route)}"><meta property="og:image" content="${escape(origin+image)}"><meta name="twitter:image" content="${escape(origin+image)}">`:''}${schema?`<script type="application/ld+json">${jsonScript(schema)}</script>`:''}`;return html.replace('</head>',tags+'</head>');}
function staticCard(g){return `<article class="game-card"><a class="game-art" href="${g.playUrl}" aria-label="Play ${escape(g.name)}"><img src="${g.card}" alt="${escape(g.name)} ${escape(g.category.toLowerCase())} game artwork" loading="lazy" width="480" height="320"><span class="game-category">${escape(g.category.toUpperCase())}</span></a><div class="game-card-body"><h3><a href="${g.url}">${escape(g.name)}</a></h3><p>${escape(g.short)}</p><a class="text-link" href="${g.playUrl}">Play free ↗</a></div></article>`;}
const links=categories.map(c=>`<a href="genres/${categorySlug(c)}/">${escape(c)} games</a>`).join('');
for(const file of fs.readdirSync(out).filter(n=>n.endsWith('.html'))){const p=out+'/'+file;let html=fs.readFileSync(p,'utf8');html=html.replace('<div class="genre-links" data-genre-links></div>',`<div class="genre-links" data-genre-links>${links}</div>`);for(const marker of ['data-home-grid','data-game-grid'])html=html.replace(new RegExp(`<div([^>]*${marker}[^>]*)><\/div>`),`<div$1>${games.map(staticCard).join('')}</div>`);if(rootSEO[file]){const [title,desc]=rootSEO[file];const schema=file==='index.html'?{'@context':'https://schema.org','@type':'WebSite',name:'GameVerse',description:desc,...(origin?{url:origin}:{})}:file==='games.html'?{'@context':'https://schema.org','@type':'CollectionPage',name:'GameVerse game library',mainEntity:{'@type':'ItemList',itemListElement:games.map((g,i)=>({'@type':'ListItem',position:i+1,name:g.name,...(origin?{url:origin+g.url}:{})}))}}:undefined;html=decorate(html,title,desc,file==='index.html'?'':file.replace(/\.html$/,'/'),undefined,schema);}else if(['detail.html','play.html','repair.html','recover.html','offline.html','404.html'].includes(file))html=html.replace('</head>','<meta name="robots" content="noindex,follow"></head>');fs.writeFileSync(p,html);}
const genreDescriptions={Arcade:'Quick reflex games with score-chasing runs, fruit slicing, pinball, paddle rebounds and space survival.',Puzzle:'Thoughtful browser puzzles: Sudoku, shuffled memory pairs and colorful match-three gemstone cascades.',Racing:'Neon car and motorcycle racing games with steering, braking, rechargeable nitro and traffic dodging.',Sports:'Precision sports games: wind-aware archery and a reactive air-hockey rival with three difficulty levels.',Runner:'Timing games with double jumps or gravity switching, obstacles and collectible energy.',Casual:'Simple tap-to-play challenges with quick restarts and readable controls.',Strategy:'Short strategy games with deliberate choices, board tactics and free rematches.'};
const shell=fs.readFileSync('templates/detail.html','utf8');for(const category of categories){const route='genres/'+categorySlug(category)+'/',items=games.filter(g=>g.category===category),title=`Free ${category} Browser Games | GameVerse`,desc=genreDescriptions[category]||`Play free ${category.toLowerCase()} games in your browser.`;let html=shell.replace('<head>','<head><base href="../../">').replace('<main id="main" data-game-detail></main>',`<main id="main"><section class="page-intro" data-ad-top-after><a class="eyebrow" href="games.html">← ALL GAMES / ${escape(category.toUpperCase())}</a><h1>${escape(category.toUpperCase())}<br>GAMES.</h1><p>${escape(desc)}</p></section><section class="content-section"><div class="game-grid">${items.map(staticCard).join('')}</div></section><section class="content-section seo-guide"><h2>Play ${escape(category.toLowerCase())} games without a download</h2><p>These original games run on mobile and desktop browsers. Choose a game above to read its controls and tips, or start a free run directly. Personal bests stay on this device, and every game has free restarts. Offline play requires a previously cached build.</p><h2>Explore another playstyle</h2><div class="genre-links">${links}</div></section></main>`);html=decorate(html,title,desc,route,items[0].cover,{'@context':'https://schema.org','@type':'CollectionPage',name:title,description:desc});fs.mkdirSync(out+'/'+route,{recursive:true});fs.writeFileSync(out+'/'+route+'index.html',html);}

// GitHub serves 404.html at the missing URL; give its assets the actual site base.
if (fs.existsSync(out+'/404.html')) fs.writeFileSync(out+'/404.html', fs.readFileSync(out+'/404.html','utf8').replace('<base href="./">', '<base href="'+(origin || '/')+'">'));
// Clean directory routes work on GitHub Pages without rewrite rules.
const cleanRoutes=Object.fromEntries(fs.readdirSync('site').filter(f=>f.endsWith('.html')&&!['index.html','404.html'].includes(f)).map(f=>[f,f.replace(/\.html$/,'/') ]));
const cleanHref=value=>{
 const match=value.match(/^(index|games|about|support|privacy|offline|repair|recover|detail|play)\.html([?#].*)?$/);
 return match?(match[1]==='index'?'./':match[1]+'/')+(match[2]||''):value;
};
function rewriteHTML(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())rewriteHTML(p);else if(e.name.endsWith('.html')){
 let html=fs.readFileSync(p,'utf8').replace(/\b(href|action)="([^" ]+)"/g,(all,attr,value)=>`${attr}="${cleanHref(value)}"`);
 fs.writeFileSync(p,html);
}}}
rewriteHTML(out);
for(const [file,route] of Object.entries(cleanRoutes)){
 let html=fs.readFileSync(out+'/'+file,'utf8');
 html=html.replace(/<base[^>]*>/g,'').replace('<head>','<head><base href="../">');
 html=html.replace('<html lang="en"','<html data-gv-page="'+file+'" lang="en"');
 fs.mkdirSync(out+'/'+route,{recursive:true});fs.writeFileSync(out+'/'+route+'index.html',html);
 const target=origin+route;
 const redirect=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><link rel="canonical" href="${escape(target)}"><title>Redirecting | GameVerse</title><noscript><meta http-equiv="refresh" content="0;url=${route}"></noscript><script>const target=new URL(${jsonScript(route)},location.href);target.search=location.search;target.hash=location.hash;location.replace(target.href);</script></head><body><p>This page has moved. <a href="${route}">Continue to GameVerse</a>.</p></body></html>`;
 fs.writeFileSync(out+'/'+file,redirect);
}
// Clean URLs even when a directory's index.html is opened explicitly.
function normalizeIndexRoutes(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())normalizeIndexRoutes(p);else if(e.name==='index.html'){
 let html=fs.readFileSync(p,'utf8');html=html.replace('</head>',`<script>if(location.pathname.endsWith('/index.html'))location.replace(new URL('./',location.href).href+location.search+location.hash);</script></head>`);fs.writeFileSync(p,html);
}}}
normalizeIndexRoutes(out);

// Immutable release paths prevent an old service worker from supplying old JS/CSS.
const releaseHash=crypto.createHash('sha256');
function hashSource(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const p=path.join(dir,e.name);if(e.isDirectory())hashSource(p);else if(!['sw.js','robots.txt','sitemap.xml','build.json'].includes(e.name))releaseHash.update(p.slice(out.length+1)).update(fs.readFileSync(p));}}
hashSource(out);const revision=releaseHash.digest('hex').slice(0,12),release=`assets/releases/${revision}`;
fs.mkdirSync(out+'/'+release,{recursive:true});
for(const folder of ['js','css','icons','sprites'])fs.cpSync(out+'/assets/'+folder,out+'/'+release+'/'+folder,{recursive:true});
fs.mkdirSync(out+'/'+release+'/media');
const mediaMap=[];
for(const g of games)for(const kind of ['card','cover','thumb']){const dest=`${release}/media/${g.id}-${kind}.jpg`;fs.copyFileSync(out+'/'+g[kind],out+'/'+dest);mediaMap.push([g[kind],dest]);}
for(const folder of ['assets/js',release+'/js'])for(const file of ['runtime.js','data.js']){
  const p=out+'/'+folder+'/'+file;let code=fs.readFileSync(p,'utf8');for(const [from,to] of mediaMap)code=code.replaceAll(from,to);code=code.replace("GAMEVERSE_BUILD='source'",`GAMEVERSE_BUILD='${revision}'`);fs.writeFileSync(p,code);
}
function stamp(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())stamp(p);else if(e.name.endsWith('.html')){
 let html=fs.readFileSync(p,'utf8').replaceAll('assets/js/',release+'/js/').replaceAll('assets/css/',release+'/css/');
 for(const [from,to] of mediaMap)html=html.replaceAll(from,to);
 html=html.replace('</head>',`<meta name="gv-build" content="${revision}"></head>`);fs.writeFileSync(p,html);
}}}
stamp(out);fs.writeFileSync(out+'/build.json',JSON.stringify({revision,games:games.length,release,entry:'index.html'}));
const list=[];
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(!['sw.js','robots.txt','sitemap.xml','build.json','ad-providers.json'].includes(e.name))list.push(p.slice(out.length+1).replaceAll('\\','/'));}}
walk(out);list.sort();
const hash=crypto.createHash('sha256');for(const f of list)hash.update(f).update(fs.readFileSync(path.join(out,f)));
const sw=fs.readFileSync('tools/service-worker.template.js','utf8').replace('__BUILD_VERSION__',hash.digest('hex').slice(0,16)).replace('/* BUILD_FILES */ []',JSON.stringify(list));
fs.writeFileSync(out+'/sw.js',sw);
fs.writeFileSync('sw.js',sw);
for(const f of fs.readdirSync(out).filter(f=>fs.statSync(path.join(out,f)).isFile()))fs.copyFileSync(path.join(out,f),path.join(root,f));
fs.rmSync('assets/releases',{recursive:true,force:true});fs.cpSync(out+'/assets/releases','assets/releases',{recursive:true});
for(const g of games)for(const route of [g.url,g.playUrl])fs.copyFileSync(out+'/'+route+'index.html',route+'index.html');
for(const route of Object.values(cleanRoutes)){fs.mkdirSync(route,{recursive:true});fs.copyFileSync(out+'/'+route+'index.html',route+'index.html');}
fs.rmSync('genres',{recursive:true,force:true});fs.cpSync(out+'/genres','genres',{recursive:true});
console.log(`Built ${games.length} games, ${games.length*2} clean pages, ${list.length} offline files into _site/`);
if(!origin)console.warn('No SITE_URL yet: canonical URLs and sitemap entries will be generated automatically in GitHub Actions.');

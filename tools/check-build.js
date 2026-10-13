// Zero-dependency checks for the published files. Run after build-catalog.js.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context={window:{}};vm.runInNewContext(fs.readFileSync('_site/assets/js/data.js','utf8'),context);
const games=context.window.GAMEVERSE_GAMES, errors=[];
for(const g of games){for(const f of [g.cover,g.card,g.module,g.url+'index.html',g.playUrl+'index.html'])if(!fs.existsSync('_site/'+f))errors.push('Missing '+f);
 for(const route of [g.url,g.playUrl]){const html=fs.readFileSync('_site/'+route+'index.html','utf8');if(!html.includes('application/ld+json')||!html.includes('VideoGame'))errors.push(route+': missing schema');if(!html.includes('GAMEVERSE_GAME_ID'))errors.push(route+': no game ID');}
}
const list=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?list(path.join(dir,e.name)):[path.join(dir,e.name)]);
for(const f of list('_site').filter(f=>f.endsWith('.html'))){const html=fs.readFileSync(f,'utf8'),base=html.match(/<base href="([^"]+)"/)?.[1];const dir=base && /^(https?:|\/)/.test(base)?path.resolve("_site"):base?path.resolve(path.dirname(f),base):path.dirname(f);
 for(const [,attr,url] of html.replace(/<base[^>]+>/g, "").matchAll(/\b(src|href)="([^"#]+)"/g)){
  if(/^(https?:|data:|mailto:|tel:|javascript:)/.test(url))continue;
  const clean=url.split(/[?#]/)[0];if(!clean)continue;
  let dest=path.resolve(dir,clean);if(fs.existsSync(dest)&&fs.statSync(dest).isDirectory())dest=path.join(dest,'index.html');if(!fs.existsSync(dest))errors.push(`${f}: ${attr} ${url}`);
 }
}
const manifest=JSON.parse(fs.readFileSync('_site/manifest.webmanifest','utf8'));for(const i of manifest.icons)if(!fs.existsSync('_site/'+i.src))errors.push('Missing icon '+i.src);
if(fs.readFileSync('_site/sw.js','utf8').includes('__BUILD_VERSION__'))errors.push('Service worker not built');
if(errors.length){console.error(errors.join('\n'));process.exit(1);}console.log(`PASS: ${games.length} games, all local HTML assets/links, schema, icons and offline build.`);

require('./check-clean-routes.js');

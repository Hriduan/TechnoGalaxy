// Public read-only probes. No invitation, secrets, cache purge or infrastructure edits.
import {pathToFileURL} from 'node:url';
export async function verifyResidualRoutes(origin='https://technogalaxy.tech'){
 const errors=[];let bodies=[];
 for(let i=0;i<10;i++){
  try{
   const r=await fetch(origin+'/news-sitemap.xml',{redirect:'manual',cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)}),text=await r.text();
   const ok=r.status===200&&r.headers.get('x-tg-residual-release')==='v2.5'&&/application\/xml/.test(r.headers.get('content-type')||'')&&text.includes('xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"')&&text.includes('</urlset>');
   console.log(`Bare News sitemap ${i+1}/10: HTTP ${r.status}, release=${r.headers.get('x-tg-residual-release')||'MISSING'}, catalog=${r.headers.get('x-tg-news-catalog')||'unknown'}`);
   if(!ok)errors.push('Bare News sitemap did not serve this release on request '+(i+1));
   if(r.headers.get('x-tg-news-catalog')==='degraded-empty')errors.push('Catalog lookup degraded; check the existing GitHub publishing token and source manifest.');
   bodies.push(text);
  }catch(e){errors.push('News request '+(i+1)+': '+e.message);}
 }
 for(const route of ['/topics','/topics/']){
  try{const r=await fetch(origin+route,{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(20000)});console.log(`${route}: HTTP ${r.status}, Location=${r.headers.get('location')||'none'}`);if(r.status!==301||r.headers.get('location')!==origin+'/articles/#topics'||r.headers.get('x-tg-residual-release')!=='v2.5')errors.push('Topics route has not reached the v2.5 Worker: '+route);}catch(e){errors.push(route+': '+e.message);}
 }
 try{const r=await fetch(origin+'/muser_faw/',{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(20000)});if(r.headers.get('x-tg-desk-release')!=='v2.5')errors.push('Private desk is not serving v2.5. A private 404 without invitation is expected; a missing release marker is not.');}catch(e){errors.push('Desk route: '+e.message);}
 if(errors.length)throw Error([...new Set(errors)].join('\n')+'\nThe source commit alone is not a Worker deployment. If query variants work but a bare URL stays old, inspect matching Cache Rules/Page Rules and purge only that affected URL; do not purge everything or recreate storage.');
 console.log('PASS: public Worker route probes. Run automation/verify-live-residuals.py for strict XML/window and portrait checks.');return bodies;
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){try{await verifyResidualRoutes(process.argv[2]);}catch(e){console.error(e.message);process.exitCode=1;}}

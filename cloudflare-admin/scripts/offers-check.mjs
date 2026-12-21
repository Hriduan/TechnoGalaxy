// Read-only operational preflight: no D1 writes, account changes or secret output.
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {wrangler} from './cli.mjs';
export const REQUIRED_ROUTES=['technogalaxy.tech/muser_faw*','www.technogalaxy.tech/muser_faw*','technogalaxy.tech/cloudflare-admin*','www.technogalaxy.tech/cloudflare-admin*','technogalaxy.tech/api/student-offers*','www.technogalaxy.tech/api/student-offers*','technogalaxy.tech/api/correction-contact*','www.technogalaxy.tech/api/correction-contact*'];
export const SCHEMA_PROBE='SELECT student_offers.sort_order,student_offer_order.revision FROM student_offers CROSS JOIN student_offer_order WHERE student_offer_order.id=1 LIMIT 0';
export function validateConfig(c){
 if(c.name!=='technogalaxy-restricted-admin'||c.vars?.SITE_ORIGIN!=='https://technogalaxy.tech'||c.vars?.GITHUB_OWNER!=='Hriduan'||c.vars?.GITHUB_REPO!=='TechnoGalaxy')throw Error('STOP: wrong Worker, origin or repository. Use the TechnoGalaxy configuration, not GameVerse.');
 const routes=new Set((c.routes||[]).map(r=>r.pattern));for(const route of REQUIRED_ROUTES)if(!routes.has(route))throw Error('STOP: missing Worker route: '+route);
 const db=c.d1_databases?.find(d=>d.binding==='DB');if(!db||db.database_name!=='technogalaxy-admin'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(db.database_id))throw Error('STOP: configure the EXISTING technogalaxy-admin DB binding. Do not create a replacement database.');
 if(c.workers_dev!==false||c.preview_urls!==false)throw Error('STOP: preserve the private Worker host restrictions.');return c;
}
export async function checkRemoteStorage(run=wrangler){
 try{await run(['d1','execute','DB','--remote','--command',SCHEMA_PROBE,'--json'],{capture:true});}
 catch{throw Error('STOP: existing student_offers storage could not be read. Verify the Cloudflare account/DB binding; if schema is missing, back up the existing database and apply pending D1 migrations. Do not run setup, reset accounts or create a database.');}
}
export async function checkPublicFeed(origin='https://technogalaxy.tech',send=fetch){
 let r;try{r=await send(origin+'/api/student-offers',{redirect:'error',cache:'no-store',headers:{Accept:'application/json'},signal:AbortSignal.timeout(20000)});}catch{throw Error('The public offers feed could not be reached. Check DNS/proxy/routes/network security before claiming deployment succeeded.');}
 if(!r.ok)throw Error('Public offers feed returned HTTP '+r.status+'. Verify the Worker route and schema; 403/challenge responses may be Cloudflare security policy, not missing data.');
 let x;try{x=await r.json()}catch{throw Error('Public offers route returned non-JSON content, possibly a static fallback or security challenge.');}
 if(x.service!=='technogalaxy-student-offers'||x.release!=='2026-12-offers-order-1'||!Array.isArray(x.offers)||r.headers.get('x-tg-offers')!=='2026-12-offers-order-1')throw Error('The updated offers Worker is not serving this URL. Check deployment version and route ownership.');
 if(x.partial)throw Error('Feed responds but one or more published records are malformed. Do not replace the database; have the owner review records from backup.');
 console.log('PASS: live student feed has the expected release and '+x.offers.length+' currently available published offers. Drafts and expired offers are excluded.');return x;
}
export async function main(args=process.argv.slice(2)){
 const dir=fileURLToPath(new URL('../',import.meta.url));process.chdir(dir);validateConfig(JSON.parse(fs.readFileSync('wrangler.jsonc','utf8')));
 if(args.includes('--live'))return checkPublicFeed();
 if(args.includes('--remote'))await checkRemoteStorage();
 console.log('PASS: TechnoGalaxy offers configuration'+(args.includes('--remote')?' and remote read-only schema probe':'')+'.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});

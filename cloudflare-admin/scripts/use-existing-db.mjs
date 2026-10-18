// Local deployment configuration only. Never creates a database or uploads credentials.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const here=fileURLToPath(new URL('../wrangler.jsonc',import.meta.url));
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
try{
 const current=JSON.parse(fs.readFileSync(here,'utf8')),arg=process.argv[2];
 if(!arg)throw Error('Supply the path of your existing working wrangler.jsonc OR its existing D1 database UUID. Do not create a new database.');
 if(current.name!=='technogalaxy-restricted-admin'||current.vars?.SITE_ORIGIN!=='https://technogalaxy.tech'||current.vars?.GITHUB_OWNER!=='Hriduan'||current.vars?.GITHUB_REPO!=='TechnoGalaxy')throw Error('Unexpected target Worker/site/repository. Nothing changed.');
 const binding=current.d1_databases?.find(x=>x.binding==='DB'&&x.database_name==='technogalaxy-admin');if(!binding)throw Error('Existing DB binding is missing.');
 let id=arg;
 if(!uuid.test(arg)){
  const source=JSON.parse(fs.readFileSync(path.resolve(arg),'utf8'));
  if(source.name!==current.name||source.vars?.SITE_ORIGIN!==current.vars.SITE_ORIGIN)throw Error('Source configuration belongs to another Worker/site.');
  id=source.d1_databases?.find(x=>x.binding==='DB'&&x.database_name==='technogalaxy-admin')?.database_id;
 }
 if(!uuid.test(id||''))throw Error('Not a real existing D1 UUID. Find technogalaxy-admin in Cloudflare > Storage & databases > D1.');
 if(uuid.test(binding.database_id)&&binding.database_id!==id)throw Error('Target already points to a different real database. Nothing changed; ask for help.');
 const text=fs.readFileSync(here,'utf8'),escaped=String(binding.database_id).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),pattern=new RegExp('("database_id"\\s*:\\s*")'+escaped+'(")','g');
 if([...text.matchAll(pattern)].length!==1)throw Error('Expected one unambiguous DB identifier. Nothing changed.');
 fs.writeFileSync(here,text.replace(pattern,(_m,a,z)=>a+id+z));
 console.log('Local deployment now uses your EXISTING technogalaxy-admin D1 database. No remote operation ran. Do not git add wrangler.jsonc.');
}catch(e){console.error('STOP: '+e.message);process.exit(1)}

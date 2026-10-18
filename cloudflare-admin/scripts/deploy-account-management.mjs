// Existing installation only. No account, invitation, secret or database replacement.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {ask,wrangler} from './cli.mjs';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
let temporary;
try{
 const config=JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'));
 if(config.name!=='technogalaxy-restricted-admin'||config.vars?.SITE_ORIGIN!=='https://technogalaxy.tech'||config.vars?.GITHUB_OWNER!=='Hriduan'||config.vars?.GITHUB_REPO!=='TechnoGalaxy'||config.d1_databases?.length!==1||config.d1_databases[0].binding!=='DB')throw Error('Unexpected installation. Stop and verify the configuration.');
 for(const host of ['technogalaxy.tech','www.technogalaxy.tech'])if(!config.routes.some(x=>x.pattern===host+'/api/correction-contact*'&&x.zone_name==='technogalaxy.tech'))throw Error('The new public correction-contact routes are missing.');
 await wrangler(['whoami']);
 console.log('Target Worker: '+config.name+' | site: '+config.vars.SITE_ORIGIN+' | database: '+config.d1_databases[0].database_name);
 if((await ask('Deploy owner-only account management to this EXISTING installation? No accounts or invitations will be changed. (y/N)','n')).toLowerCase()!=='y')process.exit(0);
 let dbs;try{dbs=JSON.parse(await wrangler(['d1','list','--json'],{capture:true}));}catch{throw Error('Could not read D1 database list. Nothing created or deleted.');}
 const db=config.d1_databases[0];
 if(db.database_id==='REPLACE_WITH_D1_DATABASE_ID'){
  const matches=dbs.filter(x=>x.name===db.database_name);if(matches.length!==1||!/^[a-f0-9-]{36}$/i.test(matches[0].uuid||''))throw Error('Could not uniquely identify the existing database. Do not run setup or create another database.');db.database_id=matches[0].uuid;
 }else if(!dbs.some(x=>x.uuid===db.database_id))throw Error('The configured database is not present in this Cloudflare account.');
 temporary=path.resolve('.account-management-deploy-'+process.pid+'.jsonc');fs.writeFileSync(temporary,JSON.stringify(config,null,2)+'\n',{mode:0o600});
 const secrets=JSON.parse(await wrangler(['secret','list','--config',temporary],{capture:true}));
 if(!['GITHUB_TOKEN','ADMIN_USERS_JSON','ENTRY_KEY_HASH'].every(name=>secrets.some(x=>x.name===name)))throw Error('Existing required secrets are missing. Stop; do not reset credentials.');
 const backups=path.join(os.homedir(),'technogalaxy-private-backups');fs.mkdirSync(backups,{recursive:true,mode:0o700});fs.chmodSync(backups,0o700);
 const backup=path.join(backups,'before-account-management-'+Date.now()+'.sql');
 await wrangler(['d1','export','DB','--remote','--output',backup,'--config',temporary]);fs.chmodSync(backup,0o600);
 console.log('Private database backup saved outside the repository. Do not upload it to GitHub or chat.');
 await wrangler(['d1','migrations','apply','DB','--remote','--config',temporary]);
 await wrangler(['deploy','--config',temporary]);
 console.log('Account-management Worker deployed. Existing account IDs, invitation secrets, public contact emails and content were preserved. No admin credentials were reset.');
 console.log('Now push the reviewed source commit. Verify owner account controls and non-owner access restrictions. All existing accounts keep their current access until the owner explicitly saves a change.');
}catch(error){console.error(error.message);process.exitCode=1;}finally{if(temporary&&fs.existsSync(temporary))fs.unlinkSync(temporary);}

// Prevent deploying a desk without its offers routes/storage. Never runs migrations automatically.
import {verifyResidualRoutes} from './verify-residual-routes.mjs';
import {fileURLToPath} from 'node:url';import fs from 'node:fs';
import {wrangler} from './cli.mjs';import {validateConfig,checkRemoteStorage,checkPublicFeed} from './offers-check.mjs';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
try{
 const args=process.argv.slice(2);validateConfig(JSON.parse(fs.readFileSync('wrangler.jsonc','utf8')));
 if(args.some(a=>!['--dry-run'].includes(a)))throw Error('STOP: use npm run deploy with no overrides, or -- --dry-run. Target overrides are intentionally not accepted.');
 if(!args.includes('--dry-run')){await checkRemoteStorage();try{await wrangler(['d1','execute','DB','--remote','--command','SELECT published_modified_at FROM posts LIMIT 0','--json'],{capture:true});}catch{throw Error('STOP: apply additive migration 0007_public_modification.sql to the existing DB before deploying this Worker. Do not run setup or reset data.');}}
 await wrangler(['deploy',...args]);
 if(!args.includes('--dry-run')){try{await checkPublicFeed();await verifyResidualRoutes(JSON.parse(fs.readFileSync('wrangler.jsonc','utf8')).vars.SITE_ORIGIN);}catch(e){throw Error('Worker upload completed, but public verification failed: '+e.message+' Do not repeatedly redeploy or recreate data.');}}
}catch(e){console.error(e.message);process.exitCode=1;}

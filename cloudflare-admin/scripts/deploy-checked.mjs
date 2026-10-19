// Prevent deploying a desk without its offers routes/storage. Never runs migrations automatically.
import {fileURLToPath} from 'node:url';import fs from 'node:fs';
import {wrangler} from './cli.mjs';import {validateConfig,checkRemoteStorage,checkPublicFeed} from './offers-check.mjs';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
try{
 const args=process.argv.slice(2);validateConfig(JSON.parse(fs.readFileSync('wrangler.jsonc','utf8')));
 if(args.some(a=>!['--dry-run'].includes(a)))throw Error('STOP: use npm run deploy with no overrides, or -- --dry-run. Target overrides are intentionally not accepted.');
 if(!args.includes('--dry-run'))await checkRemoteStorage();
 await wrangler(['deploy',...args]);
 if(!args.includes('--dry-run')){try{await checkPublicFeed();}catch(e){throw Error('Worker upload completed, but public verification failed: '+e.message+' Do not repeatedly redeploy or recreate data.');}}
}catch(e){console.error(e.message);process.exitCode=1;}

// Add/update only the separate approval account secret. Existing ADMIN_USERS_JSON is never replaced.
import { randomBytes, pbkdf2Sync } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { ask, hidden, wrangler } from './cli.mjs';
export function makeReviewer(password, displayName='Mizan') {
 if(typeof password!=='string'||password.length<10||password.length>256)throw Error('Use a password of 10–256 characters.');
 if(typeof displayName!=='string'||displayName.trim().length<2||displayName.trim().length>100)throw Error('Use a public author name of 2–100 characters.');
 const salt=randomBytes(24).toString('hex');
 return {id:'approval_mizan',username:'mizan_fawmin',displayName:displayName.trim(),role:'reviewer',salt,passwordHash:pbkdf2Sync(password,salt,100000,32,'sha256').toString('hex')};
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 try {
  console.log('This provisions ONLY mizan_fawmin in APPROVAL_ADMIN_JSON. Existing owner/Muse accounts, passwords and permanent IDs remain untouched. Running it again changes only the approval account password.');
  if((await ask('Create/update this approval account? (y/N)','n')).toLowerCase()!=='y')process.exit(0);
  const name=await ask('Public author name for this admin','Mizan');
  const password=await hidden('Password (hidden)'), confirmation=await hidden('Confirm password (hidden)');
  if(password!==confirmation)throw Error('Passwords did not match; nothing uploaded.');
  const user=makeReviewer(password,name);
  await wrangler(['secret','put','APPROVAL_ADMIN_JSON'],{secret:JSON.stringify(user)});
  console.log('Approval account uploaded. No password was saved in project files. Existing invitation link and login are still required. Approval starts OFF until the owner enables it in Admin control.');
 }catch(error){console.error(error.message);process.exit(1)}
}

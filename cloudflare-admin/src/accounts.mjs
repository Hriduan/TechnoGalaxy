import {fail,passwordHash,random,sha256,equal} from './security.mjs';
export const PERMISSIONS=Object.freeze({editArticles:'Create and edit own articles and shared originals',publishArticles:'Publish own articles and shared originals',scheduleArticles:'Schedule own articles and shared originals',removeArticles:'Remove own articles and shared originals',manageOffers:'Manage own student offers',addCategories:'Add permanent categories',reviewSubmissions:'Review Muse submissions (approval admin only)'});
export function permissions(user){return Object.fromEntries(Object.keys(PERMISSIONS).map(k=>[k,user.role==='master'||(typeof user.permissions?.[k]==='boolean'?user.permissions[k]:k!=='reviewSubmissions'||user.role==='reviewer')]))}
export function can(user,key){return !!user&&user.enabled!==false&&!user.deleted&&permissions(user)[key]===true}
export function requirePermission(user,key){if(!can(user,key))fail(403,'The owner has not granted this account permission: '+PERMISSIONS[key]+'.');}
export const credentialVersion=u=>sha256(u.passwordHash+':'+u.role+(u.accountRevision?':managed:'+u.accountRevision:''));
export async function registry(env,base){
 const row=await env.DB.prepare('SELECT * FROM account_management WHERE id=1').first();
 if(!row)fail(503,'The owner must apply the account-management migration before deploying.');
 let overrides;try{overrides=JSON.parse(row.overrides)}catch{fail(503,'Account management storage is invalid.');}
 if(!Array.isArray(overrides))fail(503,'Account management storage is invalid.');
 const map=new Map(base.map(u=>[u.id,{...u,enabled:true,approvalTarget:u.username==='muser_fawmin'}]));
 for(const u of overrides)map.set(u.id,{...u});
 const users=[...map.values()];
 // A stored override never silently creates or removes owner authority.
 const owners=new Set(base.filter(u=>u.role==='master').map(u=>u.id));
 for(const u of users)if((u.role==='master')!==owners.has(u.id)||(owners.has(u.id)&&(u.enabled===false||u.deleted)))fail(503,'Owner account configuration is inconsistent.');
 if(new Set(users.filter(u=>!u.deleted).map(u=>u.username.toLowerCase())).size!==users.filter(u=>!u.deleted).length)fail(503,'Account usernames conflict. Ask the owner to review the configuration.');
 return {row,overrides,users};
}
export const publicAccount=u=>({id:u.id,username:u.username,displayName:u.displayName,role:u.role,enabled:u.enabled!==false,removed:!!u.deleted,approvalTarget:!!u.approvalTarget,permissions:permissions(u)});
export async function accountView(env,base){const r=await registry(env,base);const events=await env.DB.prepare('SELECT action,actor_id,account_id,created_at FROM account_audit ORDER BY created_at DESC,id DESC LIMIT 50').all();return {revision:r.row.revision,permissions:PERMISSIONS,accounts:r.users.map(publicAccount),events:events.results};}
export async function saveAccount(env,base,actor,input){
 if(actor.role!=='master')fail(403,'Only the owner can manage admin accounts.');
 if(input.confirmed!==true||!Number.isInteger(input.revision)||!['create','update','remove'].includes(input.action))fail(400,'Confirm this account action and the current revision.');
 const r=await registry(env,base);if(r.row.revision!==input.revision)fail(409,'Accounts changed in another tab. Reload before saving.');
 let old=input.action==='create'?null:r.users.find(u=>u.id===input.id&&!u.deleted);
 if(input.action!=='create'&&!old)fail(404,'Account not found.');
 if(input.action==='create'&&r.users.length>=50)fail(400,'The account limit is 50 permanent identities, including removed accounts. Contact the operator for an audited archival plan.');
 const data=input.account;
 let next;
 if(input.action==='remove'){
  if(old.role==='master')fail(403,'The owner account cannot be removed.');
  next={...old,enabled:false,deleted:true};
 }else{
  if(!data||typeof data!=='object'||Array.isArray(data))fail(400,'Enter account details.');
  if(typeof data.username!=='string'||!/^[a-zA-Z0-9_.-]{3,60}$/.test(data.username)||typeof data.displayName!=='string'||data.displayName.trim().length<2||data.displayName.trim().length>100||typeof data.enabled!=='boolean')fail(400,'Use a valid 3–60 character username and a 2–100 character display name.');
  if(!['editor','reviewer','master'].includes(data.role))fail(400,'Choose Admin or Approval admin.');
  if(old?.role==='master'&&(data.role!=='master'||!data.enabled))fail(403,'The owner cannot be disabled or demoted.');
  if(data.role==='master'&&old?.role!=='master')fail(403,'Owner authority cannot be granted to another account.');
  if(r.users.some(u=>u.id!==old?.id&&u.username.toLowerCase()===data.username.toLowerCase()))fail(409,'That username is already used or reserved by an existing identity.');
  const selected=data.permissions;
  if(!selected||typeof selected!=='object'||Array.isArray(selected)||Object.keys(selected).some(k=>!Object.hasOwn(PERMISSIONS,k))||Object.keys(PERMISSIONS).some(k=>typeof selected[k]!=='boolean'))fail(400,'Select every supported permission explicitly.');
  if(data.role==='editor'&&selected.reviewSubmissions)fail(400,'Only an Approval admin may review Muse submissions.');
  if(data.role==='master'&&Object.values(selected).some(v=>!v))fail(403,'Owner capabilities cannot be restricted.');
  const changingPassword=typeof data.password==='string'&&data.password.length>0;
  if((!old||changingPassword)&&(typeof data.password!=='string'||data.password.length<12||data.password.length>256))fail(400,'New passwords must have 12–256 characters.');
  if(data.password!==undefined&&typeof data.password!=='string')fail(400,'Invalid password.');
  // Owner identity/credentials require current-password reauthentication as well as session + CSRF.
  if(old?.role==='master'&&(!equal(await passwordHash(typeof input.currentPassword==='string'?input.currentPassword:'',old.salt),old.passwordHash)))fail(403,'Enter the current owner password to change the owner profile.');
  next={...(old||{}),id:old?.id||'acct_'+crypto.randomUUID().replaceAll('-',''),username:data.username,displayName:data.displayName.trim(),role:data.role,enabled:data.enabled,deleted:false,approvalTarget:old?.approvalTarget===true,permissions:{...selected}};
  if(!old||changingPassword){next.salt=random().slice(0,48);next.passwordHash=await passwordHash(data.password,next.salt);}
 }
 next.accountRevision=(old?.accountRevision||0)+1;
 const overrides=[...r.overrides.filter(u=>u.id!==next.id),next],token=random(),newRevision=r.row.revision+1,now=new Date().toISOString();
 const permissionRevoked=old&&((next.role!==old.role)||!next.enabled||next.deleted||Object.keys(PERMISSIONS).some(k=>can(old,k)&&!can(next,k)));
 // Atomic CAS, active-publication guard and token-conditioned effects prevent stale tabs from revoking someone else's new session or changing jobs.
 const guard='EXISTS (SELECT 1 FROM account_management WHERE id=1 AND revision=? AND write_token=?)';
 const statements=[env.DB.prepare(`UPDATE account_management SET overrides=?,revision=revision+1,write_token=?,updated_by=?,updated_at=? WHERE id=1 AND revision=? AND NOT EXISTS(SELECT 1 FROM posts WHERE lock_until>=? AND deleted_at IS NULL)`).bind(JSON.stringify(overrides),token,actor.id,now,r.row.revision,Date.now()),
 env.DB.prepare('DELETE FROM sessions WHERE owner_id=? AND '+guard).bind(next.id,newRevision,token),
 env.DB.prepare('INSERT INTO account_audit(id,action,actor_id,account_id,created_at) SELECT ?,?,?,?,? WHERE '+guard).bind(crypto.randomUUID(),'account_'+input.action,actor.id,next.id,now,newRevision,token)];
 if(permissionRevoked){
  statements.push(env.DB.prepare(`UPDATE posts SET schedule_state='failed',next_attempt_at=NULL,schedule_error='Account access changed. The owner must explicitly review and reschedule this post.' WHERE deleted_at IS NULL AND schedule_state IN ('scheduled','awaiting_approval') AND (owner_id=? OR schedule_actor_id=? OR reviewed_by=?) AND `+guard).bind(next.id,next.id,next.id,newRevision,token));
  if(!can(next,'manageOffers'))statements.push(env.DB.prepare('UPDATE student_offers SET published_body=NULL,version=version+1,updated_at=? WHERE owner_id=? AND starts_at>? AND deleted_at IS NULL AND '+guard).bind(now,next.id,Date.now(),newRevision,token));
 }
 const results=await env.DB.batch(statements);if(!results[0].meta.changes)fail(409,'Accounts changed or an article is being published. Wait, reload and try again.');
 return {ok:true,id:next.id,signInAgain:actor.id===next.id,message:'Account saved. Existing sessions for this account were revoked. Published content was not deleted.',...(await accountView(env,base))};
}

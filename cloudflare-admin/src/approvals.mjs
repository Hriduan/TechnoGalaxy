import { fail } from './security.mjs';
export const TARGET_USERNAME = 'muser_fawmin';
export const REVIEWER_USERNAME = 'mizan_fawmin';
export const targetAccount = users => users.find(u => u.username === TARGET_USERNAME);
export const isTarget = (row, users) => row.owner_id === targetAccount(users)?.id;
export const reviewer = user => user.role === 'master' || (user.role === 'reviewer' && user.username === REVIEWER_USERNAME);
export async function policy(env) {
 const row = await env.DB.prepare('SELECT * FROM editorial_control WHERE id = 1').first();
 if (!row || ![0,1].includes(row.enabled)) fail(503,'The owner must apply the approval migration before deploying this version.');
 return {...row, enabled:row.enabled===1};
}
export function validApproval(row, p, users) {
 const by = users.find(u=>u.id===row.reviewed_by);
 return row.review_state==='approved' && row.review_version===row.version && row.review_epoch===p.revision && !!by && reviewer(by) && by.id!==row.owner_id;
}
export async function needsApproval(env, row, users) {
 const p = await policy(env);
 return p.enabled && isTarget(row,users) && !validApproval(row,p,users);
}
export async function audit(env, action, actor, row=null, details='') {
 await env.DB.prepare('INSERT INTO approval_audit (id,action,actor_id,post_id,post_version,created_at,details) VALUES (?,?,?,?,?,?,?)')
 .bind(crypto.randomUUID(),action,actor.id,row?.id||null,row?.version||null,new Date().toISOString(),details).run();
}
// Caller holds the versioned publication lease. Settings cannot change while it is held.
export async function requestApproval(env, row, actor, users, action, when=null) {
 const p=await policy(env);
 if(!p.enabled || !isTarget(row,users)) fail(409,'Approval settings changed. Reload and try again.');
 const result=await env.DB.prepare(`UPDATE posts SET review_state='pending',review_token=?,review_version=version,review_action=?,review_epoch=?,
 review_requested_at=?,review_requested_by=?,reviewed_by=NULL,reviewed_at=NULL,review_note=NULL,
 scheduled_at=?,next_attempt_at=NULL,schedule_version=CASE WHEN ?='schedule' THEN version ELSE NULL END,
 schedule_actor_id=?,schedule_state=CASE WHEN ?='schedule' THEN 'awaiting_approval' ELSE 'none' END,schedule_error=NULL
 WHERE id=? AND version=? AND deleted_at IS NULL`).bind(crypto.randomUUID(),action,p.revision,new Date().toISOString(),actor.id,when,action,actor.id,action,row.id,row.version).run();
 if(!result.meta.changes) fail(409,'This draft changed. Reload before submitting it.');
 await audit(env,'submitted',actor,row,action);
 return {pendingApproval:true,scheduledAt:when,message:action==='schedule'?'Schedule requested. The article will not publish until the owner or approval admin approves this exact revision and time.':'Sent for approval. Nothing has been published to GitHub.'};
}
export async function controlView(env, users) {
 const p=await policy(env);
 const accounts=users.map(u=>({id:u.id,username:u.username,displayName:u.displayName,role:u.role,
  abilities:u.role==='master'?['Manage all articles and student offers','Import original website articles; add permanent categories','Review Muse submissions','See traffic and the account capability directory','Turn Muse approval on or off','Manage public correction contact emails','No website-code, ad configuration or credential editing in this desk']:
  u.role==='reviewer'?['Create, edit, publish, schedule and remove own articles','Manage own student offers; add categories','Review Muse submissions when approval is enabled','No access to other private drafts, original imports, traffic, account credentials or owner controls']:
  ['Create, edit and remove own articles','Manage own student offers; add categories',u.username===TARGET_USERNAME&&p.enabled?'Submit article publication and schedules for approval':'Publish and schedule own articles','No other authors’ private drafts, traffic or owner controls'],
  reviewActive:p.enabled&&reviewer(u),requiresApproval:p.enabled&&u.username===TARGET_USERNAME}));
 const events=await env.DB.prepare('SELECT action,actor_id,post_id,post_version,created_at,details FROM approval_audit ORDER BY created_at DESC LIMIT 50').all();
 return {approval:{enabled:p.enabled,revision:p.revision,targetUsername:TARGET_USERNAME,reviewerUsername:REVIEWER_USERNAME},accounts,events:events.results};
}
export async function setPolicy(env, input, user, users) {
 if(user.role!=='master') fail(403,'Only the owner can change approval settings.');
 if(input.confirmed!==true || typeof input.enabled!=='boolean' || !Number.isInteger(input.revision)) fail(400,'Confirm the approval setting and current revision.');
 const target=targetAccount(users);if(input.enabled&&!target)fail(409,'The Muse account is missing. Keep its existing permanent ID and configure it before enabling approval.');
 const current=await policy(env);if(current.revision!==input.revision)fail(409,'Approval settings changed in another tab. Reload.');
 if(current.enabled===input.enabled)return controlView(env,users);
 const now=Date.now();
 const result=await env.DB.prepare(`UPDATE editorial_control SET enabled=?,revision=revision+1,updated_by=?,updated_at=?
 WHERE id=1 AND revision=? AND NOT EXISTS (SELECT 1 FROM posts WHERE owner_id=? AND lock_until>=? AND deleted_at IS NULL)`)
 .bind(input.enabled?1:0,user.id,new Date().toISOString(),input.revision,target?.id||'',now).run();
 if(!result.meta.changes)fail(409,'A Muse publication/review is running or settings changed. Wait, reload and try again.');
 if(input.enabled){
  // Future schedules are retained but held for review. A concurrent scheduler also checks policy.
  await env.DB.prepare(`UPDATE posts SET review_state='pending',review_token=lower(hex(randomblob(16))),review_version=version,review_action='schedule',review_epoch=?,
  review_requested_at=?,review_requested_by=schedule_actor_id,reviewed_by=NULL,reviewed_at=NULL,review_note=NULL,
  schedule_state='awaiting_approval',next_attempt_at=NULL
  WHERE owner_id=? AND schedule_state='scheduled' AND deleted_at IS NULL AND lock_until<?`)
  .bind(current.revision+1,new Date().toISOString(),target.id,now).run();
 }
 await audit(env,input.enabled?'approval_enabled':'approval_disabled',user);
 return controlView(env,users);
}
export async function reviewRows(env,user,users,id=null) {
 if(!reviewer(user))fail(403,'Only the owner or approval admin can review submissions.');
 const target=targetAccount(users);if(!target)return {posts:[]};
 if(id){
  const row=await env.DB.prepare('SELECT * FROM posts WHERE id=? AND owner_id=? AND deleted_at IS NULL').bind(id,target.id).first();
  if(!row || !['pending','changes_requested','approved'].includes(row.review_state))fail(404,'Review submission not found.');
  return row;
 }
 const rows=await env.DB.prepare(`SELECT id,title,owner_id,version,review_state,review_version,review_action,scheduled_at,review_requested_at,review_note
 FROM posts WHERE owner_id=? AND review_state='pending' AND deleted_at IS NULL ORDER BY review_requested_at ASC LIMIT 200`).bind(target.id).all();
 return {posts:rows.results,approvalEnabled:(await policy(env)).enabled};
}

import { fail } from './security.mjs';
export function validateEmails(values) {
 if (!Array.isArray(values) || values.length > 20) fail(400,'Use up to 20 public correction email addresses.');
 const emails=[];
 for(const raw of values){
  if(typeof raw!=='string'||raw.length>254||/[\r\n\x00-\x1f\x7f]/.test(raw))fail(400,'Enter plain email addresses only, one per line.');
  const value=raw.trim().toLowerCase();
  const parts=value.split('@');
  if(parts.length!==2||parts[0].length>64||!parts[0]||!/^[-a-z0-9.!#$%&'*+/=?^_`{|}~]+$/.test(parts[0])||parts[0].startsWith('.')||parts[0].endsWith('.')||parts[0].includes('..')||!parts[1].includes('.')||!parts[1].split('.').every(x=>x.length<=63&&/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(x)))fail(400,'Enter a valid standard email address, without display names or mailto links.');
  if(emails.includes(value))fail(400,'Remove duplicate email addresses.');
  emails.push(value);
 }
 return emails;
}
export async function contactView(env,publicOnly=false){
 const row=await env.DB.prepare('SELECT * FROM correction_contact WHERE id=1').first();
 if(!row)fail(503,'The owner must apply the correction-contact migration.');
 let emails;try{emails=validateEmails(JSON.parse(row.emails));}catch{fail(503,'Correction contact configuration is unavailable.');}
 return publicOnly?{emails,revision:row.revision}:{emails,revision:row.revision,updatedAt:row.updated_at};
}
export async function saveContact(env,input,user){
 if(user.role!=='master')fail(403,'Only the owner can manage correction email addresses.');
 if(!input||input.confirmed!==true||!Number.isInteger(input.revision)||input.revision<1)fail(400,'Confirm the current contact revision.');
 const emails=validateEmails(input.emails);
 const result=await env.DB.prepare('UPDATE correction_contact SET emails=?,revision=revision+1,updated_by=?,updated_at=? WHERE id=1 AND revision=?')
 .bind(JSON.stringify(emails),user.id,new Date().toISOString(),input.revision).run();
 if(!result.meta.changes)fail(409,'Correction contacts changed in another tab. Reload before saving.');
 return contactView(env);
}

import { CATEGORIES, fail, HttpError } from './security.mjs';
import { githubClient, headOf, commitTree } from './github.mjs';
export const cleanSlug = title => String(title).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/['’]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90).replace(/-$/,'') || 'technology-story';
export const safeAddress = slug => typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 100;
export async function categories(env) {
  const result = await env.DB.prepare('SELECT slug, label FROM editorial_categories').all();
  return Object.fromEntries([...Object.entries(CATEGORIES), ...result.results.map(x=>[x.slug,x.label])]);
}
function text(v, name, min, max) { if (typeof v !== 'string' || v.trim().length < min || v.trim().length > max || /[\x00-\x1f]/.test(v)) fail(400, name + ': use ' + min + '–' + max + ' plain-text characters.'); return v.trim(); }
export function externalUrl(value) {
  let u; try { u = new URL(value); } catch { fail(400,'Enter a complete HTTPS provider URL.'); }
  if(u.protocol!=='https:' || u.username || u.password || u.port || !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i.test(u.hostname) || /(?:^|\.)(?:localhost|local|internal|example|invalid|test)$/.test(u.hostname) || u.href.length>2000) fail(400,'Use a public HTTPS provider URL without credentials or a custom port.');
  return u.href;
}
export async function addCategory(env, input, user, send) {
  if(input.confirmed!==true) fail(400,'Confirm adding this permanent category.');
  const label=text(input.label,'Category name',2,60), slug=cleanSlug(input.slug||label);
  if(slug.length>40 || ['__proto__','constructor','prototype'].includes(slug)) fail(400,'Category address must be at most 40 characters.');
  const short=text(input.short||label,'Short category name',2,24), description=text(input.description,'Category description',10,240);
  const current=await categories(env); if(Object.keys(current).length>=60) fail(400,'The category limit has been reached.');
  if(Object.hasOwn(current,slug)) {
    if(current[slug]!==label) fail(409,'That category address already belongs to another category.');
    return {slug,label,categories:current,alreadyExists:true};
  }
  const {api,branch}=githubClient(env,send), {parent,baseTree}=await headOf(api,branch);
  const file=await api('/contents/src/config.json?ref='+parent);
  let cfg; try { cfg=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content.replace(/\s/g,'')), c=>c.charCodeAt(0)))); } catch { fail(502,'Cannot safely read the existing site categories.'); }
  if(!cfg.categories || typeof cfg.categories!=='object') fail(502,'The current category configuration is invalid.');
  const data={label,short,description,accent:'#8acfb9'};
  if(Object.hasOwn(cfg.categories,slug)) {
    if(JSON.stringify(cfg.categories[slug])!==JSON.stringify(data) && cfg.categories[slug].label!==label) fail(409,'That category already exists in the website with another name.');
    Object.assign(data,cfg.categories[slug]);
  } else {
    cfg.categories[slug]=data;
    const blob=await api('/git/blobs','POST',{content:JSON.stringify(cfg,null,2)+'\n',encoding:'utf-8'});
    await commitTree(api,branch,parent,baseTree,[{path:'src/config.json',mode:'100644',type:'blob',sha:blob.sha}],'Editorial desk: add category '+slug);
  }
  await env.DB.prepare('INSERT INTO editorial_categories (slug,label,short,description,accent,owner_id,created_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(slug) DO NOTHING').bind(slug,data.label,data.short,data.description,data.accent,user.id,new Date().toISOString()).run();
  return {slug,label:data.label,categories:await categories(env)};
}
export function offerInput(value) {
  if(!value || typeof value!=='object') fail(400,'Offer details are required.');
  if(value.isFree!==undefined && typeof value.isFree!=='boolean') fail(400,'Free offer must be explicitly true or false.');
  if(value.isDiscounted!==undefined && typeof value.isDiscounted!=='boolean') fail(400,'Student discount must be explicitly true or false.');
  if(value.isFree===true && value.isDiscounted===true) fail(400,'Choose either a no-cost offer or a paid student discount, not both.');
  const result={isDiscounted:value.isDiscounted===true,isFree:value.isFree===true,title:text(value.title,'Offer title',5,140),provider:text(value.provider,'Provider',2,80),benefit:text(value.benefit,'Benefit',10,700),eligibility:text(value.eligibility,'Eligibility',10,700),regions:text(value.regions,'Availability/regions',2,200),url:externalUrl(value.url),sourceUrl:externalUrl(value.sourceUrl),checkedOn:text(value.checkedOn,'Last checked date',10,10)};
  if(!/^\d{4}-\d{2}-\d{2}$/.test(result.checkedOn) || !Number.isFinite(Date.parse(result.checkedOn)) || new Date(result.checkedOn).toISOString().slice(0,10)!==result.checkedOn || result.checkedOn>new Date().toISOString().slice(0,10)) fail(400,'Use a real last-checked date, not a future date.');
  return result;
}
export const OFFERS_RELEASE = '2026-12-offers-order-1';
export async function offersStorage(env) {
  try {
    if(!env.DB) throw Error('Missing DB');
    await env.DB.prepare('SELECT id,owner_id,version,body,published_body,starts_at,ends_at,created_at,updated_at,deleted_at,sort_order FROM student_offers LIMIT 0').all();
    const order=await env.DB.prepare('SELECT revision FROM student_offer_order WHERE id=1').first();
    if(!Number.isSafeInteger(order?.revision)) throw Error('Missing offer ordering revision');
  } catch {
    const error=new HttpError(503,'Student offers storage is not ready. The owner must verify the existing DB binding and apply pending D1 migrations; do not create a replacement database.');
    error.code='OFFERS_STORAGE_UNAVAILABLE';throw error;
  }
  return {service:'technogalaxy-student-offers',release:OFFERS_RELEASE,schemaReady:true};
}
function publishedOffer(raw) {
  try {
    const value=JSON.parse(raw);
    if(!value || typeof value!=='object' || ['title','provider','benefit','eligibility','regions','url','sourceUrl','checkedOn'].some(k=>typeof value[k]!=='string'||!value[k].trim())) return null;
    externalUrl(value.url);externalUrl(value.sourceUrl);
    return Object.fromEntries(['title','provider','benefit','eligibility','regions','url','sourceUrl','checkedOn'].map(k=>[k,value[k]]).concat([['isFree',value.isFree===true],['isDiscounted',value.isFree!==true&&value.isDiscounted===true]]));
  } catch { return null; }
}
export async function publicOffers(env) {
  await offersStorage(env);
  const now=Date.now(); const rows=await env.DB.prepare('SELECT id,published_body,starts_at,ends_at FROM student_offers WHERE deleted_at IS NULL AND published_body IS NOT NULL AND starts_at <= ? AND (ends_at IS NULL OR ends_at > ?) ORDER BY sort_order ASC, updated_at DESC, id ASC LIMIT 1000').bind(now,now).all();
  const offers=[];let unavailable=0;
  for(const r of rows.results){const offer=publishedOffer(r.published_body);if(!offer){unavailable++;continue;}offers.push({...offer,id:r.id,startsAt:r.starts_at||null,endsAt:r.ends_at});}
  return {service:'technogalaxy-student-offers',release:OFFERS_RELEASE,offers,partial:unavailable>0,updatedAt:new Date().toISOString()};
}
export async function offersApi(env,user,id,operation,input) {
  await offersStorage(env);
  if(!id && operation==='list') {
    const rows= user.role==='master' ? await env.DB.prepare('SELECT *, (SELECT revision FROM student_offer_order WHERE id=1) AS order_revision FROM student_offers WHERE deleted_at IS NULL ORDER BY sort_order ASC, updated_at DESC, id ASC LIMIT 1000').all() : await env.DB.prepare('SELECT *, (SELECT revision FROM student_offer_order WHERE id=1) AS order_revision FROM student_offers WHERE owner_id=? AND deleted_at IS NULL ORDER BY sort_order ASC, updated_at DESC, id ASC LIMIT 200').bind(user.id).all();
    return {orderRevision:rows.results[0]?.order_revision??null,offers:rows.results.map(r=>({id:r.id,ownerId:r.owner_id,version:r.version,offer:(()=>{try{return JSON.parse(r.body)}catch{return null}})(),published:!!r.published_body,startsAt:r.starts_at,endsAt:r.ends_at,updatedAt:r.updated_at}))};
  }
  let row;
  if(id) {
    if(!/^[a-f0-9-]{36}$/.test(id)) fail(404,'Offer not found.');
    row=await env.DB.prepare('SELECT * FROM student_offers WHERE id=? AND deleted_at IS NULL').bind(id).first();
    if(!row || (user.role!=='master' && row.owner_id!==user.id)) fail(404,'Offer not found.');
    if(input.version!==row.version) fail(409,'This offer changed in another tab. Reload the offers list.');
  }
  const now=new Date().toISOString();
  if(operation==='delete') {
    if(input.confirmed!==true) fail(400,'Confirm removing this offer.');
    const r=await env.DB.prepare('UPDATE student_offers SET deleted_at=?,published_body=NULL,version=version+1 WHERE id=? AND version=? AND deleted_at IS NULL').bind(now,id,row.version).run();
    if(!r.meta.changes) fail(409,'This offer changed. Reload.');return {ok:true,message:'Offer removed. The public listing updates immediately.'};
  }
  if(operation==='unpublish') {
    if(!row || input.confirmed!==true) fail(400,'Confirm unpublishing this offer.');
    const r=await env.DB.prepare('UPDATE student_offers SET published_body=NULL,updated_at=?,version=version+1 WHERE id=? AND version=? AND deleted_at IS NULL').bind(now,id,row.version).run();
    if(!r.meta.changes) fail(409,'This offer changed. Reload.');
    return {id,version:row.version+1,message:'Offer unpublished. Its private draft is retained.'};
  }
  const offer=offerInput(input.offer);
  const publish=input.publish===true;
  if(publish && input.confirmed!==true) fail(400,'Confirm the provider details, eligibility and publication rights.');
  const date=(x)=>x?Date.parse(x):null;
  const starts=publish?(date(input.startsAt)||0):(row?.starts_at||0), ends=publish?date(input.endsAt):(row?.ends_at||null);
  if(publish && ((input.startsAt && !Number.isFinite(date(input.startsAt))) || (input.endsAt && !Number.isFinite(ends)) || (ends && ends<=Math.max(starts,Date.now())) || starts>Date.now()+366*86400000)) fail(400,'Choose valid availability dates. The end must be after the start and in the future.');
  if(row) {
    const result=await env.DB.prepare('UPDATE student_offers SET body=?,published_body=?,starts_at=?,ends_at=?,updated_at=?,version=version+1 WHERE id=? AND version=? AND deleted_at IS NULL').bind(JSON.stringify(offer),publish?JSON.stringify(offer):row.published_body,starts,ends,now,id,row.version).run();
    if(!result.meta.changes) fail(409,'This offer changed. Reload.');
  } else {
    const count=await env.DB.prepare('SELECT COUNT(*) AS n FROM student_offers WHERE owner_id=? AND deleted_at IS NULL').bind(user.id).first();
    if(count.n>=(user.role==='master'?1000:200)) fail(400,'Your stored-offer limit has been reached.');
    id=crypto.randomUUID();const order=await env.DB.prepare('SELECT COALESCE(MIN(sort_order),0)-1 AS value FROM student_offers WHERE deleted_at IS NULL').first();await env.DB.prepare('INSERT INTO student_offers (id,owner_id,body,published_body,starts_at,ends_at,created_at,updated_at,sort_order) VALUES (?,?,?,?,?,?,?,?,?)').bind(id,user.id,JSON.stringify(offer),publish?JSON.stringify(offer):null,starts,ends,now,now,order.value).run();
  }
  return {id,version:(row?.version||0)+1,message:publish?(starts>Date.now()?'Offer scheduled. It appears automatically when its start time arrives.':'Offer published. The public listing updates immediately.'):'Offer draft saved. Any previously published version remains unchanged.'};
}
export async function reorderOffers(env,user,input) {
  await offersStorage(env);
  if(!input||typeof input!=='object'||Array.isArray(input)||!Number.isSafeInteger(input.revision)||input.revision<1||!Array.isArray(input.ids)||input.ids.length>1000||input.ids.some(id=>typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))||new Set(input.ids).size!==input.ids.length) fail(400,'Provide the current order revision and a unique list of valid offer IDs.');
  const all=await env.DB.prepare('SELECT id,owner_id,sort_order FROM student_offers WHERE deleted_at IS NULL ORDER BY sort_order ASC, id ASC').all();
  const rows=all.results, visible=user.role==='master'?rows.slice(0,1000):rows.filter(row=>row.owner_id===user.id);
  const expected=visible.map(row=>row.id),received=new Set(input.ids);
  if(received.size!==expected.length||expected.some(id=>!received.has(id))) fail(409,'Offers changed in another tab. Refresh the offers list before rearranging.');
  const slots=visible.map(row=>row.sort_order);
  if(new Set(slots).size!==slots.length) fail(503,'Offer ordering needs owner review. Existing offer order was not changed.');
  const statements=[env.DB.prepare('UPDATE student_offer_order SET revision=revision+1 WHERE id=1 AND revision=?').bind(input.revision),...input.ids.map((id,index)=>env.DB.prepare('UPDATE student_offers SET sort_order=? WHERE id=? AND deleted_at IS NULL AND EXISTS (SELECT 1 FROM student_offer_order WHERE id=1 AND revision=?)').bind(slots[index],id,input.revision+1))];
  const results=await env.DB.batch(statements);
  if(!results[0].meta.changes) fail(409,'Offers changed in another tab. Refresh the offers list before rearranging.');
  return {ok:true,message:'Offer order saved.'};
}
export async function traffic(env,send=fetch) {
  if(!env.ANALYTICS_TOKEN || !env.ANALYTICS_ZONE_ID) return {configured:false,message:'Connect a read-only Cloudflare Analytics token and this website’s Zone ID to display traffic. No visitor tracking code is installed.'};
  if(!/^[a-f0-9]{32}$/i.test(env.ANALYTICS_ZONE_ID)) fail(503,'The analytics Zone ID is invalid. Ask the owner to check the secret.');
  const latest=await env.DB.prepare('SELECT MAX(updated_at) AS refreshed FROM traffic_days').first();
  if(!latest.refreshed || latest.refreshed<Date.now()-3600000) {
    const today=new Date().toISOString().slice(0,10); let groups;
    // Aggregated-dataset history differs by plan. Retry smaller windows, never fabricate zeros.
    for (const days of [30,7,1]) {
      const from=new Date(Date.now()-(days-1)*86400000).toISOString().slice(0,10);
      const query=`{ viewer { zones(filter:{zoneTag:"${env.ANALYTICS_ZONE_ID}"}) { httpRequests1dGroups(limit:31,filter:{date_geq:"${from}",date_leq:"${today}"},orderBy:[date_ASC]) { dimensions { date } uniq { uniques } sum { pageViews requests } } } } }`;
      let r;try { r=await send('https://api.cloudflare.com/client/v4/graphql',{method:'POST',headers:{Authorization:'Bearer '+env.ANALYTICS_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({query}),signal:AbortSignal.timeout(10000)}); } catch { fail(502,'Cloudflare Analytics could not be reached.'); }
      let x;try{x=await r.json()}catch{fail(502,'Cloudflare returned an invalid analytics response.')}
      const data=x.data?.viewer?.zones?.[0]?.httpRequests1dGroups;
      if(r.ok && !x.errors?.length && Array.isArray(data)){groups=data;break}
      if([401,403].includes(r.status))break;
    }
    if(!Array.isArray(groups)) fail(502,'Analytics access failed. Check the read-only token’s Analytics:Read permission, Zone ID, plan and reporting availability.');
    const statements=[];
    for(const g of groups) if(/^\d{4}-\d{2}-\d{2}$/.test(g.dimensions?.date) && [g.uniq?.uniques,g.sum?.pageViews,g.sum?.requests].every(n=>Number.isSafeInteger(n)&&n>=0)) statements.push(env.DB.prepare('INSERT INTO traffic_days(day,uniques,page_views,requests,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(day) DO UPDATE SET uniques=excluded.uniques,page_views=excluded.page_views,requests=excluded.requests,updated_at=excluded.updated_at').bind(g.dimensions.date,g.uniq.uniques,g.sum.pageViews,g.sum.requests,Date.now()));
    if(statements.length) await env.DB.batch(statements);
  }
  const rows=await env.DB.prepare('SELECT * FROM traffic_days ORDER BY day DESC LIMIT 4000').all();
  const today=rows.results.find(x=>x.day===new Date().toISOString().slice(0,10));
  return {configured:true,source:'Cloudflare zone analytics',today:today||null,days:rows.results,visitorDays:rows.results.reduce((s,x)=>s+x.uniques,0),pageViews:rows.results.reduce((s,x)=>s+x.page_views,0),note:'Estimated daily unique visitors, not exact people. The same person on different days is counted again in the visitor-day total. Cloudflare may include bots and all zone traffic. Data starts with the available reporting history; it is not a lifetime audience count. Today is incomplete. No extra browser tracker or cookies are added.'};
}

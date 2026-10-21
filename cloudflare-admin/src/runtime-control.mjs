import {fail} from './security.mjs';

const ADS_KEY='ads-policy',NEWS_KEY='news-catalog';
const validDate=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
const validNews=item=>{
  if(!item||typeof item!=='object'||typeof item.title!=='string'||!item.title.trim()||!validDate(item.datePublished))return false;
  try{const u=new URL(item.url);return u.protocol==='https:'&&!u.search&&!u.hash&&u.pathname.startsWith('/blogposts/')}catch{return false}
};
const parse=(row,fallback)=>{try{return row?JSON.parse(row.value):fallback}catch{return fallback}};

export async function adPolicy(env){
  const row=await env.DB.prepare('SELECT value,revision,updated_at FROM site_runtime WHERE key=?').bind(ADS_KEY).first();
  const value=parse(row,{enabled:true});
  return {enabled:value.enabled!==false,revision:Number(row?.revision)||1,updatedAt:Number(row?.updated_at)||0};
}
export async function setAdPolicy(env,input,actor){
  if(actor?.role!=='master')fail(403,'Only the master admin can change advertising.');
  if(typeof input?.enabled!=='boolean'||!Number.isInteger(input.revision)||input.revision<1)fail(400,'Reload the advertising control and try again.');
  const now=Date.now(),result=await env.DB.prepare(`UPDATE site_runtime SET value=?,revision=revision+1,updated_at=?
    WHERE key=? AND revision=?`).bind(JSON.stringify({enabled:input.enabled}),now,ADS_KEY,input.revision).run();
  if(result.meta.changes!==1)fail(409,'Advertising changed in another session. Reload the control.');
  return adPolicy(env);
}

export async function newsState(env){
  const row=await env.DB.prepare('SELECT value,revision,updated_at FROM site_runtime WHERE key=?').bind(NEWS_KEY).first();
  const items=parse(row,[]);
  return {items:Array.isArray(items)?items.filter(validNews):[],revision:Number(row?.revision)||1,updatedAt:Number(row?.updated_at)||0};
}
export async function rememberNews(env,item,{remove=false}={}){
  if(!remove&&!validNews(item))throw Error('Invalid published news metadata.');
  for(let attempt=0;attempt<4;attempt++){
    const current=await newsState(env),items=current.items.filter(x=>x.url!==item.url);
    if(!remove)items.push({url:item.url,title:item.title.trim(),datePublished:item.datePublished});
    items.sort((a,b)=>Date.parse(b.datePublished)-Date.parse(a.datePublished)||a.url.localeCompare(b.url));
    const result=await env.DB.prepare(`UPDATE site_runtime SET value=?,revision=revision+1,updated_at=?
      WHERE key=? AND revision=?`).bind(JSON.stringify(items),Date.now(),NEWS_KEY,current.revision).run();
    if(result.meta.changes===1)return;
  }
  throw Error('News metadata changed concurrently. Retry publication.');
}
export async function replaceNews(env,items,expectedRevision){
  if(!Array.isArray(items)||items.some(x=>!validNews(x)))throw Error('Invalid repository news catalog.');
  const unique=[...new Map(items.map(x=>[x.url,{url:x.url,title:x.title.trim(),datePublished:x.datePublished}])).values()]
    .sort((a,b)=>Date.parse(b.datePublished)-Date.parse(a.datePublished)||a.url.localeCompare(b.url));
  const result=await env.DB.prepare(`UPDATE site_runtime SET value=?,revision=revision+1,updated_at=?
    WHERE key=? AND revision=?`).bind(JSON.stringify(unique),Date.now(),NEWS_KEY,expectedRevision).run();
  return result.meta.changes===1;
}
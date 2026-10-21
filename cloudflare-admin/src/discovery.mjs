// Shared by the static build and request-time News sitemap. No network or storage side effects.
export const AUTHOR_PATH = '/author/hriduan-omor-siam/';
const xml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const datetime = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value));
function https(value) { try { const u=new URL(value); return u.protocol==='https:'&&!u.username&&!u.password&&!u.hash; } catch { return false; } }
export function validateAuthor(input) {
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Invalid author profile.');
  const out={};
  for(const [field,min,max] of [['name',2,120],['jobTitle',2,160],['roleLine',2,200],['bio',20,4000],['location',2,160]]) {
    if(typeof input[field]!=='string'||input[field].trim().length<min||input[field].length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(input[field]))throw Error('Invalid author '+field+'.');
    out[field]=input[field].trim();
  }
  if(!Array.isArray(input.expertise)||input.expertise.length>12||input.expertise.some(x=>typeof x!=='string'||!x.trim()||x.length>150))throw Error('Use up to 12 short expertise entries.');
  out.expertise=input.expertise.map(x=>x.trim());
  if(typeof input.portfolioUrl!=='string'||input.portfolioUrl.length>2000||input.portfolioUrl&&!https(input.portfolioUrl))throw Error('Portfolio must be an HTTPS URL or blank.');
  out.portfolioUrl=input.portfolioUrl;
  if(!Array.isArray(input.sameAs)||input.sameAs.length>12||input.sameAs.some(x=>typeof x!=='string'||x.length>2000||!https(x)))throw Error('Use up to 12 HTTPS public profile links.');
  out.sameAs=[...new Set(input.sameAs)];
  for(const [key,fallback,max] of [['organizationName','TechnoGalaxy',160],['organizationUrl','https://technogalaxy.tech/',2000]]) {
    const value=input[key]===undefined?fallback:input[key];
    if(typeof value!=='string'||!value.trim()||value.length>max||/[\x00-\x1f]/.test(value)||key==='organizationUrl'&&!https(value))throw Error('Invalid author '+key+'.');
    out[key]=value.trim();
  }
  if(input.badge!==undefined){
    const badge=input.badge;
    if(!badge||typeof badge!=='object'||Array.isArray(badge)||!['auto','custom'].includes(badge.mode))throw Error('Choose automatic or custom portrait badge text.');
    const text=key=>{const value=badge[key];if(typeof value!=='string'||value.length>80||/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(value))throw Error('Use up to 80 plain-text characters for each badge.');return value.trim()};
    out.badge={mode:badge.mode,portraitText:text('portraitText'),logoText:text('logoText')};
    if(badge.mode==='custom'&&(!out.badge.portraitText||!out.badge.logoText))throw Error('Enter badge text for both the profile picture and website logo.');
  }
  out.image=null;
  if(input.image!=null){const im=input.image;
    if(!im||typeof im!=='object'||!/^assets\/images\/author-profile-[a-f0-9]{64}\.(?:jpg|png|webp)$/.test(im.src)||typeof im.alt!=='string'||!im.alt.trim()||im.alt.length>300||/[\x00-\x1f]/.test(im.alt))throw Error('Invalid author profile image.');
    out.image={src:im.src,alt:im.alt.trim()};
    if(im.source!==undefined){if(typeof im.source!=='string'||!/^assets\/author-originals\/author-source-[a-f0-9]{64}\.(?:jpg|png|webp|gif|avif|heic|heif|tiff|bmp|ico|mpeg)$/.test(im.source))throw Error('Invalid original profile image.');out.image.source=im.source;}
  }
  return out;
}
// A publication mark is not a personal portrait. Custom labels are state-specific.
export function authorBadge(author){
  if(author.badge?.mode==='custom')return author.image?author.badge.portraitText:author.badge.logoText;
  return author.image?`${author.jobTitle} · ${author.organizationName||'TechnoGalaxy'}`:`${author.organizationName||'TechnoGalaxy'} · Publication mark`;
}
export function personSchema(author,origin) {
  return {'@context':'https://schema.org','@type':'Person',name:author.name,jobTitle:author.jobTitle,url:origin+AUTHOR_PATH,
    worksFor:{'@type':'Organization',name:author.organizationName||'TechnoGalaxy',url:author.organizationUrl||origin+'/'},sameAs:author.sameAs,knowsAbout:author.expertise,...(author.image?{image:origin+'/'+author.image.src}:{})};
}
export function newsXml(items, now=Date.now(), origin='https://technogalaxy.tech') {
  if(!Array.isArray(items))throw Error('Invalid public news index.');
  const eligible=items.filter(p=>{
    if(!p||!datetime(p.datePublished)||typeof p.title!=='string'||!p.title.trim())return false;
    let u;try{u=new URL(p.url);}catch{return false;}
    const t=Date.parse(p.datePublished);
    return u.origin===origin&&u.pathname.startsWith('/blogposts/')&&!u.search&&!u.hash&&t>now-48*60*60*1000&&t<=now;
  }).sort((a,b)=>Date.parse(b.datePublished)-Date.parse(a.datePublished));
  if(eligible.length>1000)throw Error('More than 1,000 recent articles: split the News sitemap before publication.');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">'+eligible.map(p=>`\n  <url><loc>${xml(p.url)}</loc><news:news><news:publication><news:name>TechnoGalaxy</news:name><news:language>en</news:language></news:publication><news:publication_date>${xml(p.datePublished)}</news:publication_date><news:title>${xml(p.title)}</news:title></news:news></url>`).join('')+'\n</urlset>\n';
}
async function repositoryNews(env,send=fetch) {
  if(!env.GITHUB_TOKEN||! /^[A-Za-z0-9_.-]+$/.test(env.GITHUB_OWNER||'')||! /^[A-Za-z0-9_.-]+$/.test(env.GITHUB_REPO||''))throw Error('configuration');
  const branch=encodeURIComponent(env.GITHUB_BRANCH||'main');
  const response=await send(`https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/assets/news-index.json?ref=${branch}`,{
    headers:{Authorization:`Bearer ${env.GITHUB_TOKEN}`,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'TechnoGalaxy-News-Sitemap'},
    cache:'no-store',cf:{cacheTtl:0,cacheEverything:false},signal:AbortSignal.timeout(8000)
  });
  if(!response.ok)throw Error('upstream HTTP '+response.status);
  const file=await response.json();
  if(typeof file.content!=='string'||file.size>1500000)throw Error('invalid catalog');
  const items=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content.replace(/\s/g,'')),c=>c.charCodeAt(0))));
  if(!Array.isArray(items))throw Error('invalid catalog');
  return items;
}
export async function reconcileNewsCatalog(env,send=fetch,{force=false}={}) {
  const {newsState,replaceNews}=await import('./runtime-control.mjs'),current=await newsState(env);
  if(!force&&Date.now()-current.updatedAt<60*60*1000)return current;
  const items=await repositoryNews(env,send);
  await replaceNews(env,items,current.revision);
  return newsState(env);
}
export async function serveNewsSitemap(request,env,send=fetch,now=Date.now()) {
  // The canonical route and every query-string variant use the same persistent source.
  const u=new URL(request.url),origin=(env.SITE_ORIGIN||'https://technogalaxy.tech').replace(/\/$/,'');
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
  if(u.hostname==='www.'+new URL(origin).hostname)return new Response(null,{status:301,headers:{Location:origin+'/news-sitemap.xml'}});
  let items=[],state='persistent';
  try {
    const current=await reconcileNewsCatalog(env,send);
    items=current.items;state=Date.now()-current.updatedAt<60*60*1000?'persistent-fresh':'persistent-fallback';
  }catch(error){
    try{const {newsState}=await import('./runtime-control.mjs');items=(await newsState(env)).items;state='persistent-fallback'}
    catch{items=[];state='degraded-empty'}
    console.warn('TG_NEWS_CATALOG_UNAVAILABLE');
  }
  let output;
  try{output=newsXml(items,now,origin);}catch{state='degraded-empty';output=newsXml([],now,origin);console.warn('TG_NEWS_CATALOG_INVALID');}
  return new Response(request.method==='HEAD'?null:output,{status:200,headers:{'Content-Type':'application/xml; charset=utf-8','X-TG-News':'rolling-48h-v3','X-TG-News-Catalog':state,'X-TG-Residual-Release':'v2.6','Cache-Control':'no-store, no-cache, must-revalidate, max-age=0','CDN-Cache-Control':'no-store','Cloudflare-CDN-Cache-Control':'no-store','Pragma':'no-cache','Expires':'0','X-Content-Type-Options':'nosniff'}});
}
export function topicsRedirect(request,origin='https://technogalaxy.tech') {
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
  return new Response(null,{status:301,headers:{Location:origin.replace(/\/$/,'')+'/articles/#topics','Cache-Control':'no-store','CDN-Cache-Control':'no-store','X-TG-Residual-Release':'v2.5'}});
}

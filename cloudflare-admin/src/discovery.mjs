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
  out.image=null;
  if(input.image!=null){const im=input.image;
    if(!im||typeof im!=='object'||!/^assets\/images\/author-profile-[a-f0-9]{64}\.(?:jpg|png|webp)$/.test(im.src)||typeof im.alt!=='string'||!im.alt.trim()||im.alt.length>300||/[\x00-\x1f]/.test(im.alt))throw Error('Invalid author profile image.');
    out.image={src:im.src,alt:im.alt.trim()};
  }
  return out;
}
export function personSchema(author,origin) {
  return {'@context':'https://schema.org','@type':'Person',name:author.name,jobTitle:author.jobTitle,url:origin+AUTHOR_PATH,
    worksFor:{'@type':'Organization',name:author.organizationName||'TechnoGalaxy',url:author.organizationUrl||origin+'/'},sameAs:author.sameAs,...(author.image?{image:origin+'/'+author.image.src}:{})};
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
export async function serveNewsSitemap(request,env,send=fetch,now=Date.now()) {
  const u=new URL(request.url),canonical=new URL(env.SITE_ORIGIN);
  if(u.protocol!=='https:'||u.port||![canonical.hostname,'www.'+canonical.hostname].includes(u.hostname))return new Response('Not found',{status:404});
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
  if(u.hostname!==canonical.hostname)return new Response(null,{status:308,headers:{Location:canonical.origin+'/news-sitemap.xml'}});
  try {
    // Independent asset route, NOT this Worker route: no recursive fetch. Never cache the rolling window.
    const response=await send(canonical.origin+'/assets/news-index.json',{cache:'no-store',cf:{cacheTtl:0}});
    if(!response.ok)throw Error('Public news index unavailable');
    const output=newsXml(await response.json(),now,canonical.origin);
    return new Response(request.method==='HEAD'?null:output,{headers:{'Content-Type':'application/xml; charset=utf-8','X-TG-News':'rolling-48h-v1','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  } catch {
    // Do not lie to crawlers with an empty sitemap if the publication catalog failed.
    return new Response('News sitemap temporarily unavailable',{status:503,headers:{'Retry-After':'60','Cache-Control':'no-store'}});
  }
}

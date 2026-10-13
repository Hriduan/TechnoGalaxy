// Immutable release assets + fresh navigation; offline play still uses the last complete build.
const VERSION='__BUILD_VERSION__';
const FILES=/* BUILD_FILES */ [];
const base=self.registration.scope;
const scopeKey=encodeURIComponent(new URL(base).pathname);
const CACHE='gameverse-offline-'+scopeKey+'-'+VERSION;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);await cache.addAll(FILES.map(f=>new URL(f,base).href));await cache.put(base,await cache.match(new URL('index.html',base)));
})()));
// Never force a reload in the middle of a run.
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('gameverse-offline-')&&key!==CACHE){const cache=await caches.open(key);if(await cache.match(new URL('index.html',base)))await caches.delete(key)}
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(url.searchParams.has('gv-network')||event.request.cache==='no-store')return;
  if(event.request.method!=='GET'||url.origin!==location.origin||!url.pathname.startsWith(new URL(base).pathname)||url.pathname.includes('/api/'))return;
  const relative=url.pathname.slice(new URL(base).pathname.length);
  const route=relative.endsWith('/')?relative+'index.html':relative;
  if(!FILES.includes(relative)&&relative!==''&&!FILES.includes(route))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE),key=new URL(url);key.search='';
    const cached=await cache.match(key.href)||await cache.match(new URL(route||'index.html',base));
    if(event.request.mode==='navigate'){
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),2000);
      try{const fresh=await fetch(event.request,{signal:controller.signal});if(fresh.ok)return fresh;if(!cached)return fresh}catch{}finally{clearTimeout(timer)}
      return cached||(await cache.match(new URL('offline/index.html',base)))||Response.error();
    }
    if(cached)return cached;
    try{return await fetch(event.request)}catch{return Response.error()}
  })());
});

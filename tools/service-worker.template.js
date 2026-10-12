// Generated deployment replaces version and file list. Same-origin public assets only.
const VERSION = '__BUILD_VERSION__';
const CACHE = 'gameverse-offline-' + VERSION;
const FILES = /* BUILD_FILES */ [];
const base = self.registration.scope;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{const cache=await caches.open(CACHE);const files=FILES.length?FILES:['index.html','games.html','offline.html','assets/css/styles.css','assets/js/data.js','assets/js/app.js','assets/js/storage.js','assets/js/platform.js','assets/js/site-config.js'];await cache.addAll(files.map(f=>new URL(f,base).href));await cache.put(base,await cache.match(new URL('index.html',base)));})());
  // Do not skipWaiting: activating mid-run could mix old and new engine files.
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('gameverse-offline-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(url.searchParams.has('gv-network'))return;
  if(event.request.method!=='GET'||url.origin!==location.origin||!url.href.startsWith(base)||url.pathname.includes('/api/'))return;
  const relative=url.pathname.slice(new URL(base).pathname.length);
  if(!FILES.includes(relative)&&relative!==''&&!(event.request.mode==='navigate'&&FILES.includes(relative+'index.html')))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const key=new URL(url);key.search='';
    // Build-stamped cache keeps HTML/catalog/engine versions consistent until next activation.
    const cached=await cache.match(key.href)||await cache.match(new URL(relative.endsWith('/')?relative+'index.html':relative,base));
    if(cached)return cached;
    try{return await fetch(event.request);}catch{return event.request.mode==='navigate'?(await cache.match(new URL('offline.html',base)))||Response.error():Response.error();}
  })());
});

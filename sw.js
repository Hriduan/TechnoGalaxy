// Generated deployment replaces version and file list. Same-origin public assets only.
const VERSION = '86ea4a66b8a02933';
const CACHE = 'gameverse-offline-' + VERSION;
const FILES = [".nojekyll","404.html","CMakeLists.txt","about.html","assets/css/styles.css","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/js/ads.js","assets/js/app.js","assets/js/data.js","assets/js/games/engine.js","assets/js/platform.js","assets/js/play.js","assets/js/site-config.js","assets/js/storage.js","detail.html","games.html","games/apex-neon-car-racing/game.js","games/apex-neon-car-racing/game.json","games/apex-neon-car-racing/images/card.jpg","games/apex-neon-car-racing/images/cover.jpg","games/apex-neon-car-racing/images/thumb.jpg","games/apex-neon-car-racing/index.html","games/apex-neon-car-racing/play/index.html","games/fruit-slice-rush/game.js","games/fruit-slice-rush/game.json","games/fruit-slice-rush/images/card.jpg","games/fruit-slice-rush/images/cover.jpg","games/fruit-slice-rush/images/thumb.jpg","games/fruit-slice-rush/index.html","games/fruit-slice-rush/play/index.html","games/grid-duel/game.js","games/grid-duel/game.json","games/grid-duel/images/card.jpg","games/grid-duel/images/cover.jpg","games/grid-duel/images/thumb.jpg","games/grid-duel/index.html","games/grid-duel/play/index.html","games/neon-sudoku/game.js","games/neon-sudoku/game.json","games/neon-sudoku/images/card.jpg","games/neon-sudoku/images/cover.jpg","games/neon-sudoku/images/thumb.jpg","games/neon-sudoku/index.html","games/neon-sudoku/play/index.html","games/pulse-archery/game.js","games/pulse-archery/game.json","games/pulse-archery/images/card.jpg","games/pulse-archery/images/cover.jpg","games/pulse-archery/images/thumb.jpg","games/pulse-archery/index.html","games/pulse-archery/play/index.html","games/sky-hop-flappy-game/game.js","games/sky-hop-flappy-game/game.json","games/sky-hop-flappy-game/images/card.jpg","games/sky-hop-flappy-game/images/cover.jpg","games/sky-hop-flappy-game/images/thumb.jpg","games/sky-hop-flappy-game/index.html","games/sky-hop-flappy-game/play/index.html","games/vector-run/game.js","games/vector-run/game.json","games/vector-run/images/card.jpg","games/vector-run/images/cover.jpg","games/vector-run/images/thumb.jpg","games/vector-run/index.html","games/vector-run/play/index.html","games/volt-rider-bike-racing/game.js","games/volt-rider-bike-racing/game.json","games/volt-rider-bike-racing/images/card.jpg","games/volt-rider-bike-racing/images/cover.jpg","games/volt-rider-bike-racing/images/thumb.jpg","games/volt-rider-bike-racing/index.html","games/volt-rider-bike-racing/play/index.html","index.html","manifest.webmanifest","offline.html","play.html","privacy.html","recover.html","support.html"];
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

const {chromium}=require('playwright'),assert=require('node:assert/strict');
const BASE=process.env.TEST_BASE_URL||'http://127.0.0.1:8766';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/local/bin/chromium',args:['--no-sandbox']});
 const context=await browser.newContext({serviceWorkers:'allow',viewport:{width:390,height:844}});await context.route('https://**/*',route=>route.abort());
 const page=await context.newPage();await page.goto(BASE+'/games/');await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:60000});
 await context.setOffline(true);await page.goto(BASE+'/games/');assert.equal(await page.locator('[data-game-grid] .game-card').count(),16);
 await page.goto(BASE+'/games/fruit-slice-rush/play/');await page.waitForFunction(()=>document.querySelector('[data-start]').textContent==='Start game');await page.locator('[data-start]').click();assert.equal(await page.locator('[data-play-status]').textContent(),'Playing');await page.locator('[data-pause]').click();
 // A missing cached clean-route document falls back to the precached offline document.
 await page.evaluate(async()=>{for(const key of await caches.keys()){const cache=await caches.open(key);await cache.delete(new URL('games/index.html',GameVerseRoot).href);}});
 await page.goto(BASE+'/games/');assert.match(await page.title(),/offline/i);
 await context.close();await browser.close();console.log('PASS: clean library navigation, gameplay and missing-document fallback work offline.');
})().catch(error=>{console.error(error);process.exit(1)});

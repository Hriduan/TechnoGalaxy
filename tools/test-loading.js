// Optional Playwright loading and offline tests; see QA-REPORT.md.
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});const errors=[];let verified=0;const bases=(process.env.TEST_BASE_URL||'http://127.0.0.1:8765').split(',').map(s=>s.replace(/\/$/,'')+'/');const base=bases.at(-1);
for(const base of bases){
 const context=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'games.html');await page.locator('.game-card').first().waitFor();await page.evaluate(()=>document.querySelectorAll('img').forEach(i=>i.loading='eager'));await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));
 const games=await page.evaluate(()=>GAMEVERSE_GAMES);if(games.length!==12)throw Error('Wrong catalog');
 for(const g of games){await page.goto(base+g.playUrl);await page.waitForFunction(()=>document.querySelector('[data-start]').textContent==='Start game');if(await page.evaluate(()=>GameVerseRoot.pathname)!==new URL(base).pathname)throw Error('Bad root');await page.locator('[data-start]').click();await page.waitForTimeout(100);if(await page.locator('[data-play-status]').textContent()!=='Playing')throw Error('Cannot play '+g.id);await page.locator('[data-pause]').evaluate(b=>b.click());await page.waitForFunction(()=>document.querySelector('[data-play-icon]').naturalWidth>0);verified++;}
 await context.close();
}
// Individually unavailable game modules no longer prevent startup.
for(const scenario of ['modules','bundle','catalog','artwork']){
 const context=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const pattern={modules:'**/games/*/game.js*',bundle:'**/game-bundle.js*',catalog:'**/data.js*',artwork:'**/media/*.jpg'}[scenario];await context.route(pattern,r=>r.fulfill({status:404,body:'Missing fixture'}));
 await page.goto(base+'games.html');await page.evaluate(()=>document.querySelectorAll('img').forEach(i=>i.loading='eager'));await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));
 await page.goto(base+'games/fruit-slice-rush/play/');await page.waitForFunction(()=>document.querySelector('[data-start]').textContent==='Start game');await page.locator('[data-start]').click();if(await page.locator('[data-play-status]').textContent()!=='Playing')throw Error('Fallback failed '+scenario);verified++;await context.close();
}
// Total game-asset failure must expose an enabled retry and a recovery link.
{
 const context=await browser.newContext({serviceWorkers:'block'}),page=await context.newPage();
 await context.route('**/*',r=>{const u=r.request().url();return /game-bundle\.js|\/games\/engine\.js|\/games\/[^/]+\/game\.js/.test(u)?r.fulfill({status:404,body:'Missing fixture'}):r.continue()});
 await page.goto(base+'games/fruit-slice-rush/play/');
 await page.waitForFunction(()=>document.querySelector('[data-start]').textContent==='Retry loading');
 if(await page.locator('[data-start]').isDisabled()||await page.locator('[data-recover]').isHidden()||!await page.locator('[data-revive]').isHidden())throw Error('Error recovery controls unavailable');verified++;await context.close();
}
// Offline startup from a fully installed scoped PWA cache.
const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'games.html');await page.waitForFunction(async()=>{const r=await navigator.serviceWorker.getRegistration();return !!r?.active},{timeout:30000});await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await context.setOffline(true);await page.goto(base+'games/neon-sudoku/play/');await page.waitForFunction(()=>document.querySelector('[data-start]').textContent==='Start game');await page.locator('[data-start]').click();if(await page.locator('[data-play-status]').textContent()!=='Playing')throw Error('Offline game unavailable');verified++;await context.close();
if(errors.length)throw Error(errors.join('; '));fs.writeFileSync(require('path').join(process.env.QA_ARTIFACT_DIR||require('os').tmpdir(),'gameverse-loading-result.txt'),`PASS: ${verified} loading checks: all 12 games across configured hosting bases; image/icon decoding; module/bundle/catalog/artwork failure fallbacks; installed offline game and enabled retry/recovery after total asset failure. No page errors.`);console.log(fs.readFileSync(require('path').join(process.env.QA_ARTIFACT_DIR||require('os').tmpdir(),'gameverse-loading-result.txt'),'utf8'));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});

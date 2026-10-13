const {chromium}=require('playwright'),assert=require('node:assert/strict');
const BASE=process.env.TEST_BASE_URL||'http://127.0.0.1:8766';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/local/bin/chromium',args:['--no-sandbox']});
 const context=await browser.newContext({serviceWorkers:'block'});await context.route('https://**/*',route=>route.abort());const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));let checks=0;
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:width===320?568:844});await page.goto(BASE+'/');await page.waitForFunction(()=>window.GameVersePrivacy);
  assert.equal(await page.locator('.gv-cookie-banner').count(),1);assert.equal(await page.locator('.gv-consent-notice').count(),0);assert.match(await page.locator('.gv-cookie-banner').textContent(),/Adsterra/);assert.match(await page.locator('.gv-cookie-banner').textContent(),/Google AdSense/);checks+=3;
  const choices=page.locator('.gv-cookie-actions .button');assert.equal(await choices.first().getAttribute('data-cookie-accept'),'');const a=await choices.nth(0).boundingBox(),b=await choices.nth(1).boundingBox();assert.ok(Math.abs(a.width-b.width)<=1&&Math.abs(a.height-b.height)<=1&&a.height>=44,'Choices have unequal or undersized targets');checks+=2;
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const box=await page.locator('.gv-cookie-banner').boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width+1);checks+=2;
  for(const selector of ['[data-cookie-reject]','[data-cookie-accept]','[data-cookie-settings]']){const button=await page.locator(selector).boundingBox();assert.ok(button.y>=box.y&&button.y+button.height<=box.y+box.height+1,'Cookie action clipped at '+width);checks++;}
  await page.locator('[data-cookie-settings]').click();await page.locator('#gv-privacy').waitFor({state:'visible'});assert.match(await page.locator('#gv-privacy h2').textContent(),/Cookie/);assert.equal(await page.evaluate(()=>GameVersePrivacy.getState()),null);checks+=2;
  await page.locator('[data-consent-close]').click();assert.equal(await page.locator('.gv-cookie-banner').count(),1);checks++;
  await page.locator('[data-cookie-reject]').click();assert.equal(await page.evaluate(()=>GameVersePrivacy.getState().allowed),false);assert.equal(await page.locator('.gv-cookie-banner').count(),0);assert.equal(await page.evaluate(()=>document.body.classList.contains('gv-cookie-visible')),false);checks+=3;
  await page.evaluate(()=>{GameVerseStorage.removeItem('gameverse-cookie-consent-v3');GameVerseStorage.setItem('gameverse-adsterra-consent-v1',JSON.stringify({v:1,allowed:true,at:Date.now()}));});
 }
 await page.goto(BASE+'/');await page.waitForFunction(()=>window.GameVerseAds&&window.GameVersePrivacy);assert.equal(await page.evaluate(()=>GameVersePrivacy.getState()),null);assert.equal(await page.evaluate(()=>GameVerseAds.getStatus().thirdPartyPermission),false);checks+=2;
 await page.locator('[data-cookie-accept]').click();assert.equal(await page.evaluate(()=>GameVersePrivacy.getState().allowed),true);assert.equal(await page.evaluate(()=>GameVerseStorage.getItem('gameverse-adsterra-consent-v1')),null);checks+=2;
 await page.evaluate(()=>GameVerseStorage.removeItem('gameverse-cookie-consent-v3'));await page.goto(BASE+'/games/fruit-slice-rush/play/');await page.waitForFunction(()=>window.GameVersePrivacy);assert.equal(await page.locator('.gv-cookie-banner-game').count(),1);assert.equal(await page.locator('.gv-consent-notice').count(),0);const relative=await page.evaluate(()=>{const b=document.querySelector('.gv-cookie-banner').getBoundingClientRect(),c=document.querySelector('.game-stage').getBoundingClientRect();return b.bottom<=c.top});assert.ok(relative,'Cookie request overlays the game');checks+=3;
 await page.locator('[data-cookie-reject]').click();await page.waitForFunction(()=>document.querySelector('[data-start]').textContent==='Start game');await page.locator('[data-start]').click();assert.equal(await page.locator('[data-play-status]').textContent(),'Playing');checks++;
 assert.deepEqual(errors,[]);await context.close();await browser.close();console.log('PASS: '+checks+' cookie-banner checks: responsive layout, no old block, accept/reject/settings, legacy re-prompt and playable no-consent game.');
})().catch(error=>{console.error(error);process.exit(1)});

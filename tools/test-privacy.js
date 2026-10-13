// Local/browser regression checks; Google CMP is mocked, never live.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const BASE=(process.env.TEST_BASE_URL||'http://127.0.0.1:8765').replace(/\/$/,'');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/local/bin/chromium',args:['--no-sandbox']});
 const context=await browser.newContext({serviceWorkers:'block'});
 const external=[],errors=[];
 await context.route('**/*',route=>{if(route.request().url().startsWith(BASE))return route.continue();external.push(route.request().url());return route.abort();});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));let checks=0;
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:844});
  const response=await page.goto(BASE+'/privacy.html');assert.equal(response.status(),200);
  assert.equal(await page.title(),'Privacy Policy | GameVerse');
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://game-verse.live/privacy.html');
  assert.equal(await page.locator('.policy-content article').count(),12);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.equal(await page.locator('[data-ad-placement]').count(),0);
  assert.equal(await page.locator('.site-footer a[href$="privacy.html"]').textContent(),'Privacy policy');
  await page.locator('#choices [data-privacy-settings]').click();
  assert.match(await page.locator('[data-privacy-status]').textContent(),/No consent choice has been changed/);
  await page.locator('.header-actions [data-settings]').click();
  assert.ok(await page.locator('#gv-settings [data-privacy-settings]').isVisible());
  await page.locator('#gv-settings [data-close]').click();
  const IDs=await page.locator('.policy-nav a').evaluateAll(links=>links.every(link=>!!document.querySelector(link.getAttribute('href'))));assert.ok(IDs);
  checks+=10;
 }
 // Authoritative CMP readiness can open its message without granting ad consent.
 await page.evaluate(()=>{
  window.__revocations=0;window.googlefc.showRevocationMessage=()=>window.__revocations++;
  for(const callback of window.googlefc.callbackQueue)callback.CONSENT_API_READY?.();
 });
 await page.locator('#choices [data-privacy-settings]').click();
 assert.equal(await page.evaluate(()=>window.__revocations),1);checks++;
 await page.locator('.site-footer [data-privacy-settings]').click();
 assert.equal(await page.evaluate(()=>window.__revocations),2);checks++;
 assert.equal(await page.locator('script[src*="googlesyndication"],ins.adsbygoogle').count(),0);checks++;
 // Footer fallback must be usable when the CMP is absent.
 await page.goto(BASE+'/index.html');
 await page.locator('.site-footer [data-privacy-settings]').click();
 await page.waitForURL('**/privacy.html#choices');checks++;
 assert.equal(external.length,0,'External requests before consent');assert.deepEqual(errors,[]);checks+=2;
 const noJS=await browser.newContext({javaScriptEnabled:false});const staticPage=await noJS.newPage();await staticPage.goto(BASE+'/privacy.html');
 assert.equal(await staticPage.locator('.policy-content article').count(),12);assert.equal(await staticPage.locator('a[href="mailto:rdxsiam697@gmail.com"]').count(),1);checks+=2;
 await noJS.close();await context.close();await browser.close();
 console.log('PASS: '+checks+' privacy checks: desktop/mobile layouts, complete static policy, links, settings, mocked Google revocation, fallback, no consent bypass or third-party requests.');
})().catch(error=>{console.error(error);process.exit(1)});

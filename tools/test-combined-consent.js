// Current consent and placement regression suite. Vendor traffic is mocked, never clicked.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const BASE=process.env.TEST_BASE_URL||'http://127.0.0.1:8766';
const raw=JSON.parse(fs.readFileSync('ad-providers.json','utf8'));
const KEY='gameverse-cookie-consent-v3';let filled=true,sdkBlocked=false;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/local/bin/chromium',args:['--no-sandbox']});
 const context=await browser.newContext({serviceWorkers:'block'}),requests=[],errors=[];
 await context.route('**/*',async r=>{
  const u=r.request().url();if(u.startsWith(BASE+'/ad-providers.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(raw)});
  if(u.startsWith(BASE))return r.continue();requests.push(u);
  if(u.startsWith('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js')){if(sdkBlocked)return r.abort();return r.fulfill({contentType:'application/javascript',body:`window.googlefc.showRevocationMessage=()=>window.__googleChoices=(window.__googleChoices||0)+1;(window.googlefc.callbackQueue||[]).forEach(x=>x.CONSENT_API_READY?.());window.adsbygoogle={push(){document.querySelectorAll('ins.adsbygoogle').forEach(el=>el.dataset.adStatus='${filled?'filled':'unfilled'}')}};`});}
  if(u===raw.providers.adsterra.scriptUrl)return r.fulfill({contentType:'application/javascript',body:`document.body.innerHTML='<div style="width:300px;height:250px;background:#202836;color:#d2dbea;font:14px sans-serif;display:grid;place-content:center">Adsterra test advertisement</div>'`});
  if(u===raw.providers.adsterraNative.scriptUrl)return r.fulfill({contentType:'application/javascript',body:`const b=document.getElementById('${raw.providers.adsterraNative.containerId}');if(b)b.innerHTML='<div style="height:250px;display:grid;place-content:center;color:#d2dbea;font:14px sans-serif">Native test advertisement</div>';`});
  return r.abort();
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));let checks=0;
 await page.goto(BASE);await page.waitForTimeout(300);assert.equal(requests.length,0,'Requests before choice');checks++;
 assert.match(await page.locator('.gv-cookie-banner').textContent(),/Google AdSense, Adsterra/);
 await page.locator('[data-cookie-reject]').click();await page.reload();await page.waitForTimeout(300);assert.equal(requests.length,0);assert.equal(await page.locator('.gv-cookie-banner').count(),0);checks+=2;
 await page.evaluate(()=>{localStorage.removeItem('gameverse-cookie-consent-v3');localStorage.setItem('gameverse-cookie-consent-v2',JSON.stringify({v:2,allowed:true,at:Date.now()}));});
 await page.reload();await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>GameVersePrivacy.getState()),null);assert.equal(requests.length,0);checks+=2;
 await page.locator('[data-cookie-accept]').click();await page.waitForFunction(()=>GameVerseAds.getStatus().googleSdkLoaded);assert.equal(await page.evaluate(()=>GameVersePrivacy.getState().scope),'adsense-adsterra');checks++;
 const metrics=[];
 for(const width of [1440,768,390,320]){
  await page.setViewportSize({width,height:900});await page.goto(BASE+'/games/');await page.waitForTimeout(350);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width);checks++;
  const eligible=page.locator('[data-ad-placement]:not([data-ad-density-blocked="true"])');
  const n=await eligible.count();assert.ok(n<=(width<=760?4:6),'Density budget '+width);metrics.push({width,candidates:await page.locator('[data-ad-placement]').count(),eligible:n});checks++;
  assert.equal(await page.locator('[data-ad-grid-break]').count(),1);checks++;
  for(const el of await eligible.all()){if(!await el.isVisible())continue;await el.scrollIntoViewIfNeeded();await page.waitForTimeout(100);}
  if(width>=390)assert.ok(await page.locator('[data-ad-placement] iframe').count()>0,'Banner not rendered '+width);else assert.equal(await page.locator('[data-ad-placement] iframe').count(),0,'Fixed banner should collapse at 320px');checks++;
  await page.locator('[data-filter="Puzzle"]').click();await page.waitForTimeout(250);assert.equal(await page.locator('[data-ad-grid-break]').count(),0);checks++;
  await page.locator('[data-filter="All"]').click();await page.waitForTimeout(250);assert.equal(await page.locator('[data-ad-grid-break]').count(),1);checks++;
 }
 assert.ok(requests.some(u=>u===raw.providers.adsterra.scriptUrl));checks++;
 await page.goto(BASE);await page.waitForFunction(()=>GameVerseAds.getStatus().googleSdkLoaded);await page.locator('.site-footer [data-privacy-settings]').click();await page.locator('[data-google-choices]').click();assert.equal(await page.evaluate(()=>window.__googleChoices),1);checks++;
 await page.locator('.site-footer [data-privacy-settings]').click();await page.locator('[data-adsterra-no]').click();await page.waitForFunction(()=>window.GameVersePrivacy?.getState()?.allowed===false&&window.GameVerseAds?.getStatus().combinedPermission===false);await page.waitForTimeout(200);requests.length=0;await page.reload();await page.waitForTimeout(300);assert.equal(requests.length,0);checks++;
 // Utility routes remain ad-free; gameplay remains playable when ads are refused.
 for(const route of ['privacy/','offline/','repair/','recover/','404.html']){await page.goto(BASE+'/'+route);await page.waitForTimeout(100);assert.equal(await page.locator('[data-ad-placement]').count(),0,route);checks++;}
 await page.goto(BASE+'/games/fruit-slice-rush/play/');await page.waitForFunction(()=>document.querySelector('[data-start]')?.textContent==='Start game');await page.locator('[data-start]').click();assert.equal(await page.locator('[data-play-status]').textContent(),'Playing');checks++;
 await page.evaluate(()=>localStorage.setItem('gameverse-cookie-consent-v3',JSON.stringify({v:3,scope:'adsense-adsterra',allowed:true,at:Date.now()-181*86400000})));requests.length=0;await page.goto(BASE);await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>GameVersePrivacy.getState()),null);assert.equal(requests.length,0);checks+=2;
 // Real numeric manual units are still required: verify mocked Google fill / no-fill.
 raw.providers.adsense.slots['site-top']='111111';
 raw.providers.adsense.slots['site-inline']='222222';
 await page.evaluate(()=>localStorage.setItem('gameverse-cookie-consent-v3',JSON.stringify({v:3,scope:'adsense-adsterra',allowed:true,at:Date.now()})));
 await page.setViewportSize({width:390,height:900});await page.goto(BASE);await page.waitForTimeout(250);
 await page.locator('[data-ad-placement=site-top]').scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>document.querySelector('[data-ad-placement=site-top] ins')?.dataset.adStatus==='filled');checks++;
 filled=false;await page.reload();await page.waitForTimeout(250);await page.locator('[data-ad-placement=site-top]').scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>!!document.querySelector('[data-ad-placement=site-top] iframe'));checks++;
 sdkBlocked=true;await page.reload();await page.waitForTimeout(250);await page.locator('[data-ad-placement=site-top]').scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>!!document.querySelector('[data-ad-placement=site-top] iframe'));assert.equal(await page.evaluate(()=>GameVerseAds.getStatus().googleSdkFailed),true);checks+=2;
 assert.deepEqual(errors,[]);checks++;
 fs.writeFileSync('COMBINED-CONSENT-QA.json',JSON.stringify({checks,metrics,requestsMocked:true,errors},null,2)+'\n');
 await browser.close();console.log('PASS: '+checks+' combined consent / responsive placement checks; '+JSON.stringify(metrics));
})().catch(e=>{console.error(e);process.exit(1)});

const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const BASE=process.env.TEST_BASE_URL||'http://127.0.0.1:8766';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/local/bin/chromium',args:['--no-sandbox']});
 const raw=JSON.parse(fs.readFileSync('ad-providers.json','utf8')),errors=[],requests=[];let checks=0;
 const context=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});
 await context.route('**/*',async route=>{
  const url=route.request().url();if(url.startsWith(BASE+'/ad-providers.json'))return route.fulfill({contentType:'application/json',body:JSON.stringify(raw)});if(url.startsWith(BASE))return route.continue();
  requests.push(url);
  if(url.startsWith('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'))return route.fulfill({contentType:'application/javascript',body:`window.__googleLoads=(window.__googleLoads||0)+1;window.__googleRevocations=0;window.googlefc=window.googlefc||{};window.googlefc.showRevocationMessage=()=>window.__googleRevocations++;(window.googlefc.callbackQueue||[]).forEach(callback=>callback.CONSENT_API_READY?.());window.adsbygoogle={push(){}};`});
  if(url===raw.providers.adsterraNative.scriptUrl)return route.fulfill({contentType:'application/javascript',body:`const box=document.getElementById('${raw.providers.adsterraNative.containerId}');if(box)box.innerHTML='<p style="min-height:100px">Mock Adsterra native advertisement</p>';`});
  if(url===raw.providers.adsterra.scriptUrl)return route.fulfill({contentType:'application/javascript',body:`document.body.innerHTML='<div style="width:300px;height:250px;background:#26301a;color:white">Mock Adsterra banner</div>'`});
  return route.abort();
 });
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 // Directory routes, canonical URLs, and data-gv-page keep shared UI working.
 for(const route of ['','games/','about/','support/','privacy/','offline/','repair/','recover/','detail/','play/']){
  const response=await page.goto(BASE+'/'+route);assert.equal(response.status(),200,route);
  if(!['repair/','recover/'].includes(route))await page.waitForFunction(()=>window.GameVerseRoot);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route);
  if(['','games/','about/','support/','privacy/'].includes(route))assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://game-verse.live/'+route);
  checks+=2;
 }
 await page.goto(BASE+'/games.html?q=sudoku#main');await page.waitForURL('**/games/?q=sudoku#main');assert.equal(await page.locator('[data-game-grid] .game-card').count(),1);checks++;
 await page.goto(BASE+'/index.html?ads-off=1');await page.waitForURL('**/?ads-off=1');checks++;
 await context.clearCookies();await page.evaluate(()=>{sessionStorage.clear();localStorage.clear()});
 // Google standard code initializes before third-party consent; never a silent Adsterra grant.
 requests.length=0;await page.goto(BASE+'/');await page.waitForFunction(()=>window.GameVerseAds?.getStatus().googleSdkLoaded);assert.equal(await page.evaluate(()=>window.__googleLoads),1);
 const sdk=page.locator('script[data-gv-google-bootstrap]');assert.equal(await sdk.count(),1);assert.equal(await sdk.getAttribute('src'),'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1892650351429755');assert.equal(await sdk.getAttribute('crossorigin'),'anonymous');assert.equal(await sdk.evaluate(el=>el.async),true);checks+=4;
 assert.equal(await page.evaluate(()=>GameVerseAds.getStatus().thirdPartyPermission),false);
 assert.equal(requests.filter(url=>!url.startsWith('https://pagead2.googlesyndication.com/')).length,0);checks+=3;
 assert.equal(await page.locator('.gv-cookie-banner').count(),1);checks++;
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const links=await page.locator('.site-header a,.side-nav a,.site-footer a').evaluateAll(nodes=>nodes.every(node=>!new URL(node.href).pathname.endsWith('.html')));assert.ok(links);checks+=2;
 }
 await page.setViewportSize({width:390,height:844});await page.locator('[data-notice-no]').click();assert.equal(await page.evaluate(()=>GameVersePrivacy.getState().allowed),false);assert.equal(await page.locator('.gv-cookie-banner').count(),0);checks+=2;
 await page.locator('.site-footer [data-privacy-settings]').click();await page.locator('#gv-privacy').waitFor({state:'visible'});await page.locator('[data-adsterra-yes]').click();assert.equal(await page.evaluate(()=>GameVerseAds.getStatus().thirdPartyPermission),true);checks++;
 await page.locator('[data-consent-close]').click();
 for(const slot of await page.locator('[data-ad-placement]').all()){await slot.scrollIntoViewIfNeeded();await page.waitForTimeout(60);}
 await page.waitForFunction(()=>!!document.querySelector('.gv-native-ad p'));assert.ok(requests.includes(raw.providers.adsterraNative.scriptUrl));assert.ok(requests.includes(raw.providers.adsterra.scriptUrl));checks+=2;
 await page.locator('.site-footer [data-privacy-settings]').click();await page.locator('[data-google-choices]').click();assert.equal(await page.evaluate(()=>window.__googleRevocations),1);assert.equal(await page.evaluate(()=>GameVersePrivacy.getState().allowed),true);checks+=2;
 await page.locator('.site-footer [data-privacy-settings]').click();await page.locator('[data-adsterra-no]').click();await page.locator('[data-consent-close]').click();assert.equal(await page.locator('[data-ad-placement] iframe,[data-ad-placement] .gv-native-ad').count(),0);assert.equal(await page.evaluate(()=>GameVerseAds.getStatus().thirdPartyPermission),false);checks+=2;
 // Refusal persists, no third-party network requests on reload.
 requests.length=0;await page.reload();await page.waitForFunction(()=>window.GameVerseAds?.getStatus().googleSdkLoaded);assert.equal(requests.filter(url=>!url.startsWith('https://pagead2.googlesyndication.com/')).length,0);assert.equal(await page.locator('.gv-cookie-banner').count(),0);checks+=2;
 // Device-level disable suppresses even Google initialization on a fresh document.
 await page.evaluate(()=>GameVerseStorage.setItem('gameverse-ads-disabled','true'));requests.length=0;await page.reload();await page.waitForTimeout(150);assert.equal(requests.length,0);checks++;
 await page.evaluate(()=>GameVerseStorage.setItem('gameverse-ads-disabled','false'));
 // Utility/game pages do not bootstrap Google Auto ads, consent prompt or overlays.
 for(const route of ['privacy/','offline/','games/fruit-slice-rush/play/']){
  requests.length=0;await page.goto(BASE+'/'+route);await page.waitForTimeout(150);assert.equal(requests.length,0);assert.equal(await page.locator('.gv-cookie-banner').count(),0);checks+=2;
 }
 // Game keeps running without any ad permission; existing player behavior is unchanged.
 await page.waitForFunction(()=>document.querySelector('[data-start]').textContent==='Start game');await page.locator('[data-start]').click();assert.equal(await page.locator('[data-play-status]').textContent(),'Playing');await page.locator('[data-pause]').click();checks++;
 await page.goto(BASE+'/privacy/');await page.locator('#choices [data-privacy-settings]').click();await page.locator('[data-google-choices]').click();await page.waitForURL('**/?privacy=1');await page.waitForFunction(()=>window.__googleRevocations===1);checks++;
 // Expired/corrupt records must not authorize Adsterra, and portable saves omit consent.
 await page.evaluate(()=>localStorage.setItem('gameverse-cookie-consent-v2',JSON.stringify({v:2,allowed:true,at:Date.now()-181*86400000})));
 requests.length=0;await page.goto(BASE+'/');await page.waitForFunction(()=>window.GameVerseAds?.getStatus().googleSdkLoaded);assert.equal(await page.evaluate(()=>GameVerseAds.getStatus().thirdPartyPermission),false);assert.equal(requests.filter(url=>!url.startsWith('https://pagead2.googlesyndication.com/')).length,0);checks+=2;
 await page.evaluate(()=>localStorage.setItem('gameverse-cookie-consent-v2','invalid'));await page.reload();await page.waitForFunction(()=>window.GameVerseAds?.getStatus().googleSdkLoaded);assert.equal(await page.evaluate(()=>GameVersePrivacy.getState()),null);assert.equal(await page.locator('.gv-cookie-banner').count(),1);checks+=2;
 const saved=await page.evaluate(()=>GameVerseSaves.validate(GameVerseSaves.export()));assert.ok(!('allowed' in saved));checks++;
 // Mixed Google/Adsterra fallback chain still removes native ads on withdrawal.
 raw.providers.adsense.slots['site-content']='998877';await page.evaluate(()=>GameVerseAdConfig.refresh());
 await page.locator('[data-notice-yes]').click();await page.locator('[data-ad-placement=site-content]').scrollIntoViewIfNeeded();await page.waitForFunction(()=>!!document.querySelector('.gv-native-ad p'));
 await page.locator('.site-footer [data-privacy-settings]').click();await page.locator('[data-adsterra-no]').click();await page.locator('[data-consent-close]').click();await page.locator('[data-ad-placement=site-content]').scrollIntoViewIfNeeded();await page.waitForFunction(()=>!!document.querySelector('[data-ad-placement=site-content] ins.adsbygoogle'));assert.equal(await page.locator('.gv-native-ad').count(),0);checks++;
 // No-JS policy is accessible at the canonical URL, not only through a redirect.
 const noJS=await browser.newContext({javaScriptEnabled:false});const staticPage=await noJS.newPage();await staticPage.goto(BASE+'/privacy/');assert.equal(await staticPage.locator('.policy-content article').count(),12);await noJS.close();checks++;
 assert.deepEqual(errors,[]);
 await context.close();await browser.close();fs.writeFileSync('AD-RELEASE-QA.json',JSON.stringify({architecture:'clean-routes-google-managed-cmp-separate-adsterra-opt-in',checks,viewports:[320,390,768,1440],browserErrors:errors,googleBootstrapBeforeThirdPartyConsent:true,adsterraBlockedUntilExplicitPermission:true,liveAccountsTested:false},null,2)+'\n');console.log('PASS: '+checks+' clean-route and mocked-ad/privacy checks; no real impressions or account access.');
})().catch(error=>{console.error(error);process.exit(1)});

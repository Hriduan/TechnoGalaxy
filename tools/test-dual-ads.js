// Local QA mocks provider scripts; never loads live ads or clicks paid creatives.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const BASE=process.env.TEST_BASE_URL||'http://127.0.0.1:8766';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 let checks=0;const errors=[],results=[];
 const context=await browser.newContext({serviceWorkers:'block'}),requests=[];
 await context.route('**/*',async route=>{
  const u=route.request().url();if(u.startsWith(BASE))return route.continue();requests.push(u);
  if(u.includes('adsbygoogle.js'))return route.fulfill({contentType:'application/javascript',body:`window.adsbygoogle=window.adsbygoogle||[];window.googlefc.showRevocationMessage=function(){window.__googleChoicesOpened=true};for(const c of window.googlefc.callbackQueue||[])c.CONSENT_API_READY?.();`});
  if(u.includes('/21/aaf1199'))return route.fulfill({contentType:'application/javascript',body:`document.getElementById('container-aaf1199c3a069d7595f05dfd818697ec').innerHTML='<div style="height:850px;background:#172739">Mock native advertisement</div>';`});
  if(u.includes('/22/63567'))return route.fulfill({contentType:'application/javascript',body:`document.body.innerHTML='<div style="width:300px;height:250px;background:#172739">Mock banner advertisement</div>';`});
  return route.abort();
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 // Fresh, rejected and legacy v2 visitors must not contact either provider.
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});await page.goto(BASE+'/');await page.waitForFunction(()=>window.GameVerseAds&&window.GameVersePrivacy&&window.GAMEVERSE_AD_OVERRIDES);await page.waitForTimeout(150);
  assert.equal(requests.length,0,'Provider requested before joint permission');checks++;
  const banner=page.locator('.gv-cookie-banner');assert.match(await banner.textContent(),/Google AdSense.*Adsterra/);checks++;
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);checks++;
  for(const selector of ['[data-cookie-accept]','[data-cookie-reject]','[data-cookie-settings]'])assert.ok(await page.locator(selector).isVisible());checks+=3;
  await page.locator('[data-cookie-settings]').click();assert.match(await page.locator('#gv-privacy').textContent(),/AdSense.*Adsterra/);checks++;
  await page.locator('[data-consent-close]').click();await page.locator('[data-cookie-reject]').click();await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>GameVersePrivacy.getState().allowed),false);assert.equal(requests.length,0);checks+=2;
  await page.evaluate(()=>{GameVerseStorage.removeItem('gameverse-cookie-consent-v3');GameVerseStorage.setItem('gameverse-cookie-consent-v2',JSON.stringify({v:2,allowed:true,at:Date.now()}));});
 }
 await page.goto(BASE+'/');await page.waitForFunction(()=>window.GameVersePrivacy&&window.GAMEVERSE_AD_OVERRIDES);
 assert.equal(await page.evaluate(()=>GameVersePrivacy.getState()),null);assert.equal(requests.length,0);checks+=2;
 // Acceptance is the additional gate for both, not invented certified-CMP data.
 await page.setViewportSize({width:1440,height:900});
 const before=await page.evaluate(()=>[...document.querySelectorAll('[data-ad-placement]')].map(e=>({name:e.dataset.adPlacement,height:e.getBoundingClientRect().height})));
 await page.locator('[data-cookie-accept]').click();await page.waitForFunction(()=>GameVerseAds.getStatus().googleSdkLoaded);
 await page.locator('[data-ad-placement="site-content"]').scrollIntoViewIfNeeded();await page.locator('.gv-native-viewport').waitFor();await page.waitForTimeout(100);
 await page.locator('[data-ad-placement="site-bottom"]').scrollIntoViewIfNeeded();await page.waitForTimeout(300);
 assert.deepEqual(await page.evaluate(()=>GameVersePrivacy.getState().providers),['adsense','adsterra']);assert.equal(await page.evaluate(()=>GameVerseStorage.getItem('gameverse-cookie-consent-v2')),null);checks+=2;
 assert.ok(requests.some(u=>u.includes('adsbygoogle.js?client=ca-pub-1892650351429755')));assert.ok(requests.some(u=>u.includes('/21/aaf1199')));assert.ok(requests.some(u=>u.includes('/22/63567')));checks+=3;
 assert.ok(!requests.some(u=>/abscloud|\/14\/|araplhn/.test(u)),'Intrusive provider or unsolicited smartlink load');checks++;
 const after=await page.evaluate(()=>[...document.querySelectorAll('[data-ad-placement]')].map(e=>({name:e.dataset.adPlacement,height:e.getBoundingClientRect().height})));
 assert.deepEqual(after,before,'Slot dimensions changed after mock ad fill');checks++;
 assert.equal(await page.locator('.gv-native-viewport').evaluate(e=>e.scrollHeight>e.clientHeight),true);checks++;
 assert.ok(await page.locator('a[href="https://araplhn.org/4/b257ff901af137ab555dd5e4d6a26f5e"]').count());checks++;
 // No background replacement on stats, favorites, consent reapply or config poll.
 await page.evaluate(()=>{window.__card=document.querySelector('[data-card-id]');window.__gridAd=document.querySelector('[data-grid-ad]');window.__creative=document.querySelector('[data-ad-placement="site-content"] .gv-native-viewport');});
 const requestCount=requests.length;
 await page.evaluate(async()=>{document.dispatchEvent(new Event('gameverse:plays-updated'));document.dispatchEvent(new Event('gameverse:saves-updated'));GameVerseAds.setConsent(true);GameVerseAds.refresh();await GameVerseAdConfig.refresh();});await page.waitForTimeout(100);
 assert.equal(await page.evaluate(()=>window.__card===document.querySelector('[data-card-id]')&&window.__gridAd===document.querySelector('[data-grid-ad]')&&window.__creative===document.querySelector('[data-ad-placement="site-content"] .gv-native-viewport')),true);assert.equal(requests.length,requestCount);checks+=2;
 // Withdrawal reloads into a rejected state and makes no new vendor requests.
 await page.evaluate(()=>GameVersePrivacy.open());const navigation=page.waitForEvent('load');await page.locator('[data-adsterra-no]').click();await navigation;await page.waitForFunction(()=>window.GameVersePrivacy&&window.GAMEVERSE_AD_OVERRIDES);await page.waitForTimeout(100);
 assert.equal(await page.evaluate(()=>GameVersePrivacy.getState().allowed),false);assert.equal(requests.length,requestCount);checks+=2;
 // Stable card identities on library sorts/favorite changes.
 await page.goto(BASE+'/games/');await page.waitForFunction(()=>document.querySelectorAll('[data-card-id]').length===16);
 await page.evaluate(()=>window.__cards=new Map([...document.querySelectorAll('[data-card-id]')].map(e=>[e.dataset.cardId,e])));
 await page.locator('[data-game-sort]').selectOption('name');await page.locator('[data-favorite="fruit-slice"]').click();
 assert.equal(await page.evaluate(()=>[...document.querySelectorAll('[data-card-id]')].every(e=>window.__cards.get(e.dataset.cardId)===e)),true);checks++;
 await page.locator('[data-game-search]').fill('sudoku');assert.equal(await page.locator('[data-card-id]').count(),1);assert.equal(await page.locator('[data-grid-ad]').count(),0);checks+=2;
 // All content/game routes have managed ads; privacy and recovery stay clean.
 const games=await page.evaluate(()=>GAMEVERSE_GAMES),routes=['','games/','about/','support/',...games.map(g=>g.url),...games.map(g=>g.playUrl)];
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});
  for(const route of routes){await page.goto(BASE+'/'+route);await page.waitForFunction(()=>window.GameVerseAds&&window.GameVersePrivacy);await page.waitForTimeout(25);
   const metrics=await page.evaluate(()=>({slots:document.querySelectorAll('[data-ad-placement]').length,overflow:document.documentElement.scrollWidth>innerWidth+1,live:document.querySelectorAll('[data-ad-state="live"]').length}));
   assert.ok(metrics.slots>=3,route+' has insufficient placements');assert.equal(metrics.overflow,false,route+' overflow '+width);assert.equal(metrics.live,0);checks+=3;
   if(width===390&&route.endsWith('/play/')){await page.waitForFunction(()=>document.querySelector('[data-start]').textContent==='Start game');await page.locator('[data-start]').click();assert.equal(await page.locator('[data-play-status]').textContent(),'Playing');await page.locator('[data-pause]').click();assert.equal(await page.locator('[data-play-status]').textContent(),'Paused');checks+=2;}
   if(width===390)results.push({route:route||'/',...metrics});
  }
 }
 for(const route of ['privacy/','offline/','recover/','repair/','404.html']){await page.goto(BASE+'/'+route);await page.waitForTimeout(80);assert.equal(await page.locator('[data-ad-placement]').count(),0,route+' must stay ad free');checks++;}
 assert.equal(requests.length,requestCount,'Rejected browsing contacted providers');checks++;
 // Accepted mobile/desktop layouts and explicit native no-fill fallback.
 for(const width of [320,390,768,1440]){
  const accepted=await browser.newContext({serviceWorkers:'block',viewport:{width,height:900}});
  await accepted.addInitScript(()=>localStorage.setItem('gameverse-cookie-consent-v3',JSON.stringify({v:3,allowed:true,providers:['adsense','adsterra'],at:Date.now()})));
  const vendorRequests=[];
  await accepted.route('**/*',r=>{
   const u=r.request().url();if(u.startsWith(BASE))return r.continue();vendorRequests.push(u);
   let body='';if(u.includes('/21/'))body=`document.getElementById('container-aaf1199c3a069d7595f05dfd818697ec').innerHTML='<div style="height:850px;background:#172739">Mock native advertisement</div>';`;
   if(u.includes('/22/'))body=`document.body.innerHTML='<div style="width:300px;height:250px;background:#172739">Mock banner advertisement</div>';`;
   return r.fulfill({contentType:'application/javascript',body});
  });
  const live=await accepted.newPage();live.on('pageerror',e=>errors.push(e.message));
  for(const route of ['', 'games/fruit-slice-rush/play/']){
   await live.goto(BASE+'/'+route);await live.waitForFunction(()=>window.GameVerseAds&&window.GAMEVERSE_AD_OVERRIDES);
   const slots=live.locator('[data-ad-placement]');for(let i=0;i<await slots.count();i++){await slots.nth(i).scrollIntoViewIfNeeded();await live.waitForTimeout(80);}
   await live.waitForTimeout(150);
   assert.equal(await live.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'Accepted ad overflow at '+width);checks++;
   assert.ok(await live.locator('.gv-native-viewport').count(),'Native unit did not mount '+width);checks++;
   if(route==='')assert.ok(await live.locator('.gv-ad-slot > iframe').count(),'No banner fits at '+width);else{await live.locator('[data-start]').click();assert.equal(await live.locator('[data-play-status]').textContent(),'Playing');assert.equal(vendorRequests.filter(u=>u.includes('adsbygoogle.js')).length,1,'Google Auto ads loaded again on player');}checks++;
  }
  if(width===1440){
   await live.goto(BASE+'/games/');await live.locator('[data-grid-ad]').scrollIntoViewIfNeeded();await live.locator('[data-grid-ad] iframe').waitFor();await live.waitForTimeout(100);
   await live.evaluate(()=>{const frame=document.querySelector('[data-grid-ad] iframe');window.__adFrame=frame;frame.contentWindow.__keepCreative=1;});
   await live.locator('[data-game-sort]').selectOption('name');await live.waitForTimeout(100);
   assert.equal(await live.evaluate(()=>window.__adFrame===document.querySelector('[data-grid-ad] iframe')&&window.__adFrame.contentWindow.__keepCreative===1),true,'Sorting reloaded an ad iframe');checks++;
  }
  if(width===390){await live.screenshot({path:'/data/gameverse-mobile-ads.png'});const fresh=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:900}});await fresh.route('https://**/*',r=>r.abort());const preview=await fresh.newPage();await preview.goto(BASE+'/');await preview.locator('.gv-cookie-banner').waitFor();await preview.screenshot({path:'/data/gameverse-mobile-consent.png'});await fresh.close();}
  await accepted.close();
 }
 const empty=await browser.newContext({serviceWorkers:'block',viewport:{width:1440,height:900}});
 await empty.addInitScript(()=>{localStorage.setItem('gameverse-cookie-consent-v3',JSON.stringify({v:3,allowed:true,providers:['adsense','adsterra'],at:Date.now()}));const original=window.setTimeout;window.setTimeout=(fn,ms,...args)=>original(fn,ms===15000?100:ms,...args);});
 await empty.route('**/*',r=>r.request().url().startsWith(BASE)?r.continue():r.fulfill({contentType:'application/javascript',body:r.request().url().includes('/22/')?`document.body.textContent='Mock banner fallback';`:''}));
 const noFill=await empty.newPage();noFill.on('pageerror',e=>errors.push(e.message));await noFill.goto(BASE+'/');await noFill.locator('[data-ad-placement="site-content"]').scrollIntoViewIfNeeded();await noFill.locator('[data-ad-placement="site-content"] > iframe').waitFor();
 assert.equal(await noFill.locator('[data-ad-placement="site-content"]').evaluate(e=>e.getBoundingClientRect().height),356);checks++;
 await empty.close();assert.deepEqual(errors,[]);checks++;
 await browser.close();const report={status:'PASS',checks,providerScripts:'mocked; no live ad serving or paid clicks',widths:[320,390,768,1440],testedRoutes:results,errors};fs.writeFileSync('DUAL-ADS-QA.json',JSON.stringify(report,null,2)+'\n');console.log('PASS: '+checks+' joint-consent, provider loading, stable-slot, card-identity, route and gameplay checks.');
})().catch(e=>{console.error(e);process.exit(1)});

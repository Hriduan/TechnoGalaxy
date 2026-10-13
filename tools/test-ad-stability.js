// Regression: vendor storage updates cannot replace ads/cards or manufacture impressions.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const BASE=process.env.TEST_BASE_URL||'http://127.0.0.1:8766';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/local/bin/chromium',args:['--no-sandbox']}),results=[];let checks=0;
 for(const [route,width] of [['',980],['games/',980],['',390],['games/',1440]]){
  const raw=JSON.parse(fs.readFileSync('ad-providers.json'));raw.providers.adsense.client='';raw.providers.adsense.autoAds=false;raw.providers.adsterraSmartlink.enabled=false;
  for(const name of Object.keys(raw.placements))raw.placements[name].enabled=name==='site-inline';raw.placements['site-inline']={enabled:true,provider:'adsterra',fallback:[]};
  const context=await browser.newContext({serviceWorkers:'block',viewport:{width,height:1100}}),errors=[];let requests=0;
  await context.addInitScript(()=>localStorage.setItem('gameverse-cookie-consent-v3',JSON.stringify({v:3,scope:'adsense-adsterra',allowed:true,at:Date.now()})));
  await context.route('**/*',r=>{
   const u=r.request().url();if(u.startsWith(BASE+'/ad-providers.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(raw)});if(u.startsWith(BASE))return r.continue();
   if(u===raw.providers.adsterra.scriptUrl){requests++;return r.fulfill({contentType:'application/javascript',body:`document.body.innerHTML='<div style="height:250px;width:300px;background:#263524;color:#e8f0e6;display:grid;place-content:center">Approved test advertisement</div>';setInterval(()=>{try{localStorage.setItem('vendor-ad-frequency',String(Date.now()))}catch{}},80);`})}return r.abort();
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(BASE+'/'+route);await page.waitForTimeout(200);
  const legacy=page.locator('[data-ad-grid-break][data-ad-legacy=true]').first();assert.equal(await legacy.count(),1);checks++;
  // Load all selected inline units once, before measuring steadiness.
  for(const unit of await page.locator('[data-ad-grid-break]:not([data-ad-density-blocked=true])').all()){if(await unit.isVisible()){await unit.scrollIntoViewIfNeeded();await page.waitForTimeout(120);}}
  await legacy.scrollIntoViewIfNeeded();await page.waitForTimeout(300);
  await page.evaluate(()=>{window.__stableFrames=[...document.querySelectorAll('[data-ad-grid-break] > iframe')];window.__stableSlots=[...document.querySelectorAll('[data-ad-grid-break]')];window.__stableCards=[...document.querySelectorAll('[data-home-grid] > .game-card,[data-game-grid] > .game-card')];window.__storageTicks=0;window.addEventListener('storage',e=>{if(e.key==='vendor-ad-frequency')__storageTicks++;});window.__top=document.querySelector('[data-ad-grid-break][data-ad-legacy=true]').getBoundingClientRect().top;});
  const before=requests;await page.waitForTimeout(1200);
  for(let i=0;i<12;i++)await page.evaluate(()=>{window.dispatchEvent(new StorageEvent('storage',{key:'third-party-impression-token',newValue:String(Math.random())}));window.dispatchEvent(new Event('resize'));document.dispatchEvent(new Event('gameverse:ads-updated'));GameVerseAds.refresh();});
  await page.waitForTimeout(150);assert.equal(requests,before,'Vendor storage caused repeat ad loads');checks++;
  const stable=await page.evaluate(()=>({ticks:__storageTicks,frames:__stableFrames.every(f=>f.isConnected),slots:__stableSlots.every(s=>s.isConnected),cards:__stableCards.every(c=>c.isConnected),movement:Math.abs(__top-document.querySelector('[data-ad-grid-break][data-ad-legacy=true]').getBoundingClientRect().top)}));
  assert.ok(stable.ticks>=10,'The fixture did not exercise real iframe storage events');assert.ok(stable.frames&&stable.slots&&stable.cards);assert.ok(stable.movement<1);checks+=3;
  // Favorite and score changes update controls/text, not the unchanged tile list.
  await page.locator('[data-favorite]').first().click();await page.evaluate(()=>{const id=document.querySelector('[data-home-grid] .game-card,[data-game-grid] .game-card').dataset.gameCardId;GameVerseStorage.setItem('gameverse-best-'+id,'234');window.dispatchEvent(new StorageEvent('storage',{key:'gameverse-best-'+id,newValue:'234'}));});await page.waitForTimeout(150);
  assert.ok(await page.evaluate(()=>__stableFrames.every(f=>f.isConnected)&&__stableCards.every(c=>c.isConnected)));assert.equal(requests,before);checks+=2;
  assert.match(await page.locator('.game-card-foot > span').first().textContent(),/BEST 234/);checks++;
  await page.evaluate(()=>GameVerseAdConfig.refresh());await page.waitForTimeout(150);assert.equal(requests,before);checks++;
  await page.setViewportSize({width,height:1103});await page.waitForTimeout(200);assert.ok(await page.evaluate(()=>__stableFrames.every(f=>f.isConnected)));assert.equal(requests,before);checks+=2;
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);checks+=2;
  if(route===''){
    const html=await page.evaluate(()=>{const clone=document.documentElement.cloneNode(true);clone.querySelectorAll('script,base,link[rel=manifest]').forEach(n=>n.remove());const base=document.createElement('base');base.href=document.baseURI;clone.querySelector('head').prepend(base);clone.querySelectorAll('iframe').forEach(f=>{f.removeAttribute('src');f.srcdoc='<body style="margin:0;background:#202836;color:#d2dbea"><div style="height:250px;width:300px;display:grid;place-content:center;font:14px sans-serif">Advertisement preview</div></body>';});const script=document.createElement('script');script.textContent="window.addEventListener('load',()=>document.querySelector('[data-ad-grid-break][data-ad-legacy=true]').scrollIntoView({block:'center'}));";clone.querySelector('body').append(script);return '<!doctype html>'+clone.outerHTML;});
    if(process.env.VISUAL_QA_DIR){fs.mkdirSync(process.env.VISUAL_QA_DIR,{recursive:true});fs.writeFileSync(process.env.VISUAL_QA_DIR+'/stable-'+width+'.html',html);}
  }
  results.push({route:route||'home',width,requests,storageEvents:stable.ticks,movement:stable.movement});await context.close();
 }
 await browser.close();fs.writeFileSync('AD-STABILITY-QA.json',JSON.stringify({checks,results,vendorTraffic:'mocked'},null,2)+'\n');console.log('PASS: '+checks+' ad stability checks '+JSON.stringify(results));
})().catch(e=>{console.error(e);process.exit(1)});

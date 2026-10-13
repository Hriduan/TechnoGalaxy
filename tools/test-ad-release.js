// Isolated mocked-provider release checks. No real impressions, keys or account access.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const BASE=process.env.TEST_BASE_URL||'http://127.0.0.1:8765';
const bare=p=>/(?:^|\/)(repair|recover|404)\.html$/.test(p);
const utility=p=>/(?:^|\/)(privacy|offline|repair|recover|404)\.html$/.test(p);
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/local/bin/chromium',args:['--no-sandbox']});
 const raw=JSON.parse(fs.readFileSync('ad-providers.json'));
 const routes=[];function walk(d,p=''){for(const f of fs.readdirSync(d,{withFileTypes:true})){const r=p+f.name;if(f.isDirectory())walk(path.join(d,f.name),r+'/');else if(r.endsWith('.html'))routes.push(r);}}walk('_site');
 const errors=[],requests=[];let checks=0;
 const c=await b.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});
 await c.route('**/*',r=>{if(r.request().url().startsWith(BASE))return r.continue();requests.push(r.request().url());return r.abort();});
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 for(const r of routes){await p.goto(BASE+'/'+r);if(!bare(r))await p.waitForFunction(()=>window.GameVerseAds&&window.GameVerseAdConfig);await p.waitForTimeout(35);assert.equal(await p.locator('script[src*="googlesyndication"],ins.adsbygoogle,iframe[title="Advertisement"]').count(),0,r+' requested ads before consent');assert.equal(await p.locator('[data-ad-placement]:not([hidden])').count(),0,r+' displayed an empty slot');checks++;}
 assert.equal(requests.length,0,'Unconsented visits requested external resources: '+requests.join(','));await c.close();
 const fixture=JSON.parse(JSON.stringify(raw));fixture.providers.adsense.slots={'site-top':'12345','site-content':'12346','site-bottom':'12347','game-bottom':'12348'};
 fixture.providers.adsterraSmartlink.enabled=false;fixture.providers.adsterraNative.containerId='';fixture.providers.adsterra.key='fixture300x250';fixture.providers.adsterra.scriptUrl='https://banner.test/invoke.js';fixture.providers.adsterraNative.scriptUrl='https://native.test/0123456789abcdef0123456789abcdef/invoke.js';
 const m=await b.newContext({serviceWorkers:'block'});let loads=0,fill=true;
 await m.route('**/ad-providers.json*',r=>r.fulfill({contentType:'application/json',body:JSON.stringify(fixture)}));
 await m.route('**/*',r=>{const u=r.request().url();if(u.startsWith(BASE))return r.fallback();if(u.startsWith('https://pagead2.googlesyndication.com/')){loads++;return r.fulfill({contentType:'application/javascript',body:`window.adsbygoogle={push(){document.querySelectorAll('ins.adsbygoogle:not([data-ad-status])').forEach(e=>{e.dataset.adStatus='${fill?'filled':'unfilled'}';${fill?"const f=document.createElement('iframe');f.title='Mock Google unit';f.style.cssText='width:100%;height:100px;border:0';f.srcdoc='<p>Mock advertisement</p>';e.append(f);":''}})}};window.__mockGoogle=true;`});}if(u.startsWith('https://native.test/'))return r.fulfill({contentType:'application/javascript',body:"document.getElementById('container-0123456789abcdef0123456789abcdef').innerHTML='<p style=\"min-height:100px\">Mock native advertisement</p>'"});if(u.startsWith('https://banner.test/'))return r.fulfill({contentType:'application/javascript',body:"document.body.style.margin='0';document.body.innerHTML='<div style=\"width:300px;height:250px\">Mock display advertisement</div>'"});return r.abort();});
 const q=await m.newPage();q.on('pageerror',e=>errors.push(e.message));
 for(const width of [320,390,768,1366])for(const r of routes){await q.setViewportSize({width,height:844});await q.goto(BASE+'/'+r);if(!bare(r))await q.waitForFunction(()=>window.GameVerseAds&&window.GAMEVERSE_AD_OVERRIDES);const before=loads;await q.evaluate(()=>window.GameVerseAds?.setConsent(true));await q.waitForTimeout(15);
  if(utility(r)){assert.equal(loads,before,r+' utility page loaded SDK');assert.equal(await q.locator('[data-ad-placement]').count(),0);checks++;continue;}
  const isGame=await q.locator('[data-game-canvas]').count();
  if(isGame){assert.equal(await q.locator('[data-ad-placement=site-bottom]').count(),0,'Duplicate player footer slot');assert.equal(await q.locator('.arena-sidebar [data-ad-placement]').count(),0,'Ad next to gameplay');}
  for(const slot of await q.locator('[data-ad-placement]').all()){await slot.scrollIntoViewIfNeeded();await q.waitForFunction(e=>e.dataset.adState==='live'||e.dataset.adState==='collapsed',await slot.elementHandle());}
  assert.ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),r+' overflow at '+width);
  if(isGame){const gap=await q.evaluate(()=>document.querySelector('[data-ad-placement=game-bottom]').getBoundingClientRect().top-document.querySelector('.game-stage').getBoundingClientRect().bottom);assert.ok(gap>=150,r+' unsafe game distance '+gap);}
  await q.evaluate(()=>GameVerseAds.setConsent(false));assert.equal(await q.locator('[data-ad-placement] iframe,[data-ad-placement] ins,[data-ad-placement] .gv-native-ad').count(),0,r+' failed consent withdrawal');checks++;
 }
 // Actual manual no-fill switches to the configured banner without refreshing a live unit.
 fill=false;await q.setViewportSize({width:390,height:844});await q.goto(BASE+'/');await q.waitForFunction(()=>window.GAMEVERSE_AD_OVERRIDES);await q.evaluate(()=>GameVerseAds.setConsent(true));const top=q.locator('[data-ad-placement=site-top]');await top.scrollIntoViewIfNeeded();await q.waitForFunction(()=>document.querySelector('[data-ad-placement=site-top] iframe')?.title==='Advertisement');assert.equal(await top.locator('ins.adsbygoogle').count(),0);checks++;fill=true;
 // Auto-only mode does not fabricate units, load before consent, or boot on utility/player pages.
 for(const k in fixture.providers.adsense.slots)fixture.providers.adsense.slots[k]='REPLACE';fixture.providers.adsterra.key='REPLACE';fixture.providers.adsterraNative.scriptUrl='REPLACE';
 await q.goto(BASE+'/');await q.waitForFunction(()=>window.GAMEVERSE_AD_OVERRIDES);const baseline=loads;await q.evaluate(()=>GameVerseAds.setConsent(true));await q.waitForFunction(()=>window.__mockGoogle);assert.equal(loads,baseline+1);assert.equal(await q.locator('ins.adsbygoogle').count(),0);assert.equal(await q.locator('[data-ad-placement]:not([hidden])').count(),0);
 await q.evaluate(()=>GameVerseAds.setConsent(true));await q.waitForTimeout(50);assert.equal(loads,baseline+1,'SDK loaded twice');
 // Ad-disable preference also blocks Auto ads on the next document.
 await q.evaluate(()=>GameVerseStorage.setItem('gameverse-ads-disabled','true'));await q.goto(BASE+'/games.html');await q.waitForFunction(()=>window.GAMEVERSE_AD_OVERRIDES);const disabledLoads=loads;await q.evaluate(()=>GameVerseAds.setConsent(true));await q.waitForTimeout(50);assert.equal(loads,disabledLoads);
 await q.evaluate(()=>GameVerseStorage.setItem('gameverse-ads-disabled','false'));
 // Fixed banner is safely skipped at 320px and rendered intact when width permits.
 fixture.providers.adsense.autoAds=false;fixture.providers.adsterra.key='fixture300x250';
 for(const width of [320,390]){await q.setViewportSize({width,height:844});await q.goto(BASE+'/games/fruit-slice-rush/play/');await q.waitForFunction(()=>window.GAMEVERSE_AD_OVERRIDES);await q.evaluate(()=>GameVerseAds.setConsent(true));const slot=q.locator('[data-ad-placement=game-bottom]');await slot.scrollIntoViewIfNeeded();await q.waitForFunction(e=>['live','collapsed'].includes(e.dataset.adState),await slot.elementHandle());assert.equal(await slot.locator('iframe').count(),width===320?0:1);if(width===390){const frame=await slot.locator('iframe').elementHandle().then(e=>e.contentFrame());await frame.waitForFunction(()=>document.body.textContent.includes('Mock display'));}checks++;}
 assert.deepEqual(errors,[]);await b.close();const result={routes:routes.length,checks,viewports:[320,390,768,1366],externalRequestsBeforeConsent:requests.length,browserErrors:errors,liveAccountsTested:false};fs.writeFileSync('AD-RELEASE-QA.json',JSON.stringify(result,null,2)+'\n');console.log('PASS: '+JSON.stringify(result));
})().catch(e=>{console.error(e);process.exit(1)});

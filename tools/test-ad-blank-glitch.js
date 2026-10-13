// Regression for the recorded blank white Adsterra frame. All vendor traffic is mocked.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const BASE=process.env.TEST_BASE_URL||'http://127.0.0.1:8766',baseConfig=JSON.parse(fs.readFileSync('ad-providers.json'));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/local/bin/chromium',args:['--no-sandbox']});let checks=0;const report=[];
 for(const mode of ['blank','blocked','blank-inner-frame','delayed','nested-frame','empty-native','blank-mobile','delayed-mobile']){
  const scenario=mode.replace('-mobile','');
  const raw=structuredClone(baseConfig);raw.providers.adsense.client='';raw.providers.adsense.autoAds=false;raw.providers.adsterraSmartlink.enabled=false;
  for(const name in raw.placements)raw.placements[name].enabled=name==='site-inline';
  raw.placements['site-inline']={enabled:true,provider:scenario==='empty-native'?'adsterraNative':'adsterra',fallback:[]};
  const context=await browser.newContext({serviceWorkers:'block',viewport:{width:mode.endsWith('-mobile')?390:980,height:1600}}),errors=[];let requests=0;
  await context.addInitScript(()=>{localStorage.setItem('gameverse-cookie-consent-v3',JSON.stringify({v:3,scope:'adsense-adsterra',allowed:true,at:Date.now()}));const real=window.setTimeout;window.setTimeout=(fn,ms,...args)=>real(fn,ms===15000?1200:ms,...args);});
  await context.route('**/*',r=>{
   const u=r.request().url();if(u.startsWith(BASE+'/ad-providers.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(raw)});if(u.startsWith(BASE))return r.continue();
   if(u==='https://fixture.example/creative')return r.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#263524;color:#e6eae2"><div style="height:250px;display:grid;place-content:center">Approved test creative</div></body>'});
   if(u===raw.providers.adsterra.scriptUrl||u===raw.providers.adsterraNative.scriptUrl){requests++;if(scenario==='blocked')return r.abort();
    const code=scenario==='delayed'?`setTimeout(()=>{document.body.innerHTML='<div style="height:250px;background:#202836;color:#e5e7ee;display:grid;place-content:center">Approved test advertisement</div>';},700)`:
     scenario==='nested-frame'?`const f=document.createElement('iframe');f.width=300;f.height=250;f.style.border='0';f.src='https://fixture.example/creative';document.body.append(f);`:
     scenario==='blank-inner-frame'?`const f=document.createElement('iframe');f.width=300;f.height=250;f.style.background='white';document.body.append(f);`:
     scenario==='empty-native'?`document.getElementById('${raw.providers.adsterraNative.containerId}').innerHTML='<div style="height:250px;background:white"><span></span></div>';`:'/* SDK loaded, no creative */';
    return r.fulfill({contentType:'application/javascript',body:code});
   }return r.abort();
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(BASE+'/games/');await page.waitForFunction(()=>window.GameVersePrivacy&&window.GameVerseAdConfig);
  const slot=page.locator('[data-ad-grid-break]').first();await page.waitForTimeout(250);await page.evaluate(()=>document.querySelector('[data-ad-grid-break]')?.scrollIntoView({block:'center',behavior:'instant'}));
  if(scenario==='delayed'){
   await page.waitForFunction(()=>document.querySelector('[data-ad-grid-break]')?.dataset.adState==='loading');
   assert.equal(await slot.locator('iframe').evaluate(f=>getComputedStyle(f).opacity),'0');checks++;
  }
  if(['delayed','nested-frame'].includes(scenario)){
   await page.waitForFunction(()=>document.querySelector('[data-ad-grid-break]')?.dataset.adState==='live');
   assert.equal(await slot.locator('iframe').evaluate(f=>getComputedStyle(f).opacity),'1');checks++;
  }else{
   if(scenario!=='blocked'){await page.waitForFunction(()=>document.querySelector('[data-ad-grid-break]')?.dataset.adState==='loading');assert.equal(await slot.locator('iframe,.gv-native-ad').evaluate(f=>getComputedStyle(f).opacity),'0');checks++;}
   await page.waitForFunction(()=>document.querySelector('[data-ad-grid-break]')?.dataset.adState==='collapsed');
   assert.equal(await slot.isVisible(),false);assert.equal(await slot.locator('iframe,.gv-native-ad').count(),0);checks+=2;
  }
  const previous=requests;await page.evaluate(()=>GameVerseAds.refresh());await page.evaluate(()=>GameVerseAdConfig.refresh());await page.waitForTimeout(150);assert.equal(requests,previous,'No-fill must not trigger retry/flicker loops');checks++;
  assert.deepEqual(errors,[]);checks++;
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));checks++;
  report.push({mode,requests,state:await slot.getAttribute('data-ad-state')});
  // Two trusted static states for the mandatory local HTML capture helper.
  if(['delayed','blank'].includes(scenario)){
   const html=await page.evaluate(()=>{const clone=document.documentElement.cloneNode(true);clone.querySelectorAll('script,base,link[rel=manifest]').forEach(n=>n.remove());const base=document.createElement('base');base.href=document.baseURI;clone.querySelector('head').prepend(base);clone.querySelectorAll('iframe').forEach(f=>{f.removeAttribute('src');f.srcdoc='<body style="margin:0;background:#202836;color:#e5e7ee"><div style="height:250px;display:grid;place-content:center">Approved test advertisement</div></body>';});const script=document.createElement('script');script.textContent="window.addEventListener('load',()=>{const s=document.querySelector('[data-ad-grid-break]');(s.hidden?s.nextElementSibling:s).scrollIntoView({block:'center'});});";clone.querySelector('body').append(script);return '<!doctype html>'+clone.outerHTML;});
   fs.mkdirSync('/data/glitch-review',{recursive:true});fs.writeFileSync('/data/glitch-review/'+mode+'.html',html);
  }
  await context.close();
 }
 await browser.close();fs.writeFileSync('AD-BLANK-GLITCH-QA.json',JSON.stringify({checks,report,vendorTraffic:'mocked'},null,2)+'\n');console.log('PASS: '+checks+' blank-ad glitch checks '+JSON.stringify(report));
})().catch(e=>{console.error(e);process.exit(1)});

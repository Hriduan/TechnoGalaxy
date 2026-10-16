// Fully intercepted provider fixtures. Never generates real ad impressions or clicks.
const {chromium}=require('playwright');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const root=path.resolve(__dirname,'..');const results=[];let assertions=0;
function ok(v,m){assert.ok(v,m);assertions++}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
async function run(name,{route='blogposts/buck-converter-duty-cycle-current-ripple/',width=1440,google=true,adsterra=true,reject=false,unfilled=false,blocked=false,signal=false}={}){
 console.log('Testing '+name);const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce'});const requests=[],errors=[];
 if(signal)await context.addInitScript(()=>Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true}));
 await context.route('https://**/*',async r=>{const u=r.request().url();requests.push(u);
 if(u.includes('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js')){
 if(blocked)return r.abort();return r.fulfill({contentType:'application/javascript',body:`window.__googleCalls=0;window.adsbygoogle.push=function(){const ad=[...document.querySelectorAll('ins.adsbygoogle')].find(x=>!x.dataset.testInitialized);if(!ad)throw Error('Repeated Google initialization');ad.dataset.testInitialized='true';window.__googleCalls++;ad.dataset.adStatus='${unfilled?'unfilled':'filled'}';${unfilled?'':`const creative=document.createElement('div');creative.textContent='SIMULATED AD — QA ONLY';creative.style.cssText='height:280px;display:grid;place-items:center;background:#e2eee8;color:#123';ad.append(creative);`}return 1};window.__tcfapi=(command,version,cb)=>{if(version!==2)throw Error('Wrong TCF API version');cb({cmpStatus:'loaded',cmpId:300,eventStatus:'tcloaded',gdprApplies:false},true)};window.googlefc.callbackQueue.forEach(x=>Object.values(x).forEach(f=>f()));`});
 }
 if(u.startsWith('https://bicea.org/22/'))return r.fulfill({contentType:'application/javascript',body:`window.__bannerCalls=(window.__bannerCalls||0)+1;const creative=document.createElement('iframe');creative.width=300;creative.height=250;creative.title='SIMULATED AD — QA ONLY';creative.srcdoc='<p>Simulated banner — QA only</p>';document.currentScript.parentElement.append(creative);`});
 if(u.startsWith('https://bicea.org/21/'))return r.fulfill({contentType:'application/javascript',body:`window.__nativeCalls=(window.__nativeCalls||0)+1;const c=document.getElementById('container-2eda836bfd3e92d1bec1f8b77bffb565');const a=document.createElement('a');a.textContent='Simulated native — QA only';a.href='#qa-only';a.style.cssText='display:block;padding:50px;background:#dcebe2;color:#123';c.append(a);`});
 return r.abort();});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8087/'+route);
 ok(requests.length===0,name+': no providers before permission');
 if(reject)await page.locator('[data-consent-reject]').click();
 else {await page.locator('[data-consent-manage]').click();if(!signal){await page.locator('[data-consent-provider=adsense]').setChecked(google);await page.locator('[data-consent-provider=adsterra]').setChecked(adsterra)}await page.locator('[data-consent-save]').click()}
 for(let pass=0;pass<3;pass++){
 const n=await page.locator('.ad-slot').count();for(let i=0;i<n;i++){const slot=page.locator('.ad-slot').nth(i);if(await slot.isVisible()){await slot.scrollIntoViewIfNeeded();await page.waitForTimeout(60)}}
 await page.locator('footer').scrollIntoViewIfNeeded();await page.waitForTimeout(150);await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(150);
 }
 const data=await page.evaluate(()=>({slots:[...document.querySelectorAll('.ad-slot')].map(s=>({id:s.dataset.adSlot,state:s.dataset.adState,network:s.dataset.adNetwork,attempted:s.dataset.adAttempted,visible:!!s.getBoundingClientRect().height,format:s.dataset.adFormat})),google:window.__googleCalls||0,banner:window.__bannerCalls||0,native:window.__nativeCalls||0,overflow:document.documentElement.scrollWidth>innerWidth+1,containers:document.querySelectorAll('#container-2eda836bfd3e92d1bec1f8b77bffb565').length}));
 ok(errors.length===0,name+': '+errors.join(';'));ok(!data.overflow,name+': no horizontal overflow');ok(data.banner<=1&&data.native<=1&&data.containers<=1,name+': no duplicate Adsterra keys');
 ok(!requests.some(u=>u.includes('arwf.org')||u.includes('bicea.org/14/')),name+': no redirects or social overlays');
 if(reject||signal||route==='contact/'||route==='404/')ok(requests.length===0,name+': rejected/excluded privacy choice makes zero provider requests');
 else if(google&&!adsterra&&!unfilled&&!blocked){ok(data.google>0,name+': Google initialized');ok(data.slots.filter(s=>s.visible).every(s=>s.state==='filled'&&s.network==='adsense'),name+': all visible slots filled by Google');}
 else if(adsterra){ok(data.banner+data.native+data.google>0,name+': a permitted provider is used');if(!google||unfilled||blocked)ok(data.banner+data.native>0,name+': Adsterra is used');if(google&&!unfilled&&!blocked)ok(data.slots.filter(s=>s.visible).every(s=>['filled','creative-present'].includes(s.state)),name+': all visible slots served');}
 if(name==='mobile-both'){await page.locator('[data-ad-slot=article-after-cover]').scrollIntoViewIfNeeded();await page.screenshot({path:'/data/tg-mobile-qa.png',fullPage:false})}const before=requests.length;await page.setViewportSize({width:width===390?1440:390,height:950});await page.waitForTimeout(300);
 // A newly visible desktop sidebar may legitimately make its first request; existing units never refresh.
 ok(await page.evaluate(()=>[...document.querySelectorAll('[data-ad-attempted]')].every(s=>new Set(s.dataset.adAttempted.split(',')).size===s.dataset.adAttempted.split(',').length)),name+': provider attempted once per slot');

 results.push({name,...data,interceptedRequests:requests.length});await context.close();
}
await run('desktop-both');await run('mobile-both',{width:390});await run('narrow-google',{width:320,adsterra:false});await run('desktop-google',{adsterra:false});await run('adsterra-only',{google:false});await run('google-unfilled',{unfilled:true});await run('google-blocked',{blocked:true});await run('rejected',{reject:true});await run('privacy-signal',{signal:true});for(const route of ['', 'articles/','topics/','updates/','about/'])await run('route-'+(route||'home'),{route,width:390});await run('contact-excluded',{route:'contact/'});await run('404-excluded',{route:'404/'});
await browser.close();const report={assertions,cases:results,actualProviderRequests:0,limitations:'Isolated mock delivery only. Does not prove real fill, account approval, provider policy compliance, regional CMP availability or earnings.'};fs.writeFileSync(path.join(root,'docs/AD-COVERAGE-QA.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({assertions,cases:results.map(x=>({name:x.name,google:x.google,banner:x.banner,native:x.native})),actualProviderRequests:0}));process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});

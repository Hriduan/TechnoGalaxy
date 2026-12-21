/* Explicit provider choices. Google bootstrap is paused; only genuine CMP signals resume Auto ads. */
(()=>{'use strict';const d=document,$=s=>d.querySelector(s),all=s=>[...d.querySelectorAll(s)];let cfg;try{cfg=JSON.parse($('#tg-ad-config')?.textContent||'{}')}catch{return}
const KEY='tg-consent-v1',VERSION=cfg.consentVersion||'ad-delivery-v2',MAX_AGE=Math.min(180,Number(cfg.consentMaxAgeDays)||180)*86400000;
const dialog=$('#privacy-dialog'),status=$('[data-consent-status]');let choice=null,tc=null,openingFocus=null,tcAttached=false,googleQueued=false,googleStarted=false,googleResumed=false,googleMode=null;
const pending=new Map(),loadedScripts=new Map(),scriptStates=new Map(),adsterraKeys=new Set();let adsterraQueue=Promise.resolve();
let globalAds=false,policyReady=false,policyRevision=0,policyEpoch=0,policyRequest=0,policyAppliedRequest=0;
const siteRoot=new URL(d.documentElement.dataset.siteRoot||'./',location.href),policyUrl=new URL('api/ad-policy',siteRoot);
const privacySignal=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1';
const say=text=>{if(status)status.textContent=text};
function read(){try{const v=JSON.parse(localStorage.getItem(KEY));if(!v||v.version!==VERSION||v.scope!==cfg.consentScope||typeof v.adsense!=='boolean'||typeof v.adsterra!=='boolean'||!Number.isFinite(v.at)||Date.now()-v.at<0||Date.now()-v.at>MAX_AGE)return null;return v}catch{return null}}
function localAllowed(network){return policyReady&&globalAds&&cfg.enabled===true&&!!choice&&Date.now()-choice.at>=0&&Date.now()-choice.at<=MAX_AGE&&!privacySignal()&&choice[network]===true&&cfg[network]?.enabled===true&&d.body.dataset.page!=='redirect'}
function googlePermission(){
 if(!localAllowed('adsense')||cfg.requireCertifiedCmp!==true||cfg.adsense?.consentIntegration!=='google-privacy-messaging')return false;
 if(!tc||tc.cmpStatus!=='loaded'||!Number.isInteger(tc.cmpId)||tc.cmpId<=0||!['tcloaded','useractioncomplete'].includes(tc.eventStatus))return false;
 if(tc.gdprApplies===false)return true; // Only the actual CMP declares applicability; never infer a country.
 return tc.gdprApplies===true&&typeof tc.tcString==='string'&&tc.tcString.length>10&&tc.vendor?.consents?.[755]===true&&tc.purpose?.consents?.[1]===true;
}
function allowed(network){if(network==='adsense')return googlePermission();return network==='adsterra'&&localAllowed(network)&&cfg.adsterra?.consentIntegration==='publisher-explicit-opt-in'}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(choice))}catch{say('Storage is unavailable. This choice applies to this page only.')}}
function pauseGoogle(){if(googleStarted)(window.adsbygoogle=window.adsbygoogle||[]).pauseAdRequests=1}
function script(url,target=d.head,network='adsense'){
 if(!globalAds)return Promise.reject(new Error('Advertising is disabled by the publisher.'));
 if(loadedScripts.has(url))return loadedScripts.get(url);
 scriptStates.set(network,'loading');const p=new Promise((resolve,reject)=>{
  const prepared=$('#tg-adsense-head-script')?.content?.querySelector('script');const s=prepared?.getAttribute('src')===url?prepared.cloneNode(false):d.createElement('script');
  s.async=network==='adsense';s.src=url;s.crossOrigin=network==='adsense'?'anonymous':null;if(network!=='adsense'){s.removeAttribute('crossorigin');s.dataset.cfasync='false'}s.referrerPolicy='strict-origin-when-cross-origin';s.dataset.tgAdNetwork=network;
  s.onload=()=>{scriptStates.set(network,'script-loaded');resolve()};s.onerror=()=>{scriptStates.set(network,'script-blocked');reject(new Error('Provider script blocked or unavailable'))};target.append(s)
 });loadedScripts.set(url,p);return p;
}
function stopProviderCode(){
 policyEpoch++;pauseGoogle();googleResumed=false;
 all('[data-tg-ad-network],script[src*=\"pagead2.googlesyndication.com\"],script[src*=\"bicea.org\"],script[src*=\"highperformanceformat.com\"],script[src*=\"profitabledisplaynetwork.com\"]').forEach(x=>x.remove());
 all('.ad-slot[data-ad-slot]').forEach(slot=>{slot.hidden=true;slot.dataset.adState='policy-off';slot.removeAttribute('data-ad-network');slot.querySelector('[data-ad-mount]')?.replaceChildren()});
 all('iframe[src*=\"google\"],iframe[id^=\"google_ads\"],ins.adsbygoogle').forEach(x=>x.remove());
 loadedScripts.clear();scriptStates.clear();adsterraKeys.clear();pending.clear();googleStarted=false;googleQueued=false;tcAttached=false;
}
function applyPolicy(value,requestId){
 if(requestId<policyAppliedRequest||!value||typeof value.enabled!=='boolean'||!Number.isInteger(value.revision)||value.revision<policyRevision)return;
 policyAppliedRequest=requestId;const changed=!policyReady||globalAds!==value.enabled;policyReady=true;policyRevision=value.revision;globalAds=value.enabled;
 d.documentElement.dataset.tgAds=globalAds?'on':'off';
 if(!globalAds)stopProviderCode();
 window.dispatchEvent(new CustomEvent('tg-ad-policy',{detail:{enabled:globalAds,revision:policyRevision}}));
 if(globalAds&&changed)refreshState();
}
async function pollPolicy(){
 const id=++policyRequest;
 try{const response=await fetch(policyUrl,{cache:'no-store',credentials:'omit',headers:{Accept:'application/json'}});if(!response.ok)throw Error();applyPolicy(await response.json(),id)}
 catch{if(!policyReady){policyReady=true;globalAds=false;d.documentElement.dataset.tgAds='off';stopProviderCode();window.dispatchEvent(new CustomEvent('tg-ad-policy',{detail:{enabled:false,revision:0}}))}}
}
function queueGoogleCallback(key,callback){window.googlefc=window.googlefc||{};window.googlefc.callbackQueue=window.googlefc.callbackQueue||[];window.googlefc.callbackQueue.push({[key]:callback})}
function attachCmp(){if(tcAttached||typeof window.__tcfapi!=='function')return;tcAttached=true;try{window.__tcfapi('addEventListener',2,(data,success)=>{
 const wasResumed=googleResumed,oldMode=googleMode;tc=success&&data?data:null;const permitted=googlePermission();googleMode=permitted&&(tc.gdprApplies===false||tc.purpose?.consents?.[3]===true&&tc.purpose?.consents?.[4]===true)?'personalized-eligible':'non-personalized';
 if(wasResumed&&(!permitted||oldMode!==googleMode)){pauseGoogle();googleResumed=false;location.reload();return}refreshState()
 })}catch{tc=null;tcAttached=false;pauseGoogle()}}
function startGoogle(){
 if(!localAllowed('adsense')||googleStarted||(cfg.adsense?.autoAds!==true&&!Object.values(cfg.adsense?.slots||{}).some(v=>/^\d{6,16}$/.test(String(v))))||!/^ca-pub-\d{16}$/.test(cfg.adsense.clientId||''))return;
 googleStarted=true;(window.adsbygoogle=window.adsbygoogle||[]).pauseAdRequests=1;
 if(!googleQueued){googleQueued=true;queueGoogleCallback('CONSENT_API_READY',attachCmp);queueGoogleCallback('CONSENT_DATA_READY',attachCmp)}
 // AdSense deploys the owner's published Privacy & messaging UI. Do not wait for that UI before loading its bootstrap.
 script('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(cfg.adsense.clientId)).then(()=>{attachCmp();resumeGoogle()}).catch(()=>{pauseGoogle();say('Google’s script was blocked or unavailable. No automatic retry is made.')});attachCmp();
}
function resumeGoogle(){if(!googleStarted||scriptStates.get('adsense')!=='script-loaded'||!googlePermission()){pauseGoogle();return}
 const ads=window.adsbygoogle=window.adsbygoogle||[];ads.requestNonPersonalizedAds=tc.gdprApplies===true&&!(tc.purpose?.consents?.[3]===true&&tc.purpose?.consents?.[4]===true)?1:0;googleMode=ads.requestNonPersonalizedAds?'non-personalized':'personalized-eligible';ads.pauseAdRequests=0;googleResumed=true;
}
function refreshState(){if(!localAllowed('adsense'))pauseGoogle();startGoogle();resumeGoogle();all('.ad-slot[data-ad-slot]').forEach(slot=>{
 if(['loading','provider-script-loaded','creative-present','loaded','requested','filled'].includes(slot.dataset.adState))return;
 const primary=cfg.placementNetworks?.[slot.dataset.adSlot]||cfg.defaultNetwork||'adsense';
 if(!slot.dataset.adAttempted)slot.dataset.adState=allowed(primary)||allowed('adsense')||allowed('adsterra')?'ready':'consent-required';
 });activateVisible()}
function detailView(settings){const details=$('[data-consent-details]'),summary=$('[data-consent-summary]');if(details)details.hidden=!settings;if(summary)summary.hidden=settings;dialog.scrollTop=0}
function show(settings=false){if(!dialog)return;openingFocus=d.activeElement;detailView(settings);all('[data-consent-provider]').forEach(input=>{input.checked=choice?.[input.dataset.consentProvider]===true&&!privacySignal();input.disabled=privacySignal()});say(privacySignal()?'Your browser privacy signal is active. Optional advertising remains blocked.':'');if(!dialog.open)dialog.showModal();$('#privacy-title')?.focus({preventScroll:true});dialog.scrollTop=0}
function clearAds(){all('.ad-slot[data-ad-slot]').forEach(slot=>{slot.dataset.adState=slot.hasAttribute('data-ad-unconfigured')?'unconfigured':'consent-required';const mount=slot.querySelector('[data-ad-mount]');if(mount){mount.replaceChildren();const text=d.createElement('span');text.dataset.adPlaceholder='';text.textContent='Advertising space';mount.append(text)}})}
function save(values){const hadCode=loadedScripts.size>0;pauseGoogle();choice={version:VERSION,scope:cfg.consentScope,at:Date.now(),adsense:!privacySignal()&&values.adsense===true,adsterra:!privacySignal()&&values.adsterra===true};persist();dialog?.close();openingFocus?.focus?.();
 // Third-party JavaScript cannot be unloaded reliably; reload before applying a changed choice after initialization.
 if(hadCode){location.reload();return}clearAds();refreshState();
}
function sizeFor(slot,mount){const width=Math.floor(mount.getBoundingClientRect().width),banner=slot.dataset.adFormat==='banner';return banner?(width>=728?[728,90]:width>=320?[320,100]:null):width>=300?[300,250]:width>=250?[250,250]:null}
function validSlotConfig(network,slot){const id=slot.dataset.adSlot,unit=cfg[network]?.slots?.[id]||cfg[network]?.slots?.default;if(!unit)return null;if(network==='adsense')return /^\d{6,16}$/.test(String(unit))&&/^ca-pub-\d{16}$/.test(cfg.adsense.clientId)?unit:null;
 if(typeof unit!=='object'||unit.enabled===false||!(/^[a-f0-9]{32}$/i.test(unit.key||''))||!['banner','native'].includes(unit.kind||'banner'))return null;
 try{const u=new URL(unit.scriptUrl);if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||!cfg.adsterra.approvedScriptHosts.includes(u.hostname))return null;
 const native=unit.kind==='native',bicea=u.hostname==='bicea.org',expected='/'+(native?'21':'22')+'/'+unit.key;if(bicea?u.pathname!==expected:native||u.pathname!=='/'+unit.key+'/invoke.js')return null;
 if(native&&unit.containerId!=='container-'+unit.key)return null;if(!Number.isInteger(unit.width)||!Number.isInteger(unit.height)||unit.width<250||unit.width>728||unit.height<90||unit.height>300)return null;return unit}catch{return null}}
// Provider keys are page-scoped. Never clone a single native container or replay a banner tag.
function adsterraCandidate(slot){
 const ids=[slot.dataset.adSlot,...(cfg.adsterra?.fallbackPlacements||[])];
 for(const id of ids){const unit=validSlotConfig('adsterra',{dataset:{adSlot:id}});if(!unit||adsterraKeys.has(unit.key))continue;
 const width=slot.querySelector('[data-ad-mount]')?.getBoundingClientRect().width||0;
 if(unit.kind==='native'?width>=300:width>=unit.width)return unit;
 }return null;
}
function attempted(slot,network){return (slot.dataset.adAttempted||'').split(',').includes(network)}
function selectProvider(slot){
 const primary=cfg.placementNetworks?.[slot.dataset.adSlot]||cfg.defaultNetwork||'adsense';
 for(const network of [...new Set([primary,...(cfg.fallbackOrder||['adsense','adsterra'])])]){
  if(attempted(slot,network)||!allowed(network))continue;
  const unit=network==='adsterra'?adsterraCandidate(slot):validSlotConfig(network,slot);
  if(unit)return {network,unit};
 }return null;
}
function tryFallback(slot){slot.dataset.adState='ready';queueMicrotask(()=>{if(!pending.has(slot))activate(slot)})}
async function fill(slot,network,unit){if(!allowed(network)||slot.hidden)return;const epoch=policyEpoch,mount=slot.querySelector('[data-ad-mount]'),size=network==='adsense'?null:[unit.width,unit.height];if(network==='adsense'&&mount.getBoundingClientRect().width<120)return;
 if(network==='adsense'){
  await script('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(cfg.adsense.clientId));if(epoch!==policyEpoch||!allowed(network)||slot.hidden)return;
  // One responsive element per placement; the same approved unit ID can identify separate elements.
  const ad=d.createElement('ins');ad.className='adsbygoogle';ad.style.cssText='display:block';ad.dataset.adClient=cfg.adsense.clientId;ad.dataset.adSlot=String(unit);ad.dataset.adFormat='auto';ad.dataset.fullWidthResponsive='true';
  slot.dataset.adState='requested';slot.dataset.adNetwork='adsense';mount.replaceChildren(ad);
  const syncFill=()=>{if(['filled','unfilled'].includes(ad.dataset.adStatus)){slot.dataset.adState=ad.dataset.adStatus;if(ad.dataset.adStatus==='unfilled')tryFallback(slot)}};const fillObserver=new MutationObserver(syncFill);fillObserver.observe(ad,{attributes:true,attributeFilter:['data-ad-status']});
  // Script download is shared; each new, measurable placement is initialized exactly once.
  (window.adsbygoogle=window.adsbygoogle||[]).push({});syncFill();
 }else{
  if(unit.width!==size[0]||unit.height!==size[1]||adsterraKeys.has(unit.key))return;
  adsterraKeys.add(unit.key);slot.dataset.adFormat=unit.kind==='native'?'native':'rectangle';slot.dataset.adState='loading';slot.dataset.adNetwork=network;
  // Execute the approved display tag in the page, not in an unapproved wrapper iframe.
  adsterraQueue=adsterraQueue.catch(()=>{}).then(async()=>{if(!allowed(network)||slot.hidden)return;mount.replaceChildren();
   if(unit.kind==='native'){const container=d.createElement('div');container.id=unit.containerId;mount.append(container)}else window.atOptions={key:unit.key,format:'iframe',height:unit.height,width:unit.width,params:{}};
   const hasCreative=()=>!!mount.querySelector('iframe,img,object,embed,a[href],video');
   const detect=()=>{if(hasCreative()){slot.dataset.adState='creative-present';mount.querySelectorAll('[data-ad-placeholder]').forEach(x=>x.remove())}};
   const creativeObserver=new MutationObserver(detect);creativeObserver.observe(mount,{childList:true,subtree:true});
	   try{await script(unit.scriptUrl,mount,'adsterra');if(epoch!==policyEpoch||!globalAds){mount.replaceChildren();return}slot.dataset.adState=hasCreative()?'creative-present':'provider-script-loaded';detect()}
   catch{creativeObserver.disconnect();tryFallback(slot)}
  });await adsterraQueue;
 }slot.dataset.adNetwork=network;
}
function activate(slot){
 if(!slot||slot.hidden||slot.dataset.adReady!=='true'||['loaded','loading','provider-script-loaded','creative-present','requested','filled'].includes(slot.dataset.adState)||pending.has(slot))return;
 if(['unavailable','unfilled'].includes(slot.dataset.adState))slot.dataset.adState='ready';
 const selected=selectProvider(slot);if(!selected){slot.dataset.adState=slot.dataset.adAttempted?'unavailable':'consent-required';return}
 const mount=slot.querySelector('[data-ad-mount]');if(!mount||mount.getBoundingClientRect().width<120)return;
 const {network,unit}=selected;slot.dataset.adAttempted=[slot.dataset.adAttempted,network].filter(Boolean).join(',');
 slot.dataset.adFormat=network==='adsense'?'responsive':unit.kind==='native'?'native':'rectangle';
 slot.dataset.adNetwork=network;slot.dataset.adState='loading';
 const promise=fill(slot,network,unit).catch(()=>{slot.dataset.adState='unavailable'});pending.set(slot,promise);
 promise.finally(()=>{pending.delete(slot);if(['ready','unavailable','unfilled'].includes(slot.dataset.adState))activate(slot)});
}
function activateVisible(){all('.ad-slot[data-ad-slot]').forEach(activate)}
function openGoogleSettings(){if(typeof window.TG_OPEN_CERTIFIED_CMP==='function'){window.TG_OPEN_CERTIFIED_CMP();return}if(!localAllowed('adsense')){say('Select Google AdSense and save first to open its published consent message.');return}startGoogle();queueGoogleCallback('CONSENT_API_READY',()=>{if(typeof window.googlefc?.showRevocationMessage==='function')window.googlefc.showRevocationMessage()})}
let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(activateVisible,150)});
const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.dataset.adReady='true';activate(e.target)}},{rootMargin:'200px 0px'}):null;all('.ad-slot[data-ad-slot]').forEach(s=>{if(observer)observer.observe(s);else s.dataset.adReady='true'});
d.addEventListener('click',e=>{const target=e.target instanceof Element?e.target:null;if(!target)return;if(target.closest('[data-consent-open]'))show(true);else if(target.closest('[data-consent-accept]'))save({adsense:true,adsterra:true});else if(target.closest('[data-consent-reject]'))save({adsense:false,adsterra:false});else if(target.closest('[data-consent-manage]')){detailView(true);$('[data-consent-back]')?.focus()}else if(target.closest('[data-consent-back]')){detailView(false);$('[data-consent-manage]')?.focus()}else if(target.closest('[data-consent-save]'))save(Object.fromEntries(all('[data-consent-provider]').map(input=>[input.dataset.consentProvider,input.checked])));else if(target.closest('[data-open-certified-cmp]'))openGoogleSettings();else if(target.closest('[data-ad-preference]'))setTimeout(activateVisible,0)});
dialog?.addEventListener('cancel',e=>{e.preventDefault();save({adsense:false,adsterra:false})});window.addEventListener('storage',e=>{if(e.key===KEY){pauseGoogle();location.reload()}});
choice=read();if(!choice&&d.body.dataset.page!=='redirect')show();void pollPolicy();setInterval(()=>void pollPolicy(),800);
// Callback queue handles late CMP startup; bounded polling also supports an API that appears after the library load.
let checks=0;const timer=setInterval(()=>{if(googleStarted)attachCmp();if(tcAttached||++checks>=90)clearInterval(timer)},1000);
function diagnostic(){const googleReason=!localAllowed('adsense')?'local-choice-or-privacy-signal':scriptStates.get('adsense')==='script-blocked'?'script-blocked':!tc?'awaiting-google-cmp':!googlePermission()?'cmp-permission-not-granted':googleResumed?'auto-ads-ready':'waiting-for-script';return{version:'ad-delivery-v3',adsense:{reason:googleReason,script:scriptStates.get('adsense')||'not-requested',requestsPaused:googleStarted?(window.adsbygoogle?.pauseAdRequests!==0):true,autoAdsConfigured:cfg.adsense?.autoAds===true,displayUnits:[...new Set(Object.values(cfg.adsense?.slots||{}))],placements:all('[data-ad-network=adsense]').map(s=>({placement:s.dataset.adSlot,state:s.dataset.adState})),cmpStatus:tc?.cmpStatus||'unavailable',gdprApplies:typeof tc?.gdprApplies==='boolean'?tc.gdprApplies:'unknown'},adsterra:{permitted:allowed('adsterra'),script:scriptStates.get('adsterra')||'not-requested',placements:all('[data-ad-network=adsterra]').map(s=>({placement:s.dataset.adSlot,state:s.dataset.adState}))},scope:'Code-path readiness only, not provider approval, fill or earnings. No consent strings or personal identifiers included.'}}
window.TG_PRIVACY=Object.freeze({open:()=>show(true),canLoadAds:network=>allowed(network),status:()=>({...diagnostic(),publisherPolicy:{enabled:globalAds,ready:policyReady,revision:policyRevision}})});
})();

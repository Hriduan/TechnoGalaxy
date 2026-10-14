/* Consent and lazy, fixed-size display ads. No AI credentials or automatic consent strings. */
(()=>{'use strict';const d=document,$=s=>d.querySelector(s),all=s=>[...d.querySelectorAll(s)];let cfg;try{cfg=JSON.parse($('#tg-ad-config')?.textContent||'{}')}catch{return}
const KEY='tg-consent-v1',VERSION=cfg.consentVersion||'free-consent-v1',MAX_AGE=Math.min(180,Number(cfg.consentMaxAgeDays)||180)*86400000;
const dialog=$('#privacy-dialog'),status=$('[data-consent-status]');let choice=null,tc=null,openingFocus=null,tcAttached=false;const pending=new Map(),loadedScripts=new Map(),adsterraKeys=new Set();
const privacySignal=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1';
const say=text=>{if(status)status.textContent=text};
function read(){try{const v=JSON.parse(localStorage.getItem(KEY));if(!v||v.version!==VERSION||v.scope!==cfg.consentScope||typeof v.adsense!=='boolean'||typeof v.adsterra!=='boolean'||!Number.isFinite(v.at)||Date.now()-v.at<0||Date.now()-v.at>MAX_AGE)return null;return v}catch{return null}}
function allowed(network){if(!choice||Date.now()-choice.at>MAX_AGE||privacySignal()||choice[network]!==true||!cfg[network]?.enabled)return false;if(!cfg.requireCertifiedCmp)return false; // This release never bypasses the certified-CMP gate.
 if(!tc||tc.cmpStatus!=='loaded'||!Number.isInteger(tc.cmpId)||tc.cmpId<=0||cfg.cmpCertificationVerified!==true||tc.cmpId!==cfg.cmpApprovedId||!['tcloaded','useractioncomplete'].includes(tc.eventStatus))return false;
 if(tc.gdprApplies===false)return true; // Only the real CMP, not a client-side country guess, supplies this result.
 const id=cfg[network].vendorId;return tc.gdprApplies===true&&typeof tc.tcString==='string'&&tc.tcString.length>10&&Number.isInteger(id)&&tc.vendor?.consents?.[id]===true&&[1,3,4,7].every(p=>tc.purpose?.consents?.[p]===true);
}
function refreshState(){all('[data-ad-slot]').forEach(slot=>{if(slot.dataset.adState!=='loaded')slot.dataset.adState=choice&&(choice.adsense||choice.adsterra)?'awaiting-provider-consent':'consent-required'});activateVisible()}
function attachCmp(){if(tcAttached||typeof window.__tcfapi!=='function')return;tcAttached=true;try{window.__tcfapi('addEventListener',2,(data,success)=>{tc=success&&data?data:null;const revoked=tc?.eventStatus==='useractioncomplete'&&all('[data-ad-state=loaded]').some(slot=>!allowed(slot.dataset.adNetwork));if(revoked){clearAds();location.reload();return}refreshState()})}catch{tc=null}}
function show(settings=false){if(!dialog)return;openingFocus=d.activeElement;const details=$('[data-consent-details]');if(details)details.hidden=!settings;all('[data-consent-provider]').forEach(input=>{input.checked=choice?.[input.dataset.consentProvider]===true&&!privacySignal();input.disabled=privacySignal()});say(privacySignal()?'Your browser privacy signal is active. Optional advertising remains blocked.':'');if(!dialog.open)dialog.showModal();$('#privacy-title')?.focus({preventScroll:true});dialog.scrollTop=0;$('[data-consent-accept]').textContent='Accept'}
function clearAds(){all('[data-ad-slot]').forEach(slot=>{slot.dataset.adState='consent-required';const mount=slot.querySelector('[data-ad-mount]');if(mount){mount.replaceChildren();const text=d.createElement('span');text.dataset.adPlaceholder='';text.textContent='Reserved advertising space';mount.append(text)}})}
function save(values){const hadAds=all('[data-ad-state=loaded]').length>0||loadedScripts.size>0;choice={version:VERSION,scope:cfg.consentScope,at:Date.now(),adsense:!privacySignal()&&values.adsense===true,adsterra:!privacySignal()&&values.adsterra===true};try{localStorage.setItem(KEY,JSON.stringify(choice))}catch{say('Storage is unavailable. Your choice applies to this page only.')}
 dialog?.close();openingFocus?.focus?.();clearAds();attachCmp();refreshState();
 // Reload any changed/saved choice after an initialization: third-party scripts and once-per-page units cannot be safely reset in place.
 if(hadAds){location.reload();return}
 if((choice.adsense||choice.adsterra)&&(!cfg.adsense?.enabled&&!cfg.adsterra?.enabled||!tc)){const toast=$('[data-toast]');if(toast){toast.textContent=!cfg.adsense?.enabled&&!cfg.adsterra?.enabled?'Your choice is saved. Advertising is not configured on this site yet.':'Your choice is saved. Ads stay blocked until required provider consent is complete.';toast.hidden=false;setTimeout(()=>toast.hidden=true,6000)}say('Choice saved. Ads stay blocked until publisher IDs and required certified consent are configured.');if(typeof window.googlefc?.showRevocationMessage==='function')window.googlefc.showRevocationMessage()}
}
function script(url){if(loadedScripts.has(url))return loadedScripts.get(url);const p=new Promise((resolve,reject)=>{const prepared=$('#tg-adsense-head-script')?.content?.querySelector('script');const s=prepared?.getAttribute('src')===url?prepared.cloneNode(false):d.createElement('script');s.async=true;s.src=url;s.crossOrigin='anonymous';s.referrerPolicy='strict-origin-when-cross-origin';s.onload=resolve;s.onerror=()=>reject(new Error('Provider script blocked'));d.head.append(s)});loadedScripts.set(url,p);return p}
function sizeFor(slot,mount){const width=Math.floor(mount.getBoundingClientRect().width),banner=slot.dataset.adFormat==='banner';return banner?(width>=728?[728,90]:width>=320?[320,100]:null):width>=300?[300,250]:width>=250?[250,250]:null}
function validSlotConfig(network,slot){const id=slot.dataset.adSlot,unit=cfg[network]?.slots?.[id]||cfg[network]?.slots?.default;if(!unit)return null;if(network==='adsense')return /^\d{6,16}$/.test(String(unit))&&/^ca-pub-\d{16}$/.test(cfg.adsense.clientId)?unit:null;
 if(typeof unit!=='object'||unit.enabled===false||!(/^[a-f0-9]{32}$/i.test(unit.key||''))||!['banner','native'].includes(unit.kind||'banner'))return null;
 try{const u=new URL(unit.scriptUrl);if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||!cfg.adsterra.approvedScriptHosts.includes(u.hostname))return null;
 const native=unit.kind==='native',bicea=u.hostname==='bicea.org',expected='/'+(native?'21':'22')+'/'+unit.key;
 if(bicea?u.pathname!==expected:native||u.pathname!=='/'+unit.key+'/invoke.js')return null;
 if(native&&unit.containerId!=='container-'+unit.key)return null;
 if(!Number.isInteger(unit.width)||!Number.isInteger(unit.height)||unit.width<250||unit.width>728||unit.height<90||unit.height>300)return null;
 return unit}catch{return null}}

async function fill(slot,network,unit){if(!allowed(network)||slot.hidden)return;const mount=slot.querySelector('[data-ad-mount]'),size=sizeFor(slot,mount);if(!size)return;
 if(network==='adsense'){
  await script('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(cfg.adsense.clientId));if(!allowed(network)||slot.hidden)return;
  const ad=d.createElement('ins');ad.className='adsbygoogle';ad.style.cssText=`display:inline-block;width:${size[0]}px;height:${size[1]}px`;ad.dataset.adClient=cfg.adsense.clientId;ad.dataset.adSlot=String(unit);mount.replaceChildren(ad);(window.adsbygoogle=window.adsbygoogle||[]).push({});
 }else{
  // Fixed envelopes only. No same-origin, popups, automatic top-navigation or parent-DOM access.
  if(unit.width!==size[0]||unit.height!==size[1]||adsterraKeys.has(unit.key))return;
  const iframe=d.createElement('iframe');iframe.title='Advertisement from Adsterra';iframe.width=String(size[0]);iframe.height=String(size[1]);iframe.loading='lazy';iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.setAttribute('sandbox','allow-scripts allow-top-navigation-by-user-activation');iframe.style.border='0';
  const options=JSON.stringify({key:unit.key,format:'iframe',height:size[1],width:size[0],params:{}}).replace(/</g,'\\u003c');const escape=value=>String(value).replace(/[&"<>]/g,c=>({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[c]));const url=escape(unit.scriptUrl);
  const code=unit.kind==='native'?'<div id="'+escape(unit.containerId)+'"></div><script async="async" data-cfasync="false" src="'+url+'"><\/script>':'<script>var atOptions='+options+';<\/script><script src="'+url+'"><\/script>';
  iframe.srcdoc='<!doctype html><html><head><meta name="referrer" content="strict-origin-when-cross-origin"></head><body style="margin:0">'+code+'</body></html>';if(!allowed(network)||slot.hidden)return;adsterraKeys.add(unit.key);mount.replaceChildren(iframe);
 }
 slot.dataset.adState='loaded';slot.dataset.adNetwork=network;
}
function activate(slot){if(!slot||slot.hidden||slot.dataset.adReady!=='true'||slot.dataset.adState==='loaded'||pending.has(slot))return;const network=cfg.placementNetworks?.[slot.dataset.adSlot]||cfg.defaultNetwork||'adsense';if(!['adsense','adsterra'].includes(network)||!allowed(network))return;const unit=validSlotConfig(network,slot);if(!unit){slot.dataset.adState='not-configured';return}
 // Each placement has one selected provider and one initialization. No automatic unfilled-ad refresh or provider waterfall.
 if(network==='adsterra'&&adsterraKeys.has(unit.key)){slot.dataset.adState='unit-already-used';return}
 const promise=fill(slot,network,unit).catch(()=>{slot.dataset.adState='blocked-or-unavailable'});pending.set(slot,promise);promise.finally(()=>pending.delete(slot));
}
function activateVisible(){all('[data-ad-slot]').forEach(activate)}
let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(activateVisible,150)});
const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.dataset.adReady='true';activate(e.target)}},{rootMargin:'200px 0px'}):null;all('[data-ad-slot]').forEach(s=>observer?.observe(s));
d.addEventListener('click',e=>{const target=e.target instanceof Element?e.target:null;if(!target)return;if(target.closest('[data-consent-open]'))show(true);else if(target.closest('[data-consent-accept]'))save({adsense:true,adsterra:true});else if(target.closest('[data-consent-reject]'))save({adsense:false,adsterra:false});else if(target.closest('[data-consent-manage]')){$('[data-consent-details]').hidden=false;$('[data-consent-save]').hidden=false;all('[data-consent-provider]')[0]?.focus()}else if(target.closest('[data-consent-save]'))save(Object.fromEntries(all('[data-consent-provider]').map(input=>[input.dataset.consentProvider,input.checked])));else if(target.closest('[data-open-certified-cmp]')){if(typeof window.TG_OPEN_CERTIFIED_CMP==='function')window.TG_OPEN_CERTIFIED_CMP();else if(typeof window.googlefc?.showRevocationMessage==='function')window.googlefc.showRevocationMessage();else say('The publisher has not installed a certified consent provider yet. Optional ads remain blocked.')}else if(target.closest('[data-ad-preference]'))setTimeout(activateVisible,0)});
dialog?.addEventListener('cancel',e=>{e.preventDefault();save({adsense:false,adsterra:false})});window.addEventListener('storage',e=>{if(e.key===KEY){const prior=choice;choice=read();if(prior&&(prior.adsense||prior.adsterra)&&(!choice||!choice.adsense||!choice.adsterra))location.reload();else refreshState()}});
choice=read();attachCmp();refreshState();if(!choice&&d.body.dataset.page!=='redirect')show();
// A CMP may load later. Poll for its real API only; never fabricate a CMP or consent string.
let checks=0;const timer=setInterval(()=>{attachCmp();if(tcAttached||++checks>=30)clearInterval(timer)},1000);
window.TG_PRIVACY=Object.freeze({open:()=>show(true),canLoadAds:network=>allowed(network)});
})();

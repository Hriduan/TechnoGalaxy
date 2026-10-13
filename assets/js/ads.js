// Gameplay never waits for this adapter. Automatic fullscreen placements are retired.
// Approved rewarded ads are opt-in; the publisher must connect its required CMP.
window.GameVerseAds = (() => {
  const settings = {...(window.GAMEVERSE_CONFIG?.ads || {}),...(window.GAMEVERSE_AD_OVERRIDES||{})};
  // Legacy settings remain readable; all new keys belong in site.config.json.
  const google = settings.providers?.adsense;
  const config = {...settings, client: google ? (google.enabled ? google.client : '') : settings.client};
  const query = new URLSearchParams(location.search);
  let loadedClient='',needsReload=false,consentExplicit=false;
  // Consent must come from the publisher's compliant CMP; a script or publisher ID is not consent.
  // Runtime requireConsent settings are applied before any provider requests.
  let consent = settings.requireConsent !== true, ready = false, loading = null, h5Ready = null, request = null, failed = false;
  let bypass = query.get('ads-off') === '1';
  try {
    if (bypass) sessionStorage.setItem('gv-ad-free-session', 'true');
    bypass ||= sessionStorage.getItem('gv-ad-free-session') === 'true';
  } catch {}
  function allowed() {
    return !bypass && !failed && config.enabled === true && consent && navigator.onLine !== false &&
      /^ca-pub-\d{16}$/.test(config.client || '') &&
      window.GameVerseStorage?.getItem('gameverse-ads-disabled') !== 'true';
  }
  function signal(name, detail = {}) { document.dispatchEvent(new CustomEvent(name, {detail})); }
  function load() {
    if (!allowed()) return Promise.resolve(false);
    if (ready) return Promise.resolve(true);
    if (loading) return loading;
    loading = new Promise(resolve => {
      window.adsbygoogle ||= [];
      const enqueue = value => window.adsbygoogle.push(value);
      // Keep an existing network integration instead of overwriting its real functions.
      if (typeof window.adBreak !== 'function') window.adBreak = enqueue;
      if (typeof window.adConfig !== 'function') window.adConfig = enqueue;
      let settled = false;
      const script = document.createElement('script');
      script.dataset.gvGoogleBootstrap='joint-consent'; script.async = true; script.crossOrigin = 'anonymous';
      script.dataset.adClient = config.client;
      script.dataset.adFrequencyHint = '120s';
      if (config.testMode) script.dataset.adbreakTest = 'on';
      script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(config.client);
      const finish = ok => {
        if (settled) return;
        settled = true; clearTimeout(timer); ready = ok;if(ok)loadedClient=config.client;
        if (!ok) { failed = true; script.remove(); }
        resolve(ok);
      };
      const timer = setTimeout(() => finish(false), 10000);
      // Display units only need the downloaded SDK; H5 readiness is checked
      // separately for a player-requested revive.
      script.onload = () => finish(allowed());
      script.onerror = () => finish(false);
      document.head.append(script);
    });
    return loading;
  }
  async function rewardReady() {
    if (!await load() || !allowed()) return false;
    if (h5Ready) return h5Ready;
    h5Ready = new Promise(resolve => {
      let settled = false;
      const finish = ok => { if (settled) return; settled = true; clearTimeout(timer); resolve(ok); };
      const timer = setTimeout(() => finish(false), 2500);
      try { window.adConfig({preloadAdBreaks: 'on', sound: 'off', onReady: () => finish(allowed())}); }
      catch { finish(false); }
    });
    return h5Ready;
  }
  function offerRevive(offer, reward) {
    if (request || config.rewardedEnabled !== true) return Promise.resolve(false);
    return (async () => {
      if (!await rewardReady() || !allowed() || request) return false;
      return new Promise(resolve => {
        const current = {started: false, earned: false, finished: false, timer: null};
        request = current;
        const live = () => request === current && !current.finished;
        const finish = value => {
          if (!live()) return;
          current.finished = true; clearTimeout(current.timer); request = null;
          if (current.started) signal('gameverse:ad-end');
          resolve(value);
        };
        const timeout = () => {
          if (!live()) return;
          failed = true;
          if (!current.started) {
            // A malformed SDK might call back late. Request a fresh, ad-free document
            // before resuming, rather than risking a late ad over a new run.
            signal('gameverse:ad-recovery', {active: false});
            finish(false);
          } else {
            // Never run the game behind an ad or invent a reward after a timer.
            signal('gameverse:ad-recovery', {active: true});
          }
        };
        current.timer = setTimeout(timeout, 2500);
        try {
          window.adBreak({
            type: 'reward', name: 'optional_revive',
            beforeReward(showAd) { if (live() && allowed()) offer(showAd); },
            beforeAd() {
              if (!live()) return;
              current.started = true;
              clearTimeout(current.timer); current.timer = setTimeout(timeout, 90000);
              signal('gameverse:ad-start');
            },
            adViewed() { if (live() && current.started) current.earned = true; },
            adDismissed() { if (live()) current.earned = false; },
            afterAd() {
              // Some providers omit adBreakDone. afterAd is enough to unlock play,
              // but only a prior adViewed callback can earn the reward.
              if (!live()) return;
              if (current.earned) { try { reward(); } catch {} }
              finish(current.earned);
            },
            adBreakDone() {
              if (!live()) return;
              if (current.earned) { try { reward(); } catch {} }
              finish(current.earned);
            }
          });
        } catch { failed = true; signal('gameverse:ad-recovery', {active: false}); finish(false); }
      });
    })().catch(() => false);
  }
  const placements = new Map();
  const escapeHTML = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeJSON = value => JSON.stringify(value).replace(/</g,'\\u003c');
  function https(value) { try { const u=new URL(value);return u.protocol==='https:'?u.href:null; } catch { return null; } }
  function displayAllowed(providerId) {
    // Joint site permission gates every provider. Google's CMP remains authoritative.
    const permission=consent;
    return !bypass && permission && settings.enabled === true && navigator.onLine !== false && window.GameVerseStorage?.getItem('gameverse-ads-disabled') !== 'true';
  }
  function placeholder(element, name, final=false) {
    final ||= !providerChain(name).some(id=>settings.providers?.[id]?.enabled===true);
    // Keep the measured region stable during consent/no-fill/fallback transitions.
    // Only a provider change replaces creative contents; config polling never refreshes live ads.
    if(element.childNodes.length)element.replaceChildren();
    if(settings.placeholders === false){
      let rejected=false;try{const record=JSON.parse(window.GameVerseStorage?.getItem('gameverse-cookie-consent-v3')||'null');rejected=record?.v===3&&record.allowed===false;}catch{}
      element.hidden = rejected || bypass || window.GameVerseStorage?.getItem('gameverse-ads-disabled')==='true';
      const state=placements.get(element);
      element.dataset.adState = final || state?.exhausted ? 'unfilled' : !slotAllowed(name) ? 'blocked' : 'waiting';
      return;
    }
    element.hidden = false;
    const text=document.createElement('div');text.className='gv-ad-placeholder';
    const title=document.createElement('span');title.textContent='Ad space · '+(settings.placements?.[name]?.label||name);
    const note=document.createElement('small');note.textContent='Placeholder — no live ad request';text.append(title,note);element.append(text);
    element.dataset.adState='placeholder';
  }
  // Try the next configured provider in the same slot (e.g. AdSense no-fill -> Adsterra).
  function nextProvider(element,state){
    if(!element.isConnected)return;
    state.providerIndex=(state.providerIndex||0)+1;state.attempted=false;state.pending=false;state.version++;
    const chain=providerChain(state.name);
    if(state.providerIndex>=chain.length){state.exhausted=true;placeholder(element,state.name,true);return;}
    placeholder(element,state.name);setTimeout(()=>mountPlacement(element,state.name),0);
  }
  function providerChain(name){
    const placement=settings.placements?.[name]||{};
    const first=placement.provider||settings.defaultProvider||'adsense';
    return [first,...(Array.isArray(placement.fallbacks)?placement.fallbacks:[])].filter((id,i,a)=>{
      const p=settings.providers?.[id];
      return a.indexOf(id)===i && p?.enabled===true && (p.type!=='adsense'||/^\d+$/.test(placement.slot||p.slots?.[name]||''));
    });
  }
  function slotAllowed(name){return providerChain(name).some(id=>displayAllowed(id));}
  function frameFor(provider) {
    const frame=document.createElement('iframe');frame.title='Advertisement';frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox'+(provider.type==='script'?' allow-same-origin':''));
    frame.width=Math.max(1,Math.min(1200,Number(provider.width)||300));frame.height=Math.max(50,Math.min(600,Number(provider.height)||250));
    return frame;
  }
  async function mountPlacement(element,name='game-bottom') {
    if(!element)return;
    const placement=settings.placements?.[name]||{enabled:true};
    if(placement.enabled===false){element.hidden=true;return;}
    if(!placements.has(element)){placements.set(element,{name,pending:false,visible:false,version:0,attempted:false,providerIndex:0,exhausted:false});placeholder(element,name);observer?.observe(element);sizeObserver?.observe(element);}
    const state=placements.get(element);
    if(!state.visible||state.pending||state.attempted||state.exhausted||element.dataset.adState==='live'||!slotAllowed(name))return;
    const chain=providerChain(name).filter(id=>displayAllowed(id));
    if(!chain.length||!chain[state.providerIndex||0]){state.exhausted=true;placeholder(element,name,true);return;}
    const id=chain[state.providerIndex||0];
    const provider={...(settings.providers?.[id]||{}),...(placement.options||{})};
    if(provider.enabled!==true){nextProvider(element,state);return;}
    state.providerId=id;state.pending=true;const version=state.version;
    const live=()=>state.version===version&&displayAllowed(id);
    try {
      if(provider.type==='adsense') {
        const slot=placement.slot||provider.slots?.[name];
        if(!/^ca-pub-\d{16}$/.test(provider.client||'')||!/^\d+$/.test(slot||'')){state.pending=false;nextProvider(element,state);return;}
        if(!await load()){if(live()){state.pending=false;nextProvider(element,state);}return;}
        if(!live())return;
        // Do not enqueue until a visible slot has a measurable width.
        if(element.getBoundingClientRect().width<50)return;
        const ins=document.createElement('ins');ins.className='adsbygoogle';ins.style.display='block';
        ins.dataset.adClient=provider.client;ins.dataset.adSlot=slot;ins.dataset.adFormat='auto';ins.dataset.fullWidthResponsive='true';
        if(settings.testMode)ins.dataset.adtest='on';
        state.attempted=true;element.replaceChildren(ins);element.hidden=false;element.dataset.adState='live';
        // No-fill / blocked SDK falls back to the reserved placeholder.
        const mutation=new MutationObserver(()=>{if(ins.dataset.adStatus==='unfilled'){mutation.disconnect();if(live())nextProvider(element,state)}});
        mutation.observe(ins,{attributes:true,attributeFilter:['data-ad-status']});
        window.adsbygoogle.push({});
        // Keep a slowly rendering ad; only move on when no ad frame ever appeared.
        setTimeout(()=>{if(live()&&ins.isConnected&&!ins.dataset.adStatus&&!ins.querySelector('iframe')){mutation.disconnect();nextProvider(element,state);}},20000);
      } else if(provider.type==='iframe'||provider.type==='script') {
        const url=https(provider.type==='iframe'?provider.url:provider.scriptUrl);if(!url){state.pending=false;nextProvider(element,state);return;}if(!live())return;
        const frame=frameFor(provider);
        // Fixed provider units must fit, not be clipped or squeezed into narrow slots.
        if(Number(frame.width)>element.clientWidth-parseFloat(getComputedStyle(element).paddingLeft)-parseFloat(getComputedStyle(element).paddingRight)-2){if(element.clientWidth>0){state.pending=false;nextProvider(element,state);}return;}
        if(provider.type==='iframe') frame.src=url;
        else {
          const name=provider.globalName||'atOptions';if(!/^[A-Za-z_$][\w$]*$/.test(name))return;
          const options={...(provider.options||{}),...(placement.keys||{})};
          frame.dataset.gvProvider=provider.type;frame.srcdoc='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><script>window['+safeJSON(name)+']='+safeJSON(options)+';<\/script><script data-cfasync="false" src="'+escapeHTML(url)+'"><\/script></body></html>';
        }
        frame.addEventListener('error',()=>{if(live())nextProvider(element,state)},{once:true});
        state.attempted=true;element.replaceChildren(frame);element.hidden=false;element.dataset.adState='live';
      } else if(provider.type==='native') {
        // Adsterra Native Banner renders in-page (it sizes itself); one container per key per page.
        const url=https(provider.scriptUrl),key=String(provider.key||'');
        if(!url||!/^[A-Za-z0-9]+$/.test(key)||document.getElementById('container-'+key)){state.pending=false;nextProvider(element,state);return;}
        if(!live())return;
        const box=document.createElement('div');box.id='container-'+key;box.className='gv-native-ad';
        const script=document.createElement('script');script.async=true;script.dataset.cfasync='false';script.src=url;
        script.onerror=()=>{if(live())nextProvider(element,state)};
        state.attempted=true;const viewport=document.createElement('div');viewport.className='gv-native-viewport';viewport.append(box,script);element.replaceChildren(viewport);element.hidden=false;element.dataset.adState='live';
        // A downloaded empty script is not an ad. Fall through once, never refresh a filled unit.
        setTimeout(()=>{if(live()&&box.isConnected&&box.childElementCount===0)nextProvider(element,state);},15000);
      }
    } catch {if(live())nextProvider(element,placements.get(element));}
    finally{state.pending=false;}
  }
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const entry of entries){const state=placements.get(entry.target);if(!state)continue;state.visible=entry.isIntersecting;if(state.visible)mountPlacement(entry.target,state.name);}
  },{rootMargin:'100px'}):null;
  const sizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{
    for(const entry of entries){const element=entry.target,state=placements.get(element);if(!state)continue;
      const frame=element.querySelector('iframe');
      if(frame&&element.clientWidth>0&&Number(frame.width)>element.clientWidth-parseFloat(getComputedStyle(element).paddingLeft)-parseFloat(getComputedStyle(element).paddingRight)-2){nextProvider(element,state);}
      else if(element.dataset.adState!=='live')mountPlacement(element,state.name);
    }
  }):null;
  let sponsoredBox=null,socialLoaded=false;
  function extraPageEligible(){
    return typeof document.querySelector==='function' &&
      !/(?:^|\/)(?:privacy|offline|recover|repair|404)(?:\.html|\/|\/index\.html)$/.test(location.pathname||'');
  }
  function refreshExtras(){
    if(!extraPageEligible())return;
    const permitted=displayAllowed(),smart=settings.providers?.adsterraSmartlink;
    if(permitted&&smart?.enabled&&https(smart.url)){
      if(!sponsoredBox){
        sponsoredBox=document.createElement('aside');sponsoredBox.className='gv-sponsored-offer';
        sponsoredBox.dataset.sponsoredOffer='';sponsoredBox.setAttribute('aria-label','Advertisement');
        const footer=document.querySelector('[data-footer]');
        if(footer)footer.before(sponsoredBox);else document.querySelector('main')?.append(sponsoredBox);
      }
      if(sponsoredBox.dataset.url!==smart.url){
        const label=document.createElement('span');label.textContent='ADVERTISEMENT';
        const link=document.createElement('a');link.textContent='Sponsored offers ↗';
        link.href=https(smart.url);link.target='_blank';link.rel='sponsored noopener noreferrer';
        sponsoredBox.replaceChildren(label,link);sponsoredBox.dataset.url=smart.url;
      }
      sponsoredBox.hidden=false;
    }else if(sponsoredBox){sponsoredBox.replaceChildren();sponsoredBox.dataset.url='';sponsoredBox.hidden=true;}
    const social=settings.providers?.adsterraSocial;
    // One optional Social Bar per document, never on a player. The provider owns its overlay.
    if(permitted&&social?.enabled&&!socialLoaded&&!document.querySelector('[data-game-canvas]')&&https(social.scriptUrl)){
      const script=document.createElement('script');script.async=true;script.dataset.cfasync='false';
      script.dataset.gvSocial='';script.src=https(social.scriptUrl);document.body.append(script);socialLoaded=true;
    }
    // Popunder is intentionally never injected. Loaded page-level SDKs require a reload on revocation.
  }
  function autoAdsAllowed(){
    const path=location.pathname||'';
    const utility=/(?:^|\/)(?:privacy|offline|recover|repair|404)(?:\.html|\/|\/index\.html)$/.test(path);
    return settings.providers?.adsense?.autoAds===true && !utility && !document.querySelector?.('[data-game-canvas]');
  }
  function refreshPlacements(){
    for(const [element] of placements){if(!element.isConnected){observer?.unobserve(element);sizeObserver?.unobserve(element);placements.delete(element);}}
    refreshExtras();
    // Auto ads uses the publisher SDK and dashboard settings; no invented numeric units.
    // Keep Auto ads off player/error/privacy pages to avoid intrusive automated placements.
    if(displayAllowed('adsense')&&autoAdsAllowed())void load();
    for(const [element,state] of placements){
      if((!slotAllowed(state.name)||(state.providerId&&!displayAllowed(state.providerId)))&&element.dataset.adState!=='blocked'){state.version++;state.pending=false;state.attempted=false;state.providerIndex=0;state.exhausted=false;placeholder(element,state.name);}
      else{if(element.dataset.adState!=='live'&&!state.exhausted&&element.hidden)placeholder(element,state.name);mountPlacement(element,state.name);}
    }
  }
  function applyConfig(next){
    if(!next||typeof next!=='object')return {applied:false};
    // Never reload an existing live unit to manufacture extra impressions.
    const value={...next};if(JSON.stringify(value)===settings._lastAppliedSignature)return {applied:false,needsReload};const signature=JSON.stringify(value);if(ready&&next.providers?.adsense?.client!==loadedClient&&next.providers?.adsense?.enabled){needsReload=true;value.providers={...next.providers,adsense:{...settings.providers.adsense}};}
    if(!consentExplicit&&Object.hasOwn(value,'requireConsent'))consent=value.requireConsent!==true;
    Object.assign(settings,value);settings._lastAppliedSignature=signature;Object.assign(config,value);for(const [element,state] of placements){if(settings.placements?.[state.name]?.enabled===false){state.version++;state.pending=false;state.attempted=false;placeholder(element,state.name);element.hidden=true;}else if(element.dataset.adState!=='live'){state.version++;state.pending=false;state.attempted=false;state.providerIndex=0;state.exhausted=false;if(element.hidden)placeholder(element,state.name);}}const google=settings.providers?.adsense;config.client=google?.enabled?google.client:'';
    refreshPlacements();signal('gameverse:ads-updated',{needsReload});return {applied:true,needsReload};
  }
  function discoverPlacements(){
    document.querySelectorAll('[data-ad-placement]').forEach(element=>{
      mountPlacement(element,element.dataset.adPlacement);
      if(!observer){const state=placements.get(element);if(state){state.visible=true;mountPlacement(element,state.name);}}
    });
  }
  function bootPlacements(){
    const main=document.querySelector('main');if(!main)return;
    const utility=/(?:^|\/)(?:privacy|offline|recover|repair|404)(?:\.html|\/|\/index\.html)$/.test(location.pathname||'');
    if(utility)return;
    const isGame=!!document.querySelector('[data-game-canvas]');
    if(isGame){
      // Native recommendations sit below the game and related content, not beside controls.
      const native=document.querySelector('[data-ad-placement="game-side"]');
      if(native)main.append(native);
    }
    const add=(name,where)=>{const slot=document.createElement('aside');slot.className='gv-ad-slot';slot.dataset.adPlacement=name;slot.setAttribute('aria-label','Advertisement');where(slot);};
    if(!isGame){
      const sections=Array.from(main.children).filter(e=>e.matches('section,article'));
      add('site-top',slot=>{const anchor=main.querySelector('[data-ad-top-after]');if(anchor)anchor.after(slot);else main.prepend(slot);});
      if(sections.length>1&&!['offline.html','privacy.html'].includes(document.documentElement.dataset.gvPage||location.pathname.split('/').pop()))add('site-content',slot=>{const anchor=main.querySelector('[data-ad-content-after]');(anchor||sections[Math.floor(sections.length/2)]).after(slot);});
    }
    if(!isGame){
      // Additional ads only between substantial sections, never inside controls or text.
      const sections=Array.from(main.children).filter(e=>e.matches('section,article'));
      let extra=0;
      for(const section of sections){
        if(extra>=2)break;
        if(section.matches('.page-intro,.lobby-hero,[data-ad-top-after]')||section.nextElementSibling?.matches('[data-ad-placement]'))continue;
        if(section.querySelector('.game-card')||section.textContent.trim().split(/\s+/).length>=70){add('site-inline',slot=>section.after(slot));extra++;}
      }
    }else{
      const related=main.querySelector('.arena-next');if(related)add('game-content',slot=>related.after(slot));
    }
    if(!isGame)add('site-bottom',slot=>{const footer=document.querySelector('[data-footer]');if(footer)footer.before(slot);else main.append(slot);});
    discoverPlacements();
    refreshPlacements();
  }
  document.addEventListener('gameverse:cards-updated',()=>{discoverPlacements();refreshPlacements();});
  document.addEventListener('gameverse:ad-consent', event => {consentExplicit=true;consent=event.detail?.allowed===true;refreshPlacements();});
  document.addEventListener('gameverse:ad-preference',()=>{
    const hadCode=!!document.querySelector('[data-gv-google-bootstrap],.gv-native-viewport script,.gv-ad-slot iframe,.game-ad-slot iframe,[data-gv-social]');
    refreshPlacements();
    if(hadCode&&window.GameVerseStorage?.getItem('gameverse-ads-disabled')==='true')location.reload();
  });
  window.addEventListener?.('online',refreshPlacements);window.addEventListener?.('offline',refreshPlacements);
  if(typeof document.querySelector==='function'){
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bootPlacements,{once:true});else bootPlacements();
  }
  return {
    setConsent(value) { consentExplicit=true;consent=value===true;refreshPlacements();signal("gameverse:ads-updated"); },
    mountPlacement, applyConfig, refresh:refreshPlacements,
    getStatus(){return {googleManagedConsent:settings.googleManagedConsent===true,googleSdkLoaded:ready,googleSdkFailed:failed,jointAdvertisingPermission:consent,thirdPartyPermission:consent,deviceAdsDisabled:window.GameVerseStorage?.getItem('gameverse-ads-disabled')==='true'};},
    // Kept for compatibility with older integrations; neither can gate play now.
    preroll: () => Promise.resolve(false),
    betweenRuns: () => Promise.resolve(false),
    completeRun() {},
    isEnabled: () => allowed() && config.rewardedEnabled === true,
    isBusy: () => !!request,
    isActive: () => request?.started === true,
    offerRevive,
    mountBanner(element) { return mountPlacement(element,'game-bottom'); }
  };
})();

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
      script.dataset.gvGoogleBootstrap='managed-cmp'; script.async = true; script.crossOrigin = 'anonymous';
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
    // Site permission is required for every provider. Google still handles its CMP.
    const permission=consent;
    return !bypass && permission && settings.enabled === true && navigator.onLine !== false && window.GameVerseStorage?.getItem('gameverse-ads-disabled') !== 'true';
  }
  // A downloaded SDK / loaded wrapper is not proof that a creative exists.
  // This probe can run in the isolated banner document as well as a native container.
  function watchCreative(root,onready,onempty,timeout=15000){
    let ended=false,timer;const loaded=new WeakSet(),listeners=new Map();
    const win=root.ownerDocument.defaultView;
    const shown=node=>{const r=node.getBoundingClientRect(),css=win.getComputedStyle(node);return r.width>0&&r.height>0&&css.display!=='none'&&css.visibility!=='hidden';};
    const cleanup=()=>{ended=true;clearTimeout(timer);mutation.disconnect();for(const [node,listener] of listeners)node.removeEventListener('load',listener);listeners.clear();};
    const finish=filled=>{if(ended)return;cleanup();(filled?onready:onempty)();};
    function check(){
      if(ended)return;
      for(const node of root.querySelectorAll('iframe,img,video,canvas,object,embed')){
        if(!listeners.has(node)){const listener=()=>{loaded.add(node);check();};listeners.set(node,listener);node.addEventListener('load',listener);}
        if(!shown(node))continue;
        if(node.tagName==='IMG'&&node.complete&&node.naturalWidth>0)return finish(true);
        if(node.tagName==='IFRAME'){
          const source=node.getAttribute('src')||'',srcdoc=node.getAttribute('srcdoc');
          if(!srcdoc&&(!source||source==='about:blank'))continue;
          if(loaded.has(node)){
            // Accessible empty wrappers must not be mistaken for ads. Opaque vendor
            // documents can only be judged by a completed load, not inspected.
            try{const body=node.contentDocument?.body;if(body&&!body.textContent.trim()&&!body.querySelector('img,iframe,video,canvas,object,embed'))continue;}catch{}
            return finish(true);
          }
        }else if(loaded.has(node)||node.tagName==='CANVAS'&&node.width>0&&node.height>0)return finish(true);
      }
      const walker=root.ownerDocument.createTreeWalker(root,win.NodeFilter.SHOW_TEXT);
      let node;while(node=walker.nextNode()){const parent=node.parentElement;if(node.textContent.trim()&&parent&&!parent.closest('script,style,noscript')&&shown(parent))return finish(true);}
    }
    const mutation=new win.MutationObserver(check);mutation.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['src','srcdoc','style','class','width','height']});
    timer=setTimeout(()=>finish(false),timeout);check();return cleanup;
  }
  function cleanupPlacement(state){state?.cleanup?.();if(state)state.cleanup=null;}
  function placeholder(element, name, final=false) {
    final ||= !providerChain(name).some(id=>settings.providers?.[id]?.enabled===true);
    cleanupPlacement(placements.get(element));element.replaceChildren();
    if(settings.placeholders === false){
      // Production: no "placeholder" boxes for visitors. Reserve space only while an ad can still
      // load; collapse the slot when nothing will be shown so empty boxes never clutter pages.
      const state=placements.get(element);
      element.hidden = element.dataset.adDensityBlocked==='true' || final || state?.exhausted === true || !slotAllowed(name);
      if(!element.hidden){const sizes=providerChain(name).map(id=>settings.providers?.[id]?.height||250);element.style.minHeight=(Math.max(250,...sizes)+36)+'px';}
      element.dataset.adState = element.hidden ? 'collapsed' : 'waiting';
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
    if(!element||element.dataset.adDensityBlocked==='true')return;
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
    const live=()=>element.isConnected&&state.version===version&&displayAllowed(id);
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
        if(Number(frame.width)>element.clientWidth-24){if(element.clientWidth>0){state.pending=false;nextProvider(element,state);}return;}
        state.attempted=true;frame.loading='eager';frame.style.background='transparent';
        element.hidden=false;element.dataset.adState='loading';
        let settled=false,watchdog;
        const stop=()=>{clearTimeout(watchdog);window.removeEventListener('message',message);};
        const finish=filled=>{if(settled||!live())return;settled=true;stop();if(filled)element.dataset.adState='live';else nextProvider(element,state);};
        const token=String(Date.now())+'-'+Math.random().toString(36).slice(2);
        const message=event=>{if(event.source===frame.contentWindow&&event.data?.type==='gv-ad-frame'&&event.data.token===token&&['filled','empty'].includes(event.data.status))finish(event.data.status==='filled');};
        window.addEventListener('message',message);state.cleanup=()=>{settled=true;stop();};
        watchdog=setTimeout(()=>finish(false),15000);
        if(provider.type==='iframe'){
          frame.src=url;
          // Generic approved embeds are opaque; a load event is the available signal.
          frame.addEventListener('load',()=>finish(true),{once:true});
        }else{
          const globalName=provider.globalName||'atOptions';
          if(!/^[A-Za-z_$][\w$]*$/.test(globalName)){finish(false);return;}
          const options={...(provider.options||{}),...(placement.keys||{})};
          // Keep the wrapper transparent and unrevealed until a creative renders.
          // Catch inner script failures; iframe error events alone never did that.
          const probe='('+watchCreative.toString()+')(document.body,()=>report("filled"),()=>report("empty"));';
          frame.srcdoc='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:transparent!important;color:#d2dbea}body{min-height:1px}</style></head><body><script>const report=status=>parent.postMessage({type:"gv-ad-frame",token:'+safeJSON(token)+',status},"*");window['+safeJSON(globalName)+']='+safeJSON(options)+';'+probe+'<\/script><script src="'+escapeHTML(url)+'" onerror="report(\'empty\')"><\/script></body></html>';
        }
        frame.addEventListener('error',()=>finish(false),{once:true});
        element.replaceChildren(frame);
      } else if(provider.type==='native') {
        // Adsterra Native Banner renders in-page (it sizes itself); one container per key per page.
        const url=https(provider.scriptUrl),key=String(provider.key||'');
        if(!url||!/^[A-Za-z0-9]+$/.test(key)||document.getElementById('container-'+key)){state.pending=false;nextProvider(element,state);return;}
        if(!live())return;
        const box=document.createElement('div');box.id='container-'+key;box.className='gv-native-ad';
        const script=document.createElement('script');script.async=true;script.dataset.cfasync='false';script.src=url;
        script.onerror=()=>{if(live())nextProvider(element,state)};
        state.attempted=true;element.hidden=false;element.dataset.adState='loading';
        // Native wrappers can also be empty despite containing layout divs/scripts.
        element.replaceChildren(box);
        state.cleanup=watchCreative(box,()=>{if(live())element.dataset.adState='live';},()=>{if(live())nextProvider(element,state);});
        element.append(script);
      }
    } catch {if(live())nextProvider(element,placements.get(element));}
    finally{state.pending=false;}
  }
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const entry of entries){const state=placements.get(entry.target);if(!state)continue;state.visible=entry.isIntersecting;if(state.visible)mountPlacement(entry.target,state.name);}
  },{rootMargin:'100px'}):null;
  const sizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{
    for(const entry of entries){const element=entry.target,state=placements.get(element);if(!state)continue;
      // Once mounted, a creative keeps the same frame through resize. A mobile
      // toolbar/keyboard height change must never advance a provider or retry it.
      if(['live','loading'].includes(element.dataset.adState)||state.attempted)continue;
      mountPlacement(element,state.name);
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
    refreshExtras();
    // Auto ads uses the publisher SDK and dashboard settings; no invented numeric units.
    // Keep Auto ads off player/error/privacy pages to avoid intrusive automated placements.
    if(displayAllowed('adsense')&&extraPageEligible()&&!document.querySelector?.('[data-game-canvas]')&&settings.providers?.adsense?.enabled)void load();
    for(const [element,state] of placements){
      if(!element.isConnected){cleanupPlacement(state);observer?.unobserve(element);sizeObserver?.unobserve(element);placements.delete(element);continue;}
      if(element.dataset.adDensityBlocked==='true'){element.hidden=true;continue;}
      if(!slotAllowed(state.name)||(state.providerId&&!displayAllowed(state.providerId))){state.version++;state.pending=false;state.attempted=false;state.providerIndex=0;state.exhausted=false;placeholder(element,state.name);}
      else{if(element.dataset.adState!=='live'&&!state.exhausted&&element.hidden)placeholder(element,state.name);mountPlacement(element,state.name);}
    }
  }
  function applyConfig(next){
    if(!next||typeof next!=='object')return {applied:false};
    // Only changed provider/placement data can reset a pending or exhausted unit.
    const signature=name=>JSON.stringify({enabled:settings.enabled,placement:settings.placements?.[name],providers:settings.providers});
    const previous=new Map(Array.from(placements,([element,state])=>[element,signature(state.name)]));
    const value={...next};if(ready&&next.providers?.adsense?.client!==loadedClient&&next.providers?.adsense?.enabled){needsReload=true;value.providers={...next.providers,adsense:{...settings.providers.adsense}};}
    if(!consentExplicit&&Object.hasOwn(value,'requireConsent'))consent=value.requireConsent!==true;
    Object.assign(settings,value);Object.assign(config,value);for(const [element,state] of placements){if(settings.placements?.[state.name]?.enabled===false){state.version++;state.pending=false;state.attempted=false;placeholder(element,state.name);element.hidden=true;}else if(element.dataset.adState!=='live'&&previous.get(element)!==signature(state.name)){cleanupPlacement(state);state.version++;state.pending=false;state.attempted=false;state.providerIndex=0;state.exhausted=false;if(element.hidden)placeholder(element,state.name);}}const google=settings.providers?.adsense;config.client=google?.enabled?google.client:'';
    refreshPlacements();signal('gameverse:ads-updated',{needsReload});return {applied:true,needsReload};
  }
  function bootPlacements(){
    const main=document.querySelector('main');if(!main||!extraPageEligible())return;
    const isGame=!!document.querySelector('[data-game-canvas]');
    const add=(name,where,extra=false)=>{const slot=document.createElement('aside');slot.className='gv-ad-slot';slot.dataset.adPlacement=name;if(extra)slot.dataset.adExtra='true';slot.setAttribute('aria-label','Advertisement');where(slot);return slot;};
    if(isGame){
      const gameBottom=document.querySelector('[data-ad-placement="game-bottom"]');if(gameBottom)main.querySelector('.arena-layout')?.after(gameBottom);
      const native=document.querySelector('[data-ad-placement="game-side"]');if(native)main.append(native);
      add('site-bottom',slot=>main.append(slot),true);
      // More opportunities below the arena, supported by the game's own tips.
      // Nothing is inserted into the canvas, toolbar or touch controls.
      const id=window.GAMEVERSE_GAME_ID||new URLSearchParams(location.search).get('id');
      const game=(window.GAMEVERSE_GAMES||[]).find(g=>g.id===id)||(window.GAMEVERSE_GAMES||[])[0];
      if(game?.guide){
        const guide=document.createElement('section');guide.className='content-section seo-guide gv-play-guide';guide.dataset.playGuide='';
        const heading=document.createElement('h2');heading.textContent='Tips for your next run';
        const tips=document.createElement('p');tips.textContent=game.guide;guide.append(heading,tips);main.append(guide);
        add('site-inline',slot=>main.append(slot),true);
      }
    }else{
      const sections=Array.from(main.querySelectorAll(':scope > section,:scope > article'));
      const top=main.querySelector('.support-actions')||main.querySelector('[data-ad-top-after]')||sections[0];
      if(top)add('site-top',slot=>top.after(slot));
      const middle=main.querySelector('[data-ad-content-after]')||sections[Math.floor(sections.length/2)];
      if(middle&&middle!==top)add('site-content',slot=>middle.after(slot));
      // Candidates only; short sections are filtered out by the density budget.
      sections.forEach((section,index)=>{if(index>sections.indexOf(top)&&section!==middle&&section!==sections.at(-1))add('site-inline',slot=>section.after(slot),true);});
      add('site-bottom',slot=>main.append(slot));
    }
    function register(){
      document.querySelectorAll('[data-ad-placement]').forEach(element=>{
        mountPlacement(element,element.dataset.adPlacement);
        if(!observer){const state=placements.get(element);if(state){state.visible=true;mountPlacement(element,state.name);}}
      });
    }
    function gridBreaks(){
      main.querySelectorAll('[data-home-grid],[data-game-grid]:not([data-limit])').forEach(grid=>{
        const cards=Array.from(grid.children).filter(e=>e.classList.contains('game-card'));
        const columns=Math.max(1,getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length);
        const legacyInterval=Math.ceil(8/columns)*columns;
        const extraInterval=Math.ceil(4/columns)*columns;
        const indices=new Map();
        for(let index=extraInterval;index<cards.length;index+=extraInterval)indices.set(index,false);
        for(let index=legacyInterval;index<cards.length;index+=legacyInterval)indices.set(index,true);
        // Existing nodes, including pending creatives, stay attached on resize.
        for(const [index,legacy] of Array.from(indices).sort((a,b)=>a[0]-b[0])){
          if(!cards[index-1].nextElementSibling?.matches('[data-ad-grid-break]')){
            const slot=add('site-inline',slot=>cards[index-1].after(slot),!legacy);slot.dataset.adGridBreak='';slot.dataset.adLegacy=String(legacy);
          }
        }
      });
    }
    function density(){
      const mobile=window.innerWidth<=760,gap=mobile?600:320,max=isGame?4:(mobile?6:8);
      const units=Array.from(main.querySelectorAll('[data-ad-placement]'));
      let occupied=0;
      // A read-only measurement pass. Never unhide slots just to measure them:
      // doing so feeds ResizeObserver and changes the surrounding grid layout.
      const positions=units.map(element=>{
        const box=element.getBoundingClientRect();let top=box.top+scrollY;
        if(!box.height){
          let before=element.previousElementSibling;
          while(before&&(!before.getBoundingClientRect().height||before.matches('[data-ad-placement]')))before=before.previousElementSibling;
          top=(before?before.getBoundingClientRect().bottom+scrollY:element.parentElement.getBoundingClientRect().top+scrollY)+(parseFloat(getComputedStyle(element).marginTop)||0);
        }
        const pos={element,top,natural:top-occupied};occupied+=box.height;return pos;
      });
      const stage=main.querySelector('.arena-layout');
      const safe=pos=>!isGame||!stage||pos.top>=stage.getBoundingClientRect().bottom+scrollY+140;
      const enabled=pos=>settings.placements?.[pos.element.dataset.adPlacement]?.enabled!==false;
      const chosen=positions.filter(pos=>enabled(pos)&&pos.element.dataset.adLayoutChosen==='true');
      // Core/legacy opportunities are considered before new extra positions.
      // Once chosen, a slot's eligibility is latched for this document. Scroll,
      // toolbar-height changes and creative loads never switch it on and off.
      const candidates=positions.filter(pos=>enabled(pos)&&pos.element.dataset.adLayoutChosen!=='true').sort((a,b)=>Number(a.element.dataset.adExtra==='true')-Number(b.element.dataset.adExtra==='true'));
      for(const pos of candidates){
        if(chosen.length>=max||!safe(pos)||chosen.some(other=>Math.abs(pos.natural-other.natural)<gap))continue;
        pos.element.dataset.adLayoutChosen='true';chosen.push(pos);
      }
      for(const pos of positions){
        const element=pos.element,selected=enabled(pos)&&element.dataset.adLayoutChosen==='true';
        element.dataset.adDensityBlocked=String(!selected);
        if(!selected&&!['live','loading'].includes(element.dataset.adState))element.hidden=true;
      }
    }
    gridBreaks();density();register();refreshPlacements();
    let timer;
    const schedule=()=>{clearTimeout(timer);timer=setTimeout(()=>{gridBreaks();density();register();refreshPlacements();},120);};
    let layoutWidth=window.innerWidth;
    window.addEventListener('resize',()=>{if(window.innerWidth===layoutWidth)return;layoutWidth=window.innerWidth;schedule();});
    document.addEventListener('gameverse:ad-config-updated',schedule);
    document.addEventListener('gameverse:ads-updated',()=>{density();});
    // Filters re-render card grids. Recreate breaks without leaking detached units.
    main.querySelectorAll('[data-home-grid],[data-game-grid]:not([data-limit])').forEach(grid=>{
      new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&n.classList?.contains('game-card'))))schedule();}).observe(grid,{childList:true});
    });
  }
  document.addEventListener('gameverse:ad-consent', event => {consentExplicit=true;consent=event.detail?.allowed===true;refreshPlacements();});
  document.addEventListener('gameverse:ad-preference',()=>{refreshPlacements();if((ready||loading||socialLoaded)&&window.GameVerseStorage?.getItem('gameverse-ads-disabled')==='true')window.location?.reload?.();});
  window.addEventListener?.('online',refreshPlacements);window.addEventListener?.('offline',refreshPlacements);
  if(typeof document.querySelector==='function'){
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bootPlacements,{once:true});else bootPlacements();
  }
  return {
    setConsent(value) { const revoke=consent&&value!==true,pageSdkActive=ready||loading||socialLoaded||document.querySelector?.('.gv-native-ad');consentExplicit=true;consent=value===true;refreshPlacements();if(revoke&&pageSdkActive){needsReload=true;window.location?.reload?.();}signal("gameverse:ads-updated"); },
    mountPlacement, applyConfig, refresh:refreshPlacements,
    getStatus(){return {googleManagedConsent:settings.googleManagedConsent===true,googleSdkLoaded:ready,googleSdkFailed:failed,thirdPartyPermission:consent,combinedPermission:consent,needsReload,deviceAdsDisabled:window.GameVerseStorage?.getItem('gameverse-ads-disabled')==='true'};},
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

// Ad network adapter. OFF by default; no network call without publisher approval AND consent.
// Connect a Google-certified CMP before calling GameVerseAds.setConsent(true).
window.GameVerseAds = (() => {
  const cfg=window.GAMEVERSE_CONFIG?.ads||{};
  let consent=false,readyPromise,ready=false,busy=false,lastAd=0,rounds=0;
  try{lastAd=Number(sessionStorage.getItem('gv-last-ad'))||0;rounds=Number(sessionStorage.getItem('gv-ad-rounds'))||0;}catch{}
  const allowed=()=>cfg.enabled===true&&/^ca-pub-\d{16}$/.test(cfg.client||'')&&consent&&navigator.onLine!==false&&GameVerseStorage.getItem('gameverse-ads-disabled')!=='true';
  function load(){
    if(!allowed())return Promise.resolve(false);
    if(ready)return Promise.resolve(true);
    if(readyPromise)return readyPromise;
    readyPromise=new Promise(resolve=>{
      window.adsbygoogle=window.adsbygoogle||[];
      window.adBreak=window.adConfig=function(o){window.adsbygoogle.push(o);};
      const s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.dataset.adClient=cfg.client;s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(cfg.client);
      if(cfg.testMode)s.dataset.adbreakTest='on';
      s.dataset.adFrequencyHint=String(Math.max(120,cfg.minIntervalSeconds||120))+'s';
      let settled=false;
      const finish=ok=>{if(settled)return;settled=true;clearTimeout(timer);ready=ok;if(!ok)s.remove();resolve(ok);};
      const timer=setTimeout(()=>finish(false),2000);
      s.onload=()=>{if(!allowed()){finish(false);return;}window.adConfig({preloadAdBreaks:'on',sound:'off'});finish(true);};s.onerror=()=>finish(false);document.head.append(s);
    });return readyPromise;
  }
  function markShown(){lastAd=Date.now();try{sessionStorage.setItem('gv-last-ad',lastAd);}catch{}}
  function placement(type,name,{offer,reward}={}){
    if(!allowed()||!ready||busy)return Promise.resolve(false);
    busy=true;return new Promise(resolve=>{let viewed=false;
      const o={type,...(type==='preroll'?{}:{name}),adBreakDone:()=>{busy=false;resolve(viewed);}};
      if(type!=='preroll'){o.beforeAd=()=>{markShown();document.dispatchEvent(new Event('gameverse:ad-start'));};o.afterAd=()=>document.dispatchEvent(new Event('gameverse:ad-end'));}
      if(type==='reward'){o.beforeReward=showAd=>offer?.(showAd);o.adViewed=()=>{viewed=true;reward?.();};o.adDismissed=()=>{};}
      else if(type==='preroll')o.adBreakDone=info=>{if(info?.breakStatus==='viewed')markShown();busy=false;resolve(false);};
      try{window.adBreak(o);}catch{busy=false;resolve(false);}
    });
  }
  document.addEventListener("gameverse:ad-consent",event=>{consent=event.detail?.allowed===true;if(consent)load();});
  return {
    setConsent(value){consent=value===true;if(consent)load();},
    async preroll(){if(await load())return placement('preroll','loading');return false;},
    completeRun(){rounds++;try{sessionStorage.setItem('gv-ad-rounds',rounds);}catch{}},
    async betweenRuns(seconds){if(seconds<(cfg.minRunSeconds||25)||rounds%Math.max(1,cfg.everyCompletedRuns||3)!==0||Date.now()-lastAd<Math.max(120,cfg.minIntervalSeconds||120)*1000)return false;if(await load())return placement('next','between_runs');return false;},
    async offerRevive(offer,reward){if(await load())return placement('reward','revive_run',{offer,reward});return false;},
    isEnabled:allowed,
    // Ordinary banners are separate AdSense units, never auto/anchor ads. Reserve space outside play.
    async mountBanner(element){if(!cfg.banner?.enabled||!/^\d+$/.test(cfg.banner.slot||'')||!await load())return;const slot=document.createElement('ins');slot.className='adsbygoogle';slot.style.display='block';slot.dataset.adClient=cfg.client;slot.dataset.adSlot=cfg.banner.slot;slot.dataset.adFormat='horizontal';slot.dataset.fullWidthResponsive='true';element.replaceChildren(slot);element.hidden=false;document.body.classList.add('has-game-banner');try{window.adsbygoogle.push({});}catch{element.hidden=true;document.body.classList.remove('has-game-banner');}}
  };
})();

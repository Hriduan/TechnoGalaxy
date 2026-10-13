// Public publisher IDs/units only. Fresh deployed JSON; never store private API tokens here.
(()=>{
 const root=window.GameVerseRoot||new URL('../../',document.currentScript.src);let timer,busy=false,last='',poll=15000;
 const filled=value=>typeof value==='string'&&value.trim()&&!/REPLACE|PLACEHOLDER|YOUR_|EXAMPLE/i.test(value);
 const secure=value=>{try{const u=new URL(value);return filled(value)&&u.protocol==='https:'?u.href:null;}catch{return null;}};
 const PLACEMENTS=['site-top','site-content','site-bottom','game-bottom','game-side','site-inline','grid-inline','game-content'];
 const LABELS={'site-top':'Top banner','site-content':'Content banner','site-bottom':'Bottom banner','game-bottom':'Game banner','game-side':'Below-game recommendations','site-inline':'Section advertisement','grid-inline':'Library advertisement','game-content':'After-game advertisement'};
 // Protocol-relative provider snippets (//host/path) are upgraded to HTTPS.
 const link=value=>filled(value)?secure(String(value).trim().replace(/^\/\//,'https://')):null;
 function normalize(raw){if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid ad configuration');if(raw.mode==='legacy')return null;
  const source=raw.providers||{},providers={};
  const google=source.adsense||{},slots=Object.fromEntries(Object.entries(google.slots||{}).filter(([k,v])=>PLACEMENTS.includes(k)&&/^\d+$/.test(v)));
  providers.adsense={type:'adsense',enabled:/^ca-pub-\d{16}$/.test(google.client||'')&&(google.autoAds===true||Object.keys(slots).length>0),autoAds:google.autoAds===true,client:google.client||'',slots};
  const a=source.adsterra||{},key=filled(a.key)&&/^[A-Za-z0-9_-]+$/.test(a.key.trim())?a.key.trim():'',scriptUrl=key?link((filled(a.scriptUrl)?a.scriptUrl:a.scriptUrlTemplate||'').replaceAll('{key}',encodeURIComponent(key))):null;
  providers.adsterra={type:'script',enabled:!!key&&!!scriptUrl,scriptUrl:scriptUrl||'',globalName:'atOptions',options:{key,format:'iframe',width:Number(a.width)||300,height:Number(a.height)||250,params:{}},width:Number(a.width)||300,height:Number(a.height)||250};
  // Adsterra Native Banner: paste the script src from its "Get code" snippet.
  const n=source.adsterraNative||{},nativeUrl=link(n.scriptUrl),nativeKey=String(n.containerId||'').match(/^container-([A-Za-z0-9]{16,})$/)?.[1]||(nativeUrl||'').match(/\/([A-Za-z0-9]{16,})(?:\/invoke\.js)?(?:$|\?)/)?.[1]||'';
  providers.adsterraNative={type:'native',enabled:!!nativeKey&&!!nativeUrl,scriptUrl:nativeKey&&nativeUrl?nativeUrl:'',key:nativeKey};
  const smart=source.adsterraSmartlink||{},smartUrl=link(smart.url);
  providers.adsterraSmartlink={type:'smartlink',enabled:smart.enabled===true&&!!smartUrl,url:smartUrl||''};
  const social=source.adsterraSocial||{},socialUrl=link(social.scriptUrl);
  providers.adsterraSocial={type:'page-script',enabled:social.enabled===true&&!!socialUrl,scriptUrl:socialUrl||''};
  // Never load popunders on an AdSense site, even if a remote flag is toggled.
  providers.adsterraPopunder={type:'blocked',enabled:false};
  for(const id of ['metaads','custom']){const p=source[id]||{},url=secure(p.url);providers[id]={type:'iframe',enabled:!!url,url:url||'',width:Number(p.width)||300,height:Number(p.height)||250};}
  // Automatic routing: AdSense first where a unit exists (not a revenue guarantee), then
  // Adsterra 300x250, then approved embeds. An unfilled slot falls through to the next one.
  const fixed=['adsense','adsterra','metaads','custom'].filter(id=>providers[id].enabled);
  const active=Object.keys(providers).filter(id=>providers[id].enabled),placements={};
  for(const name of PLACEMENTS){const p=raw.placements?.[name]||{},preferred=p.provider||raw.defaultProvider;
   const order=(preferred&&preferred!=='auto'?[preferred,...(Array.isArray(p.fallback)?p.fallback:[])]:fixed).filter(id=>providers[id]?.enabled&&(id!=='adsense'||providers.adsense.slots[name]));
   placements[name]={enabled:p.enabled!==false,provider:order[0]||'',fallbacks:order.slice(1),label:p.label||LABELS[name]};}
  poll=Math.max(15000,Math.min(300000,(Number(raw.pollSeconds)||15)*1000));return {enabled:raw.enabled!==false&&active.length>0,placeholders:raw.placeholders===true,requireConsent:raw.requireConsent===true,googleManagedConsent:raw.googleManagedConsent===true,testMode:false,rewardedEnabled:false,defaultProvider:active[0]||'adsense',providers,placements};
 }
 async function refresh(){if(busy||navigator.onLine===false)return false;busy=true;try{const url=new URL('ad-providers.json',root);url.searchParams.set('gv-network',Date.now());const response=await fetch(url,{cache:'no-store',credentials:'same-origin'});if(!response.ok)throw Error('Ad settings unavailable');const next=normalize(await response.json());if(next){const signature=JSON.stringify(next);if(signature!==last){last=signature;window.GAMEVERSE_AD_OVERRIDES=next;window.GameVerseAds?.applyConfig(next);document.dispatchEvent(new CustomEvent('gameverse:ad-config-updated',{detail:{enabled:next.enabled}}));}}return true;}catch{return false;}finally{busy=false;clearTimeout(timer);if(!document.hidden)timer=setTimeout(refresh,poll);}}
 document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(!document.hidden)refresh();});window.addEventListener('online',refresh);window.GameVerseAdConfig={refresh,normalize};refresh();
})();

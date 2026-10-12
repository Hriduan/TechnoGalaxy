// Public publisher IDs/units only. Fresh deployed JSON; never store private API tokens here.
(()=>{
 const root=window.GameVerseRoot||new URL('../../',document.currentScript.src);let timer,busy=false,last='',poll=15000;
 const filled=value=>typeof value==='string'&&value.trim()&&!/REPLACE|PLACEHOLDER|YOUR_|EXAMPLE/i.test(value);
 const secure=value=>{try{const u=new URL(value);return filled(value)&&u.protocol==='https:'?u.href:null;}catch{return null;}};
 function normalize(raw){if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid ad configuration');if(raw.mode==='legacy')return null;
  const source=raw.providers||{},providers={};
  const google=source.adsense||{},slots=Object.fromEntries(Object.entries(google.slots||{}).filter(([k,v])=>['site-top','site-content','site-bottom','game-bottom'].includes(k)&&/^\d+$/.test(v)));
  providers.adsense={type:'adsense',enabled:/^ca-pub-\d{16}$/.test(google.client||'')&&Object.keys(slots).length>0,client:google.client||'',slots};
  const a=source.adsterra||{},key=filled(a.key)?a.key:'',scriptUrl=secure((a.scriptUrl||a.scriptUrlTemplate||'').replaceAll('{key}',encodeURIComponent(key)));
  providers.adsterra={type:'script',enabled:!!key&&!!scriptUrl,scriptUrl:scriptUrl||'',globalName:'atOptions',options:{key,format:'iframe',width:Number(a.width)||300,height:Number(a.height)||250,params:{}},width:Number(a.width)||300,height:Number(a.height)||250};
  for(const id of ['metaads','custom']){const p=source[id]||{},url=secure(p.url);providers[id]={type:'iframe',enabled:!!url,url:url||'',width:Number(p.width)||300,height:Number(p.height)||250};}
  const active=Object.keys(providers).filter(id=>providers[id].enabled),placements={};for(const [index,name] of ['site-top','site-content','site-bottom','game-bottom'].entries()){const p=raw.placements?.[name]||{},preferred=p.provider||raw.defaultProvider;const provider=preferred&&preferred!=='auto'?preferred:(()=>{const available=active.filter(id=>id!=='adsense'||providers.adsense.slots[name]);return available[index%Math.max(1,available.length)]||'';})();placements[name]={enabled:p.enabled!==false,provider,label:p.label||({'site-top':'Top banner','site-content':'Content banner','site-bottom':'Bottom banner','game-bottom':'Game banner'})[name]};}
  poll=Math.max(15000,Math.min(300000,(Number(raw.pollSeconds)||15)*1000));return {enabled:raw.enabled!==false&&active.length>0,placeholders:true,testMode:false,rewardedEnabled:false,defaultProvider:active[0]||'adsense',providers,placements};
 }
 async function refresh(){if(busy||navigator.onLine===false)return false;busy=true;try{const url=new URL('ad-providers.json',root);url.searchParams.set('gv-network',Date.now());const response=await fetch(url,{cache:'no-store',credentials:'same-origin'});if(!response.ok)throw Error('Ad settings unavailable');const next=normalize(await response.json());if(next){const signature=JSON.stringify(next);if(signature!==last){last=signature;window.GAMEVERSE_AD_OVERRIDES=next;window.GameVerseAds?.applyConfig(next);document.dispatchEvent(new CustomEvent('gameverse:ad-config-updated',{detail:{enabled:next.enabled}}));}}return true;}catch{return false;}finally{busy=false;clearTimeout(timer);if(!document.hidden)timer=setTimeout(refresh,poll);}}
 document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(!document.hidden)refresh();});window.addEventListener('online',refresh);window.GameVerseAdConfig={refresh,normalize};refresh();
})();

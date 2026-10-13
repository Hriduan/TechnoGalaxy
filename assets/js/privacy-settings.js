// Joint site permission for AdSense + Adsterra; never fabricates Google CMP/TCF consent.
(() => {
 const root=window.GameVerseRoot||new URL('../../',document.currentScript.src);
 const KEY='gameverse-cookie-consent-v3',PREVIOUS_KEY='gameverse-cookie-consent-v2',OLD_KEY='gameverse-adsterra-consent-v1',MAX_AGE=180*24*60*60*1000;
 const store=window.GameVerseStorage;
 const state=()=>{try{const d=JSON.parse(store?.getItem(KEY)||'null');return d&&d.v===3&&Array.isArray(d.providers)&&d.providers.includes('adsense')&&d.providers.includes('adsterra')&&typeof d.allowed==='boolean'&&Number.isFinite(d.at)&&d.at<=Date.now()&&Date.now()-d.at<MAX_AGE?d:null}catch{return null}};
 const status=text=>document.querySelectorAll('[data-privacy-status]').forEach(node=>node.textContent=text);
 const apply=()=>{
  const next=state()?.allowed===true;
  const previouslyAllowed=window.GameVerseAds?.getStatus().jointAdvertisingPermission===true;
  const hadProviderCode=!!document.querySelector('[data-gv-google-bootstrap],.gv-native-viewport script,.gv-ad-slot iframe,.game-ad-slot iframe,[data-gv-social]');
  window.GameVerseAds?.setConsent(next);
  // Stop already-loaded code on withdrawal, expiry, invalidation or a cross-tab rejection.
  if(previouslyAllowed&&!next&&hadProviderCode)location.reload();
 };
 let banner=null,dialog=null,returnFocus=null,googleReady=false,bannerResize=null;
 function removeBanner(){bannerResize?.disconnect();bannerResize=null;banner?.remove();banner=null;document.body.classList.remove('gv-cookie-visible');document.body.style.removeProperty('--gv-cookie-space');}
 window.googlefc=window.googlefc||{};window.googlefc.callbackQueue=window.googlefc.callbackQueue||[];
 function googleChoices(){
  if(googleReady&&typeof window.googlefc.showRevocationMessage==='function'){
   // Google’s vendor/purpose choices remain authoritative; site permission is an additional gate.
   dialog?.close();window.googlefc.showRevocationMessage();return;
  }
  if(new URL(location.href).pathname!==root.pathname){location.assign(new URL('?privacy=1',root));return;}
  status('Google privacy controls are still loading or are blocked. Try again after loading, or check your browser ad blocker.');
  if(dialog)dialog.querySelector('[data-consent-feedback]').textContent='Google privacy controls are not available yet. Check that the site is approved in AdSense and try without a blocker.';
 }
 window.googlefc.callbackQueue.push({CONSENT_API_READY:()=>{
  googleReady=typeof window.googlefc.showRevocationMessage==='function';
  if(googleReady&&new URLSearchParams(location.search).get('privacy')==='1'){
   const url=new URL(location.href);url.searchParams.delete('privacy');history.replaceState(null,'',url);
   window.googlefc.showRevocationMessage();
  }
 }});
 function save(allowed){
  store?.setItem(KEY,JSON.stringify({v:3,allowed:allowed===true,providers:['adsense','adsterra'],at:Date.now()}));
  store?.removeItem(OLD_KEY);store?.removeItem(PREVIOUS_KEY);apply();removeBanner();
  status(allowed?'Advertising cookies for Google AdSense and Adsterra are accepted on this browser, subject to Google’s required privacy choices.':'Optional advertising cookies for Google AdSense and Adsterra are rejected. Future provider requests are blocked.');
 }
 function close(){dialog?.close();}
 function open(){
  returnFocus=document.activeElement;
  document.querySelectorAll('dialog[open]').forEach(node=>node.close());
  document.dispatchEvent(new Event('gameverse:settings-open'));
  if(!dialog){
   dialog=document.createElement('dialog');dialog.id='gv-privacy';dialog.className='gv-consent-dialog';dialog.setAttribute('aria-labelledby','gv-privacy-title');
   dialog.innerHTML=`<div class="gv-consent-heading"><div><p class="eyebrow">PRIVACY / YOUR CHOICES</p><h2 id="gv-privacy-title">Cookie and privacy settings</h2></div><button class="icon-button" data-consent-close aria-label="Close privacy settings">×</button></div>
    <section><h3>Google advertising</h3><p>Accepting advertising cookies permits Google AdSense as well as Adsterra. Google’s certified consent message may additionally request legally required vendor and purpose choices; this popup does not override them. Google controls are available after acceptance on content pages.</p><button class="button button-ghost" data-google-choices>Google privacy choices</button></section>
    <section><h3>Optional advertising cookies</h3><p>If you accept, Google AdSense, Adsterra and their advertising partners may use cookies, device identifiers and ad interactions to deliver, personalize and measure ads, and prevent fraud, subject to applicable consent requirements. This permission covers both providers and is not required to play. Rejecting blocks both providers' future ad requests.</p><p><a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google privacy policy</a> · <a href="https://adsterra.com/privacy-policy/" target="_blank" rel="noopener noreferrer">Adsterra privacy policy</a> · <a href="${new URL('privacy/',root)}">Our privacy policy</a></p><p data-current-permission></p><div class="gv-consent-actions"><button class="button" data-adsterra-yes>Accept advertising cookies</button><button class="button button-ghost" data-adsterra-no>Reject optional cookies</button></div></section>
    <p class="gv-consent-feedback" data-consent-feedback role="status" aria-live="polite"></p><p class="gv-consent-note">Choices are stored on this browser for up to 180 days. You can withdraw permission here at any time. Clearing site data removes this record. The device ad-disable setting can still suppress all optional ads.</p>`;
   document.body.append(dialog);
   dialog.querySelector('[data-consent-close]').onclick=close;
   dialog.querySelector('[data-google-choices]').onclick=googleChoices;
   dialog.querySelector('[data-adsterra-no]').onclick=()=>{save(false);update();};
   dialog.querySelector('[data-adsterra-yes]').onclick=()=>{save(true);update();};
   dialog.addEventListener('close',()=>returnFocus?.isConnected&&returnFocus.focus());
   dialog.addEventListener('click',event=>{if(event.target===dialog){const b=dialog.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)close();}});
  }
  function update(){const d=state();dialog.querySelector('[data-current-permission]').textContent='Advertising cookies / Google AdSense + Adsterra: '+(d?(d.allowed?'allowed':'refused'):'not chosen; requests are blocked')+'.';dialog.querySelector('[data-consent-feedback]').textContent='The same Accept button permits AdSense and Adsterra. Rejecting blocks future requests from both. Google’s required CMP choices still apply; this site does not fabricate or override them.';}
  update();dialog.showModal();
 }
 function prompt(){
  apply();
  if(state()||banner||navigator.onLine===false||!document.querySelector('[data-footer]'))return;
  // Every new visitor gets the cookie request. On an arena, keep it in flow
  // above the game instead of covering the canvas or touch controls.
  const isGame=!!document.querySelector('[data-game-canvas]');
  banner=document.createElement('aside');banner.className='gv-cookie-banner'+(isGame?' gv-cookie-banner-game':'');banner.setAttribute('aria-label','Cookie preferences');banner.setAttribute('aria-labelledby','gv-cookie-title');
  banner.innerHTML=`<div class="gv-cookie-copy"><h2 id="gv-cookie-title">Cookie preferences</h2><p class="gv-cookie-description" role="region" aria-label="Cookie information" tabindex="0">By clicking Accept cookies, you allow Google AdSense, Adsterra and their partners to use optional cookies and device data to show, personalize and measure ads. Google’s required privacy choices also apply. Reject optional to block both providers; games remain free.</p><a href="${new URL('privacy/#cookies',root)}">Read our privacy policy</a></div><div class="gv-cookie-actions"><button class="button" data-cookie-accept data-notice-yes>Accept cookies</button><button class="button button-ghost" data-cookie-reject data-notice-no>Reject optional</button><button class="text-link" data-cookie-settings data-notice-options>Cookie settings</button></div>`;
  if(isGame)document.querySelector('main').prepend(banner);
  else{
   document.body.append(banner);
   const reserve=()=>{if(!banner)return;document.body.classList.add('gv-cookie-visible');document.body.style.setProperty('--gv-cookie-space',(Math.ceil(banner.getBoundingClientRect().height)+24)+'px');};
   if(typeof ResizeObserver==='function'){bannerResize=new ResizeObserver(reserve);bannerResize.observe(banner);}
   reserve();
  }
  banner.querySelector('[data-cookie-reject]').onclick=()=>save(false);
  banner.querySelector('[data-cookie-accept]').onclick=()=>save(true);
  banner.querySelector('[data-cookie-settings]').onclick=open;
 }
 document.addEventListener('click',event=>{if(!event.target.closest?.('[data-privacy-settings]'))return;event.preventDefault();open();});
 document.addEventListener('gameverse:ad-config-updated',apply);
 window.addEventListener('storage',event=>{if(event.key===KEY){store?.removeItem(OLD_KEY);store?.removeItem(PREVIOUS_KEY);apply();removeBanner();prompt();}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){apply();if(!state())prompt();}});
 window.addEventListener('online',prompt);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',prompt,{once:true});else prompt();
 window.GameVersePrivacy={open,googleChoices,getState:state};
})();

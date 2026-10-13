// Dependency-free regression checks for the optional ad adapter.
const fs = require('node:fs'), vm = require('node:vm');
const source = fs.readFileSync('assets/js/ads.js','utf8');
async function run(mode) {
  const events=[], storage=new Map();let requests=0;
  const world={console,URLSearchParams,location:{search:''},navigator:{onLine:true},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},GameVerseStorage:{getItem:()=>null},GAMEVERSE_CONFIG:{ads:{enabled:true,rewardedEnabled:true,client:'ca-pub-1234567890123456'}},CustomEvent:class{constructor(type,options){this.type=type;this.detail=options?.detail;}},setTimeout:(fn,ms)=>setTimeout(fn,Math.max(1,ms/100)),clearTimeout,document:{addEventListener(){},dispatchEvent:event=>events.push(event.type),createElement:()=>({dataset:{},remove(){}}),head:{append(script){queueMicrotask(()=>{
    if(mode==='blocked')return script.onerror();
    world.adConfig=o=>{if(mode!=='unready')o.onReady?.();};
    world.adBreak=o=>{requests++;if(mode==='noFill')return o.adBreakDone();if(mode==='silent')return;o.beforeReward(()=>{o.beforeAd();if(mode==='dismiss')o.adDismissed();else o.adViewed();o.afterAd();o.adBreakDone();});};
    script.onload();
  });}}}};
  world.window=world;vm.createContext(world);vm.runInContext(source,world);
  const ads=world.GameVerseAds;ads.setConsent(true);
  await ads.preroll();await ads.betweenRuns(999);if(requests)throw Error('Automatic placement requested');
  let rewards=0;const earned=await ads.offerRevive(show=>show(),()=>rewards++);
  if(mode==='viewed'){if(!earned||rewards!==1)throw Error('Missing/duplicate completed reward');}
  else if(earned||rewards)throw Error('Uncompleted ad granted reward: '+mode);
  if(ads.isBusy())throw Error('Adapter stayed busy: '+mode);
  if(mode==='silent'&&!events.includes('gameverse:ad-recovery'))throw Error('Missing timeout recovery');
}
(async()=>{for(const mode of ['viewed','dismiss','noFill','blocked','unready','silent'])await run(mode);console.log('PASS: no automatic placements, completed-only rewards, SDK failures and callback timeout recovery.');})().catch(error=>{console.error(error);process.exit(1);});

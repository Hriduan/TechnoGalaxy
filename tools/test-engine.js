// Deterministic lifecycle regression checks without dependencies or a browser.
const fs=require('node:fs'),vm=require('node:vm');
let now=0,nextId=0;const queue=new Map(),labels=[];let result;
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),fillText:(t)=>labels.push(String(t))},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
const canvas={clientWidth:900,clientHeight:600,getContext:()=>ctx,addEventListener(){}};
const world={console,Math,Set,performance:{now:()=>now},devicePixelRatio:1,ResizeObserver:class{observe(){}disconnect(){}},addEventListener(){},document:{querySelector:()=>null,addEventListener(){}},requestAnimationFrame:fn=>{queue.set(++nextId,fn);return nextId;},cancelAnimationFrame:id=>queue.delete(id)};world.window=world;
vm.createContext(world);vm.runInContext(fs.readFileSync('assets/js/games/engine.js','utf8'),world);
function tick(n){for(let i=0;i<n;i++){const callbacks=[...queue.values()];queue.clear();now+=1000/60;callbacks.forEach(f=>f(now));}}
function create(slug,id){queue.clear();labels.length=0;result=null;vm.runInContext(fs.readFileSync(`games/${slug}/game.js`,'utf8'),world);return world.GameVerseEngine.create(world.GameVerseGames[id],canvas,(score,message)=>{result={score,message};});}
const fruit=create('fruit-slice-rush','fruit-slice');fruit.start();tick(80);
if(result.message||!labels.filter(t=>t.startsWith('LIVES')).at(-1).includes('◆◆◆'))throw Error('Fruit counted as missed during launch');
fruit.pause();if(queue.size)throw Error('Pause left animation running');fruit.resume();if(queue.size!==1)throw Error('Resume duplicated/missed animation');fruit.stop('Done');
const runner=create('vector-run','vector-run');runner.start();tick(100);runner.stop('Run over');const saved=result.score;runner.revive();tick(20);if(result.score<saved)throw Error('Revive reset score');runner.stop('Done');
const archery=create('pulse-archery','archery');world.GameVerseGames.archery.duration=.1;archery.start();tick(20);if(result.message!=='Range complete')throw Error('Archery has no completion break');
console.log('PASS: fruit launch, pause/resume scheduling, score-preserving revive and archery completion.');
// Resize changes only the view; duplicate notifications must not reset the backing store.
let transform=[],sets=0;
ctx.setTransform=(...values)=>transform=values;
let backingWidth=canvas.width,backingHeight=canvas.height;
Object.defineProperties(canvas,{width:{get:()=>backingWidth,set:v=>{sets++;backingWidth=v}},height:{get:()=>backingHeight,set:v=>{sets++;backingHeight=v}}});
const stable=create('pulse-archery','archery');world.GameVerseGames.archery.duration=60;stable.start();tick(10);stable.pause();const resizeScore=result.score;
canvas.clientWidth=320;canvas.clientHeight=400;world.devicePixelRatio=2;stable.resize();
if(canvas.width!==640||canvas.height!==800)throw Error('Wrong high-DPI backing store');
const expectedScale=2*Math.min(320/900,400/600);
if(Math.abs(transform[0]-expectedScale)>1e-8||transform[0]!==transform[3])throw Error('Non-uniform world scale');
if(result.score!==resizeScore||queue.size)throw Error('Resizing changed paused state');
const previousSets=sets;stable.resize();if(sets!==previousSets)throw Error('Duplicate resize cleared the canvas');
world.devicePixelRatio=3;stable.resize();if(canvas.width!==960)throw Error('DPR change missed');
canvas.clientWidth=0;stable.resize();if(canvas.width!==960)throw Error('Hidden canvas reset world');
canvas.clientWidth=320;stable.resume();if(queue.size!==1)throw Error('Resize broke resume');stable.destroy();if(queue.size)throw Error('Destroy left animation running');
console.log('PASS: uniform high-DPI view, idempotent resize, hidden-canvas protection, paused score preservation and cleanup.');

// rAF can carry a refresh timestamp earlier than start/resume's performance.now().
for(const [slug,id] of [['vector-run','vector-run'],['apex-neon-car-racing','car-racing'],['volt-rider-bike-racing','bike-racing']]){
 const game=create(slug,id);game.start();
 const callbacks=[...queue.values()];queue.clear();callbacks.forEach(f=>f(now-120));
 if(result.score<0)throw Error('Negative first-frame score: '+id);
 game.pause();game.resume();const resumed=[...queue.values()];queue.clear();resumed.forEach(f=>f(now-80));
 if(result.score<0)throw Error('Negative resume score: '+id);
 tick(10);if(result.score<0)throw Error('Time went backward: '+id);game.destroy();
}
console.log('PASS: nonnegative start/resume timing for runner and both racing modes.');

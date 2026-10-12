// Deterministic lifecycle regression checks without dependencies or a browser.
const fs=require('node:fs'),vm=require('node:vm');
let now=0,nextId=0;const queue=new Map(),labels=[];let result;
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),fillText:(t)=>labels.push(String(t))},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
const canvas={clientWidth:900,clientHeight:600,getContext:()=>ctx,addEventListener(){}};
const world={console,Math,Set,performance:{now:()=>now},devicePixelRatio:1,ResizeObserver:class{observe(){}},addEventListener(){},document:{querySelector:()=>null},requestAnimationFrame:fn=>{queue.set(++nextId,fn);return nextId;},cancelAnimationFrame:id=>queue.delete(id)};world.window=world;
vm.createContext(world);vm.runInContext(fs.readFileSync('assets/js/games/engine.js','utf8'),world);
function tick(n){for(let i=0;i<n;i++){const callbacks=[...queue.values()];queue.clear();now+=1000/60;callbacks.forEach(f=>f(now));}}
function create(slug,id){queue.clear();labels.length=0;result=null;vm.runInContext(fs.readFileSync(`games/${slug}/game.js`,'utf8'),world);return world.GameVerseEngine.create(world.GameVerseGames[id],canvas,(score,message)=>{result={score,message};});}
const fruit=create('fruit-slice-rush','fruit-slice');fruit.start();tick(80);
if(result.message||!labels.filter(t=>t.startsWith('LIVES')).at(-1).includes('◆◆◆'))throw Error('Fruit counted as missed during launch');
fruit.pause();if(queue.size)throw Error('Pause left animation running');fruit.resume();if(queue.size!==1)throw Error('Resume duplicated/missed animation');fruit.stop('Done');
const runner=create('vector-run','vector-run');runner.start();tick(100);runner.stop('Run over');const saved=result.score;runner.revive();tick(20);if(result.score<saved)throw Error('Revive reset score');runner.stop('Done');
const archery=create('pulse-archery','archery');world.GameVerseGames.archery.duration=.1;archery.start();tick(20);if(result.message!=='Range complete')throw Error('Archery has no completion break');
console.log('PASS: fruit launch, pause/resume scheduling, score-preserving revive and archery completion.');

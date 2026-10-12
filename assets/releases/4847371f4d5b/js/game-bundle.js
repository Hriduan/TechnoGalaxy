// Generated: engine and all game registrations; no per-game download needed.
window.GameVerseGames = {};
window.GameVerseEngine = (() => {
  const register = c => window.GameVerseGames[c.id] = c;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rand=(a,b)=>Math.random()*(b-a)+a, pick=a=>a[Math.floor(Math.random()*a.length)];
  const sudokuSolution=[5,3,4,6,7,8,9,1,2,6,7,2,1,9,5,3,4,8,1,9,8,3,4,2,5,6,7,8,5,9,7,6,1,4,2,3,4,2,6,8,5,3,7,9,1,7,1,3,9,2,4,8,5,6,9,6,1,5,3,7,2,8,4,2,8,7,4,1,9,6,3,5,3,4,5,2,8,6,1,7,9];
  const spriteCache={};
  const scriptURL=typeof document!=="undefined"?document.currentScript?.src:"";
  const spriteBase=scriptURL?.includes('/releases/')?new URL('../sprites/',scriptURL):typeof URL!=='undefined'?new URL('assets/sprites/',window.GameVerseRoot||scriptURL||'http://localhost/'):null;
  function loadSprite(name){if(spriteCache[name])return spriteCache[name];const entry={image:null,ready:Promise.resolve()};spriteCache[name]=entry;if(typeof Image==='undefined'||!spriteBase)return entry;
    entry.image=new Image();entry.ready=new Promise(resolve=>{const timer=setTimeout(resolve,2500);entry.image.onload=entry.image.onerror=()=>{clearTimeout(timer);resolve()};entry.image.src=new URL(name+'.png',spriteBase).href});return entry;}
  // A fresh independent roll occurs for every destroyed block/enemy. No assigned drops.
  const powerKinds={breaker:['wide','slow','pierce','laser','life'],shooter:['spread','rapid','shield','overdrive','life']};
  const powerInfo={wide:{name:'Wide paddle',code:'W',color:'#72e5de',duration:12},slow:{name:'Slow ball',code:'S',color:'#8ebcf5',duration:10},pierce:{name:'Piercing ball',code:'P',color:'#ed9bd9',duration:10},laser:{name:'Laser paddle',code:'L',color:'#f5c779',duration:12},life:{name:'Extra life',code:'+',color:'#91e6aa',duration:0},spread:{name:'Triple shot',code:'T',color:'#8dcaf8',duration:12},rapid:{name:'Rapid fire',code:'R',color:'#f6c470',duration:10},shield:{name:'Shield',code:'S',color:'#87eedb',duration:12},overdrive:{name:'Overdrive',code:'B',color:'#c4a5ff',duration:12}};
  function rollDrop(type,random=Math.random){const kinds=powerKinds[type];if(!kinds||random()>=.35)return null;return kinds[Math.min(kinds.length-1,Math.floor(random()*kinds.length))];}
  function create(config,canvas,report){
    const ctx=canvas.getContext("2d",{alpha:false});if(!ctx)throw Error("This browser could not create a game canvas. Try another browser or enable hardware acceleration.");const puzzle=["grid","sudoku","memory"].includes(config.type);let W=config.type==='hockey'?480:puzzle?480:900,H=config.type==='hockey'?720:puzzle?640:600,run=false,paused=false,ended=false,raf=0,immuneUntil=0,last=0,t=0,frame=0,score=0,lives=3,combo=0,selected=-1,mistakes=0,down=false;
    let pickups=[],effects={},dropAttempts=0,dropHits=0,memoryOpen=[],memoryDone=new Set(),memoryCloseAt=0,memoryMoves=0,flipSign=1,flipReady=0;
    let fruitWave=0,fruitCharge=0,fruitFrenzy=0,splats=[],fruitSliced=0,dragOffset=null,activePointer=null,metricsNext=0,metricsKey="",glideDash=0,glideReady=0,hockeyCPU=null,puck=null,youGoals=0,cpuGoals=0,serveAt=0,hockeyFlash="",hockeyFlashUntil=0;
    let pieces=[],arrows=[],bullets=[],bricks=[],level=1,shotsFired=0,hits=0,streak=0,lastSlice=-10,raceDistance=0,boost=1,raceSpeed=0,aim={x:675,y:300},ball=null;
    const spriteNames=config.type==='arcade'?['watermelon','orange','kiwi','strawberry','pineapple','bomb','fruit-orchard']:config.type==='racing'?['car-player','car-rival','bike-player','bike-rival']:config.type==='shooter'?['ship-player','ship-enemy']:config.type==='glide'?['aurora-sky','glide-skimmer','glide-rock','glide-shore','glide-crystal']:[];const ready=Promise.all(spriteNames.map(name=>loadSprite(name).ready));
    let items=[],fx=[],trail=[],board=[],fixed=new Set(),player={},keys={},wind=0,shot=null,nextSpawn=0,notices=[];
    let view={scale:1,x:0,y:0,dpr:1},observer;const removers=[];
    const listen=(node,event,fn)=>{node.addEventListener(event,fn);removers.push(()=>node.removeEventListener?.(event,fn));};
    // The world never changes size. Fit it uniformly, including fullscreen/rotation.
    // A single idempotent path handles ResizeObserver, viewport and DPR changes.
    const resize=()=>{
      const width=canvas.clientWidth,height=canvas.clientHeight;
      if(!width||!height)return;
      const d=Math.min(window.devicePixelRatio||1,3),bw=Math.round(width*d),bh=Math.round(height*d);
      if(canvas.width===bw&&canvas.height===bh&&view.dpr===d)return;
      let snapshot;
      if(canvas.width&&canvas.height&&typeof document.createElement==="function"){
        snapshot=document.createElement("canvas");snapshot.width=W;snapshot.height=H;
        snapshot.getContext("2d")?.drawImage(canvas,view.x*view.dpr,view.y*view.dpr,W*view.scale*view.dpr,H*view.scale*view.dpr,0,0,W,H);
      }
      canvas.width=bw;canvas.height=bh;
      const scale=Math.min(width/W,height/H);view={scale,x:(width-W*scale)/2,y:(height-H*scale)/2,dpr:d};
      ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#070b18";ctx.fillRect(0,0,bw,bh);
      ctx.setTransform(d*scale,0,0,d*scale,d*view.x,d*view.y);
      if(snapshot)ctx.drawImage(snapshot,0,0,W,H);
    };
    const rr=(x,y,w,h,r,fill,stroke)=>{ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else{r=Math.min(r,w/2,h/2);ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}};
    const cir=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}};
    const glow=(c,b=16)=>{ctx.shadowColor=c;ctx.shadowBlur=b}, clearGlow=()=>{ctx.shadowBlur=0;ctx.shadowColor="transparent"};
    const reset=()=>{fruitWave=fruitCharge=fruitFrenzy=fruitSliced=glideDash=glideReady=youGoals=cpuGoals=serveAt=metricsNext=0;metricsKey="";splats=[];dragOffset=null;activePointer=null;hockeyFlash="";hockeyFlashUntil=0;pickups=[];effects={};dropAttempts=dropHits=0;memoryOpen=[];memoryDone=new Set();memoryCloseAt=memoryMoves=0;flipSign=1;flipReady=0;notices=[];t=frame=score=combo=mistakes=nextSpawn=0;keys={};down=false;lives=3;items=[];fx=[];trail=[];selected=-1;shot=null;pieces=[];arrows=[];bullets=[];level=1;shotsFired=hits=streak=raceDistance=0;boost=1;aim={x:675,y:300};lastSlice=-10;wind=0;player={x:W*.2,y:H*.68,w:34,h:52,vy:0,steer:0,duck:false,jumps:0,targetSteer:0};if(config.type==='runner')player.y=H*.79-player.h;if(config.type==='racing'){player.x=W/2;player.y=H-105}if(config.type==='breaker'){player.x=W/2;setupBricks();serveBall()}if(config.type==='shooter'){player.x=W/2;player.y=H-90;player.fireAt=0;player.targetX=player.x;player.targetY=player.y}if(config.type==='gravity'){player.x=180;player.y=H-102;player.vy=0}if(config.type==='glide'){player.x=W/2;player.y=H-110;player.targetX=player.x;}if(config.type==='hockey'){player={x:W/2,y:H-110,targetX:W/2,targetY:H-110,vx:0,vy:0};hockeyCPU={x:W/2,y:150,vx:0,vy:0};servePuck(-1);serveAt=.8;}if(config.type==='memory'){board=[...Array(8).keys(),...Array(8).keys()];for(let i=board.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[board[i],board[j]]=[board[j],board[i]];}selected=0}if(config.type==="grid")board=Array(9).fill("");if(config.type==="sudoku"){board=[5,3,0,0,7,0,0,0,0,6,0,0,1,9,5,0,0,0,0,9,8,0,0,0,0,6,0,8,0,0,0,6,0,0,0,3,4,0,0,8,0,3,0,0,1,7,0,0,0,2,0,0,0,6,0,6,0,0,0,0,2,8,0,0,0,0,4,1,9,0,0,5,0,0,0,0,8,0,0,7,9];fixed=new Set(board.map((v,i)=>v?i:-1).filter(i=>i>=0))}report(0)};
    const schedule=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)};
    const start=()=>{cancelAnimationFrame(raf);resize();reset();immuneUntil=0;paused=ended=false;run=true;last=performance.now();schedule()};
    const stop=m=>{if(!run)return;if(config.type==="grid"||config.type==="sudoku"){bg();drawGrid(config.type==="sudoku")}announce("end");run=false;ended=true;paused=false;cancelAnimationFrame(raf);report(Math.floor(score),m||"Run complete")};
    const pause=()=>{if(!run)return;run=false;paused=true;down=false;dragOffset=null;activePointer=null;keys={};if(['shooter','glide','hockey'].includes(config.type)){player.targetX=player.x;player.targetY=player.y;}cancelAnimationFrame(raf)};
    const resume=()=>{if(!paused||ended)return;paused=false;run=true;last=performance.now();schedule()};
    const revive=()=>{if(!ended)return;ended=paused=false;items=[];shot=null;trail=[];keys={};down=false;lives=Math.max(1,lives);immuneUntil=t+2;player.y=config.type==="runner"?H*.79-player.h:H*.5;player.vy=config.type==="flyer"?-150:0;player.steer=player.targetSteer=0;player.jumps=0;if(config.type==='racing')player.x=W/2;if(config.type==='breaker')serveBall();run=true;last=performance.now();schedule()};
    function bg(type=config.type){
      ctx.globalAlpha=1;ctx.textBaseline="alphabetic";ctx.textAlign="left";ctx.setLineDash([]);ctx.lineWidth=1;clearGlow();
      const palettes={arcade:["#0e192b","#2b153b"],flyer:["#163b63","#bd747d"],runner:["#131c35","#39204a"],racing:["#071d30","#392342"],target:["#12363a","#091d2c"],grid:["#13213c","#151e33"],sudoku:["#142440","#171f36"]};
      const colors=palettes[type]||palettes.arcade,g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,colors[0]);g.addColorStop(1,colors[1]);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      if(!["flyer","target"].includes(type))for(let i=0;i<35;i++)cir((i*83+t*4*(i%3+1))%W,(i*47)%Math.max(1,H*.65),i%6?.8:1.5,"rgba(221,236,255,.25)");
      if(type==="arcade"){
        if(!sprite('fruit-orchard',W/2,H/2,W,H)){const orchard=ctx.createLinearGradient(0,0,0,H);orchard.addColorStop(0,'#20152d');orchard.addColorStop(1,'#513248');ctx.fillStyle=orchard;ctx.fillRect(0,0,W,H);}
        ctx.fillStyle='rgba(18,10,29,.18)';ctx.fillRect(0,0,W,H);
        for(let i=0;i<18;i++){ctx.globalAlpha=.2+.15*Math.sin(t*1.4+i);cir((i*137+t*9)%W,80+(i*61)%420,1.5,'#ffe2a6');}ctx.globalAlpha=1;
        if(t<fruitFrenzy){ctx.fillStyle='rgba(79,209,177,.06)';ctx.fillRect(0,0,W,H);}
      }
      if(type==="flyer"){
        cir(W*.78,H*.23,42,"#ffe4b3");
        for(let i=0;i<7;i++){const x=((i*170-t*(8+i%3*5))%(W+240)+W+240)%(W+240)-120,y=80+(i*83)%260;ctx.globalAlpha=.12+(i%3)*.05;ctx.fillStyle="#fff";ctx.beginPath();ctx.moveTo(x+30,y);ctx.arc(x,y,30,0,Math.PI*2);ctx.moveTo(x+67,y-10);ctx.arc(x+30,y-10,37,0,Math.PI*2);ctx.moveTo(x+91,y);ctx.arc(x+65,y,26,0,Math.PI*2);ctx.rect(x-25,y,112,25);ctx.fill()}
        ctx.globalAlpha=1;
        for(let layer=0;layer<2;layer++){ctx.fillStyle=layer?"#334262":"#495577";ctx.beginPath();ctx.moveTo(0,H);for(let x=0;x<=W+60;x+=60)ctx.lineTo(x,H*(layer?.83:.72)-Math.sin(x*.008+layer*2)*45);ctx.lineTo(W,H);ctx.fill()}
      }
      if(type==="target"){
        ctx.fillStyle="rgba(99,183,148,.07)";for(let i=0;i<20;i++){const x=i*53;ctx.fillRect(x,120+(i%3)*35,14,H);ctx.beginPath();ctx.moveTo(x-40,280);ctx.lineTo(x+7,110+(i%3)*35);ctx.lineTo(x+54,280);ctx.fill()}
        ctx.fillStyle="#132e36";ctx.fillRect(0,H*.82,W,H*.18);
      }
    }
    const burst=(x,y,c,n=16)=>{for(let i=0;i<n;i++)fx.push({x,y,vx:rand(-210,210),vy:rand(-240,80),life:rand(.35,.8),r:rand(2,6),c})};
    function particles(dt){fx.forEach(p=>{p.life-=dt;p.vy+=380*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;ctx.globalAlpha=clamp(p.life*2,0,1);cir(p.x,p.y,p.r,p.c)});ctx.globalAlpha=1;fx=fx.filter(p=>p.life>0)}
    function city(h=H*.7){
      for(let layer=0;layer<2;layer++)for(let i=0;i<18;i++){
        const w=35+(i%4)*16,x=i*63-((t*(layer?14:5))%63),bh=55+(i*37+layer*51)%145;
        ctx.fillStyle=layer?"#14223a":"#29304b";ctx.fillRect(x,h-bh,w,bh);ctx.fillStyle="rgba(92,206,224,.22)";ctx.fillRect(x,h-bh,w,2);
        if(layer)for(let y=h-bh+14;y<h-8;y+=18)for(let xx=x+9;xx<x+w-4;xx+=13){ctx.fillStyle=(i+Math.floor(y))%3?"rgba(156,215,240,.23)":"rgba(245,168,143,.45)";ctx.fillRect(xx,y,3,5)}
      }
    }
    function sprite(name,x,y,w,h,angle=0){const im=loadSprite(name).image;if(!im?.complete||!im.naturalWidth)return false;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore();return true;}
    const fruitName=o=>o.bomb?'bomb':({'🍉':'watermelon','🍊':'orange','🥝':'kiwi','🍓':'strawberry','🍍':'pineapple'}[o.e]||'orange');
    function fruit(o){
      if(o.gold){glow('#ffd67c',13);cir(o.x,o.y,o.r*1.18,null,'#ffd67c');clearGlow();}
      if(o.bomb){ctx.strokeStyle='#ff9982';ctx.lineWidth=2;cir(o.x,o.y,o.r*1.2,null,'#ff9982');}
      if(sprite(fruitName(o),o.x,o.y,o.r*2.15,o.r*2.15,o.rot||0))return;
      ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.rot);const r=o.r;
      if(o.bomb){
        const g=ctx.createRadialGradient(-r*.35,-r*.45,1,0,0,r);g.addColorStop(0,"#71819d");g.addColorStop(.4,"#253047");g.addColorStop(1,"#0a1020");cir(0,0,r,g,"#9aa9c0");
        rr(-7,-r-5,14,10,3,"#bc8b57");ctx.strokeStyle="#ffd489";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-r-4);ctx.quadraticCurveTo(4,-r-25,18,-r-17);ctx.stroke();cir(18,-r-17,4,"#ffe7b0");
        ctx.fillStyle="#e3edf5";ctx.font=`800 ${r*.8}px Arial`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("!",0,2);
      }else{
        const hues={"🍉":["#97e8a5","#207653"],"🍊":["#ffdc83","#eb762f"],"🥝":["#c7e880","#609d46"],"🍓":["#ffaaa4","#d83765"],"🍍":["#fff2a9","#daa137"]},c=hues[o.e]||hues["🍊"];
        const g=ctx.createRadialGradient(-r*.35,-r*.4,1,0,0,r);g.addColorStop(0,c[0]);g.addColorStop(1,c[1]);cir(0,0,r,g);
        cir(0,0,r*.76,o.e==="🍉"?"#f7768d":o.e==="🥝"?"#a8ce69":"rgba(255,255,255,.09)");
        if(o.e==="🍉"||o.e==="🥝"||o.e==="🍓")for(let i=0;i<8;i++){const a=i*Math.PI/4;cir(Math.cos(a)*r*.46,Math.sin(a)*r*.46,2,o.e==="🍓"?"#ffe5b2":"#27342c")}
        else{ctx.strokeStyle="rgba(255,250,210,.32)";ctx.lineWidth=2;for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*r*.72,Math.sin(a)*r*.72);ctx.stroke()}}
        ctx.fillStyle="#76c89a";ctx.beginPath();ctx.ellipse(6,-r+2,12,5,-.5,0,Math.PI*2);ctx.fill();cir(-r*.3,-r*.35,r*.15,"rgba(255,255,255,.4)");
      }ctx.restore();
    }
    function fruitGame(dt){
      const frenzy=t<fruitFrenzy,fd=dt*(frenzy?.7:1);
      if(t>=nextSpawn){fruitWave++;nextSpawn=t+(frenzy?.95:Math.max(.88,1.65-t*.006));const count=t<8?2:3,center=rand(W*.28,W*.72),bomb= !frenzy&&t>9&&Math.random()<.28;
        for(let i=0;i<count;i++){const x=clamp(center+(i-(count-1)/2)*104,100,W-100),e=pick(['🍉','🍊','🥝','🍓','🍍']);items.push({x,y:H+50,r:rand(39,48),vx:(W/2-x)*.08,vy:rand(-640,-590),rot:rand(-.2,.2),spin:rand(-1.2,1.2),bomb:false,gold:fruitWave%5===0&&i===0,e,c:({'🍉':'#f47791','🍊':'#ffba6a','🥝':'#b3dc75','🍓':'#f4899d','🍍':'#f6d36d'})[e],hit:false});}
        if(bomb){const bx=center<W/2?W*.86:W*.14;items.push({x:bx,y:H+50,r:37,vx:0,vy:-590,rot:0,spin:1.1,bomb:true,e:'',c:'#ff827c',hit:false});}
      }
      for(const o of splats){o.life-=dt;ctx.globalAlpha=clamp(o.life/3,0,.18);cir(o.x,o.y,o.r*.5,o.c);for(let i=0;i<7;i++){const a=i*Math.PI*2/7,dist=o.r*(.4+.16*Math.sin(i*2+o.x));cir(o.x+Math.cos(a)*dist,o.y+Math.sin(a)*dist,o.r*(.2+.07*Math.sin(i*3)),o.c);}}ctx.globalAlpha=1;splats=splats.filter(o=>o.life>0).slice(-18);
      for(const o of items){o.vy+=600*fd;o.x+=o.vx*fd;o.y+=o.vy*fd;o.rot+=o.spin*fd;fruit(o);if(!o.hit&&!o.bomb&&o.vy>0&&o.y>H+48){o.hit=true;loseFruitLife('MISSED FRUIT',o.x,H-95);if(!run&&ended)break;}}
      items=items.filter(o=>!o.hit&&o.y<H+100);
      for(const o of pieces){o.life-=dt;o.vy+=620*fd;o.x+=o.vx*fd;o.y+=o.vy*fd;o.rot+=o.spin*fd;const im=loadSprite(o.name).image;if(im?.complete&&im.naturalWidth){ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.rot);ctx.globalAlpha=Math.min(1,o.life);ctx.beginPath();ctx.rect(o.side<0?-o.r:0,-o.r,o.r,o.r*2);ctx.clip();ctx.drawImage(im,-o.r,-o.r,o.r*2,o.r*2);ctx.restore();}}
      pieces=pieces.filter(o=>o.life>0);particles(dt);if(t-lastSlice>.85)combo=0;
      trail=trail.filter(p=>t-p.at<.18).slice(-20);if(trail.length>1){ctx.lineCap='round';ctx.lineJoin='round';for(let i=1;i<trail.length;i++){const alpha=clamp(1-(t-trail[i].at)/.18,0,1);ctx.strokeStyle=`rgba(83,217,217,${alpha*.4})`;ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(trail[i-1].x,trail[i-1].y);ctx.lineTo(trail[i].x,trail[i].y);ctx.stroke();ctx.strokeStyle=`rgba(232,255,238,${alpha})`;ctx.lineWidth=3;ctx.stroke();}}
      rr(20,H-64,W-40,48,10,'rgba(22,14,31,.82)','#735765');ctx.fillStyle='#ffe4ec';ctx.font='700 18px Arial';ctx.textAlign='left';ctx.fillText(`LIVES ${'♥'.repeat(lives)}${'♡'.repeat(Math.max(0,3-lives))}`,35,H-33);
      ctx.fillStyle=frenzy?'#a9f4da':'#ffd38f';ctx.textAlign='right';ctx.fillText(frenzy?`FRENZY ×2 · ${Math.ceil(fruitFrenzy-t)}s`:combo>1?`${combo}× COMBO`:'SWIPE TO SLICE',W-35,H-33);
      rr(W/2-85,H-45,170,7,3,'#493449');rr(W/2-85,H-45,170*(frenzy?clamp((fruitFrenzy-t)/6,0,1):fruitCharge/12),7,3,frenzy?'#86e4c7':'#f2c87d');ctx.textAlign='center';ctx.font='600 12px Arial';ctx.fillStyle='#ebd6e3';ctx.fillText(frenzy?'DOUBLE POINTS':'FRENZY CHARGE',W/2,H-23);
    }
    function loseFruitLife(label,x,y){lives=Math.max(0,lives-1);combo=0;announce('wrong');feedback(label,x,y,'#ff8298');report(Math.floor(score));if(!lives)stop('All three lives used');}
    function flyer(dt){city(H*.82);player.vy+=760*dt;player.y+=player.vy*dt;const speed=205+Math.min(score*5,90),gap=Math.max(112,150-score*2);if(t>=nextSpawn){nextSpawn=t+Math.max(74,94-score)/60;items.push({x:t<.05?W*.88:W+70,g:rand(145,H-175),w:58,pass:false});}items.forEach(o=>{o.x-=speed*dt;const gr=ctx.createLinearGradient(o.x,0,o.x+o.w,0);gr.addColorStop(0,"#152747");gr.addColorStop(.5,"#3c6394");gr.addColorStop(1,"#11223f");ctx.fillStyle=gr;ctx.fillRect(o.x,0,o.w,o.g-gap/2);ctx.fillRect(o.x,o.g+gap/2,o.w,H);glow(config.accent,11);ctx.strokeStyle=config.accent;ctx.lineWidth=2;ctx.strokeRect(o.x,0,o.w,o.g-gap/2);ctx.strokeRect(o.x,o.g+gap/2,o.w,H);clearGlow();if(!o.pass&&o.x<player.x){o.pass=true;score++;feedback("+1",player.x,player.y-35);report(score)}if(t>immuneUntil&&player.x+20>o.x&&player.x-18<o.x+o.w&&(player.y-17<o.g-gap/2||player.y+17>o.g+gap/2))stop("Flight complete")});items=items.filter(o=>o.x>-90);ctx.save();ctx.translate(player.x,player.y);ctx.rotate(clamp(player.vy/550,-.5,.9));glow("#ffd744",17);const bird=ctx.createRadialGradient(-6,-8,2,0,0,20);bird.addColorStop(0,"#fff1a8");bird.addColorStop(1,"#efad42");cir(0,0,18,bird);ctx.strokeStyle="#fff1c3";ctx.lineWidth=2;ctx.beginPath();ctx.arc(-2,2,10,.4,2.7);ctx.stroke();clearGlow();ctx.fillStyle="#ff9c30";ctx.beginPath();ctx.moveTo(15,-2);ctx.lineTo(29,4);ctx.lineTo(15,9);ctx.fill();cir(7,-7,5,"#fff");cir(9,-7,2,"#14203b");ctx.strokeStyle="#fff18a";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-7,3);ctx.lineTo(-23,10+Math.sin(frame*.34)*6);ctx.stroke();ctx.restore();if(t>immuneUntil&&(player.y<16||player.y>H-16))stop("Flight complete")}
    function runner(dt){city(H*.7);const ground=H*.79,speed=Math.min(310+t*13,650);ctx.fillStyle="#080c18";ctx.fillRect(0,ground,W,H-ground);glow(config.accent,10);ctx.strokeStyle=config.accent;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,ground);ctx.lineTo(W,ground);ctx.stroke();clearGlow();const feet=player.y+player.h;player.duck=!!keys.ArrowDown;player.h=player.duck?30:52;player.y=feet-player.h;player.vy+=1180*dt;player.y+=player.vy*dt;if(player.y>ground-player.h){player.y=ground-player.h;player.vy=0;player.jumps=0}if(t>=nextSpawn){nextSpawn=t+Math.max(45,78-Math.floor(t))/60;const type=pick(t>6?["cactus","double","crate","drone","high-drone"]:["crate","drone"]);const dims={cactus:[28,52],double:[55,42],crate:[38,38],drone:[64,30],"high-drone":[60,28]}[type];items.push({type,x:t<.05?W*.9:W+40,w:dims[0],h:dims[1],y:type==="drone"?ground-70:type==="high-drone"?ground-155:ground-dims[1]})}items.forEach(o=>{o.x-=speed*dt;if(o.type==="cactus"){ctx.fillStyle="#70f0bd";ctx.fillRect(o.x+9,o.y,o.w-18,o.h);ctx.fillRect(o.x,o.y+18,13,8);ctx.fillRect(o.x+o.w-12,o.y+10,12,8)}else if(o.type==="double"){ctx.fillStyle="#ff5fa8";ctx.fillRect(o.x,o.y,22,o.h);ctx.fillRect(o.x+31,o.y-12,24,o.h+12)}else if(o.type.includes("drone")){glow("#ffbe55",12);rr(o.x,o.y,o.w,o.h,8,"#20364a","#ffbe55");cir(o.x+o.w/2,o.y+o.h/2,6,"#ff8d75");clearGlow();ctx.strokeStyle="#ffbe55";ctx.beginPath();ctx.moveTo(o.x-12,o.y+8);ctx.lineTo(o.x+o.w+12,o.y+8);ctx.stroke()}else{rr(o.x,o.y,o.w,o.h,5,"#8d6cff","#d7caff")}const hit=player.x+player.w>o.x&&player.x<o.x+o.w&&player.y+player.h>o.y+3&&player.y<o.y+o.h;if(hit&&t>immuneUntil)stop("Obstacle hit")});items=items.filter(o=>o.x>-90);ctx.save();ctx.translate(player.x+player.w/2,player.y);
      const duck=player.duck,h=player.h,step=player.vy===0?Math.sin(t*16):.25;
      cir(duck?5:0,9,8,"#e2edf5");rr(duck?2:-5,7,11,5,2,"#447e94");
      rr(-8,duck?16:20,duck?23:16,duck?9:17,4,"#d1e0eb");cir(1,duck?20:27,3,config.accent);
      ctx.strokeStyle="#85b7c4";ctx.lineWidth=5;ctx.lineCap="round";ctx.beginPath();
      ctx.moveTo(-7,duck?20:24);ctx.lineTo(-15,duck?24:31+step*4);ctx.moveTo(8,duck?20:24);ctx.lineTo(17,duck?16:30-step*4);
      ctx.moveTo(-3,duck?24:37);ctx.lineTo(-8-step*5,duck?27:44);ctx.lineTo(-12-step*7,h-2);
      ctx.moveTo(4,duck?24:37);ctx.lineTo(9+step*5,duck?27:44);ctx.lineTo(13+step*7,h-2);ctx.stroke();
      ctx.strokeStyle="#e4f4fa";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-15-step*7,h-1);ctx.lineTo(-8-step*7,h-1);ctx.moveTo(10+step*7,h-1);ctx.lineTo(17+step*7,h-1);ctx.stroke();ctx.restore();if(!ended){score+=dt*(10+t*.18);report(Math.floor(score));}ctx.textAlign="left";ctx.fillStyle="#b8f7e4";ctx.fillText(`AIR JUMPS ${2-player.jumps}/2`,20,H-20);ctx.fillStyle="#c3cede";ctx.font="700 12px Arial";ctx.textAlign="right";ctx.fillText(`${Math.floor(speed)} SPEED`,W-20,H-20)}
    function road(curve){const top=H*.14;ctx.fillStyle="#080b15";ctx.beginPath();ctx.moveTo(W*.38+curve*.2,top);ctx.lineTo(W*.62+curve*.2,top);ctx.lineTo(W*.97,H);ctx.lineTo(W*.03,H);ctx.closePath();ctx.fill();glow(config.accent,12);ctx.strokeStyle=config.accent;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(W*.38+curve*.2,top);ctx.lineTo(W*.03,H);ctx.moveTo(W*.62+curve*.2,top);ctx.lineTo(W*.97,H);ctx.stroke();clearGlow();for(let i=1;i<4;i++){ctx.strokeStyle="rgba(255,255,255,.28)";ctx.setLineDash([25,24]);ctx.lineDashOffset=frame*6;ctx.beginPath();ctx.moveTo(W*(.38+i*.06)+curve*.2,top);ctx.lineTo(W*(.03+i*.235),H);ctx.stroke();ctx.setLineDash([])}}
    function vehicle(x,y,w,h,c,bike=false){ctx.save();ctx.translate(x,y);glow(c,17);if(bike){clearGlow();rr(-w*.15,-h*.5,w*.3,h*.18,4,"#0b101b","#7690a6");rr(-w*.17,h*.31,w*.34,h*.2,4,"#0b101b","#7690a6");
      const fairing=ctx.createLinearGradient(-w/2,0,w/2,0);fairing.addColorStop(0,"#235364");fairing.addColorStop(.5,c);fairing.addColorStop(1,"#1c4657");
      ctx.fillStyle=fairing;ctx.beginPath();ctx.moveTo(0,-h*.43);ctx.lineTo(w*.33,-h*.16);ctx.lineTo(w*.25,h*.24);ctx.lineTo(-w*.25,h*.24);ctx.lineTo(-w*.33,-h*.16);ctx.closePath();ctx.fill();
      rr(-w*.17,h*.1,w*.34,h*.22,3,"#142132");ctx.strokeStyle="#c8d9e5";ctx.lineWidth=Math.max(1,w*.06);ctx.beginPath();ctx.moveTo(-w*.4,-h*.19);ctx.lineTo(w*.4,-h*.19);ctx.stroke();
      ctx.fillStyle="#24364b";ctx.beginPath();ctx.ellipse(0,0,w*.31,h*.13,0,0,Math.PI*2);ctx.fill();cir(0,-h*.12,w*.2,"#e5eff4");rr(-w*.12,-h*.18,w*.24,h*.045,2,"#4c92a5");
      ctx.fillStyle="#eaf4db";ctx.fillRect(-w*.1,-h*.36,w*.2,2);ctx.fillStyle="#fc8b91";ctx.fillRect(-w*.1,h*.26,w*.2,2)}else{const g=ctx.createLinearGradient(-w/2,0,w/2,0);g.addColorStop(0,"#101b30");g.addColorStop(.5,c);g.addColorStop(1,"#17223a");rr(-w/2,-h/2,w,h,10,g,c);rr(-w*.29,-h*.25,w*.58,h*.27,5,"#8bb9d1");ctx.fillStyle="rgba(229,247,255,.4)";ctx.fillRect(-w*.2,-h*.23,w*.34,h*.04);ctx.fillStyle="#07101d";ctx.fillRect(-w*.58,-h*.24,w*.1,h*.22);ctx.fillRect(w*.48,-h*.24,w*.1,h*.22);ctx.fillRect(-w*.58,h*.18,w*.1,h*.22);ctx.fillRect(w*.48,h*.18,w*.1,h*.22);ctx.fillStyle="#eaf6dd";ctx.fillRect(-w*.35,-h*.39,w*.2,4);ctx.fillRect(w*.15,-h*.39,w*.2,4);ctx.fillStyle="#ff527e";ctx.fillRect(-w*.32,h*.31,w*.17,4);ctx.fillRect(w*.15,h*.31,w*.17,4)}clearGlow();ctx.restore()}
    function racing(dt){
      const bike=config.id==='bike-racing',roadLeft=245,roadWidth=410,roadRight=roadLeft+roadWidth,laneWidth=roadWidth/3;
      const input=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);if(input)player.targetSteer=clamp(player.targetSteer+input*dt*2,-1,1);
      player.steer+=(player.targetSteer-player.steer)*(1-Math.exp(-dt*12));player.x=W/2+player.steer*(roadWidth/2-(bike?30:43));player.y=H-105;
      const accelerating=keys.boost&&boost>.03&&!keys.brake;boost=clamp(boost+dt*(accelerating?-.45:.13),0,1);
      raceSpeed=(bike?210:185)+Math.min(t*1.4,105);if(keys.brake)raceSpeed*=.56;if(accelerating)raceSpeed*=1.45;raceDistance+=raceSpeed*dt;
      ctx.fillStyle='#101c2b';ctx.fillRect(0,0,W,H);for(let side=0;side<2;side++)for(let i=0;i<8;i++){const x=side?roadRight+28:35,y=((i*112+raceDistance*.4)%850)-180;rr(x,y,side?190:170,74,4,'#1a2b40','#283c53');for(let k=0;k<5;k++)rr(x+14+k*27,y+15,13,7,1,k%2?'#487185':'#705d7f');}
      const asphalt=ctx.createLinearGradient(roadLeft,0,roadRight,0);asphalt.addColorStop(0,'#252b39');asphalt.addColorStop(.5,'#171e2b');asphalt.addColorStop(1,'#252b39');ctx.fillStyle=asphalt;ctx.fillRect(roadLeft,0,roadWidth,H);
      ctx.strokeStyle=config.accent;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(roadLeft,0);ctx.lineTo(roadLeft,H);ctx.moveTo(roadRight,0);ctx.lineTo(roadRight,H);ctx.stroke();
      for(let y=(raceDistance%90)-90;y<H;y+=90){ctx.fillStyle='#788497';for(let k=1;k<3;k++)ctx.fillRect(roadLeft+k*laneWidth-2,y,4,42);for(const x of [roadLeft-14,roadRight+6])rr(x,y,8,25,2,'#8fa9bc');}
      if(t>=nextSpawn){nextSpawn=t+Math.max(.85,1.65-t*.008);const lane=Math.floor(Math.random()*3);items.push({x:roadLeft+(lane+.5)*laneWidth,y:-130,w:bike?48:68,h:bike?104:120,speed:rand(.65,.9),passed:false,pickup:Math.random()<.16});}
      for(const o of items){o.y+=raceSpeed*o.speed*dt;
        if(o.pickup){glow('#8aefdb',12);rr(o.x-14,o.y-17,28,34,6,'#163a39','#9ff5dd');clearGlow();ctx.fillStyle='#b5ffe3';ctx.font='700 18px Arial';ctx.textAlign='center';ctx.fillText('N',o.x,o.y+6);}else drawRacer(o.x,o.y,o.w,o.h,bike,false,0);
        const hit=Math.abs(o.x-player.x)<(o.pickup?35:bike?34:51)&&Math.abs(o.y-player.y)<(o.pickup?57:bike?75:85);
        if(hit&&o.pickup){o.y=H+200;boost=1;score+=25;feedback('NITRO +25',player.x,player.y-80,'#9af8e1');}
        else if(hit&&t>immuneUntil){lives--;immuneUntil=t+1.8;o.y=H+200;burst(player.x,player.y,'#ffbd77',22);feedback('COLLISION −1 LIFE',W/2,H*.45,'#ff9c95');announce('wrong');if(lives<=0){stop('Three collisions • run complete');break;}}
        if(!o.pickup&&!o.passed&&o.y>player.y+100){o.passed=true;score+=10;if(Math.abs(o.x-player.x)<110){score+=15;feedback('CLOSE PASS +15',player.x,player.y-90);}}
      }items=items.filter(o=>o.y<H+180);
      ctx.save();if(t<immuneUntil)ctx.globalAlpha=.55+.35*Math.sin(t*28);drawRacer(player.x,player.y,bike?50:70,bike?116:134,bike,true,player.steer*(bike?.14:.055));ctx.restore();
      if(!ended){score+=dt*raceSpeed*.07;report(Math.floor(score));}
      ctx.font='700 16px Arial';ctx.textAlign='left';ctx.fillStyle='#e7eef7';ctx.fillText(`LIVES ${'♥'.repeat(lives)}`,25,H-45);ctx.fillText(`${Math.round(raceSpeed*.65)} KM/H`,25,H-20);
      ctx.fillStyle='#9bd9e3';ctx.textAlign='right';ctx.fillText('NITRO',W-24,H-45);rr(W-150,H-30,126,8,3,'#26364b');rr(W-150,H-30,126*boost,8,3,config.accent);
    }
    function drawRacer(x,y,w,h,bike,hero,angle){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(3,8,w*.57,h*.48,0,0,Math.PI*2);ctx.fill();if(!sprite((bike?'bike-':'car-')+(hero?'player':'rival'),0,0,w,h)){vehicle(0,0,w,h,hero?config.accent:'#5c9edc',bike);}if(hero&&keys.boost&&boost>.03){glow('#70e7ff',12);ctx.fillStyle='#a6ecff';ctx.beginPath();ctx.moveTo(-8,h*.45);ctx.lineTo(0,h*.65+Math.sin(t*50)*9);ctx.lineTo(8,h*.45);ctx.fill();clearGlow();}ctx.restore();}
    function fireArrow(){if(shot||t<(player.shotAt||0))return;shotsFired++;player.shotAt=t+.4;shot={p:0,tx:clamp(aim.x,W*.42,W-60),ty:clamp(aim.y,100,H-105),sx:175,sy:H*.55,wind};announce('shoot');}
    function target(dt){
      const o=items[0]||(items[0]={x:W*.76,y:H*.48,r:58});o.x=W*.76+Math.sin(t*.44)*70;o.y=H*.48+Math.sin(t*.86)*100;wind=Math.sin(t*.35)*.65;
      const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#152f3b');g.addColorStop(1,'#0b1d2a');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      for(let i=0;i<12;i++){ctx.fillStyle=i%2?'#193a42':'#133039';const x=i*91;ctx.beginPath();ctx.moveTo(x-65,H*.82);ctx.lineTo(x+20,85+(i%4)*35);ctx.lineTo(x+95,H*.82);ctx.fill();}ctx.fillStyle='#172c33';ctx.fillRect(0,H*.82,W,H*.18);
      ctx.strokeStyle='#486779';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(o.x,o.y+o.r);ctx.lineTo(o.x-36,H*.83);ctx.moveTo(o.x,o.y+o.r);ctx.lineTo(o.x+36,H*.83);ctx.stroke();cir(o.x+4,o.y+6,o.r+6,'#0d1821');
      ctx.lineWidth=1;[1,.8,.6,.4,.2].forEach((n,i)=>cir(o.x,o.y,o.r*n,['#eae8dc','#1e2935','#568bd1','#c84f60','#f7c85f'][i],'#172333'));
      ctx.strokeStyle='#cfac78';ctx.lineWidth=7;ctx.beginPath();ctx.arc(118,H*.55,62,-1.2,1.2);ctx.stroke();ctx.strokeStyle='#ba9980';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(141,H*.55-58);ctx.lineTo(down?115:155,H*.55);ctx.lineTo(141,H*.55+58);ctx.stroke();
      if(keys.ArrowUp)aim.y-=dt*230;if(keys.ArrowDown)aim.y+=dt*230;if(keys.ArrowLeft)aim.x-=dt*230;if(keys.ArrowRight)aim.x+=dt*230;aim.x=clamp(aim.x,W*.42,W-60);aim.y=clamp(aim.y,100,H-105);
      ctx.save();ctx.setLineDash([5,8]);ctx.strokeStyle='rgba(196,226,218,.42)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(175,H*.55);ctx.quadraticCurveTo((175+aim.x)/2,(H*.55+aim.y)/2-40,aim.x+wind*22,aim.y);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='#b6f9e5';ctx.lineWidth=2;cir(aim.x,aim.y,12,null,'#b6f9e5');ctx.beginPath();ctx.moveTo(aim.x-20,aim.y);ctx.lineTo(aim.x+20,aim.y);ctx.moveTo(aim.x,aim.y-20);ctx.lineTo(aim.x,aim.y+20);ctx.stroke();ctx.restore();
      for(const mark of arrows){mark.life-=dt;ctx.globalAlpha=clamp(mark.life,0,1);ctx.strokeStyle='#f6ecd4';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(o.x+mark.dx-22,o.y+mark.dy+5);ctx.lineTo(o.x+mark.dx,o.y+mark.dy);ctx.stroke();}ctx.globalAlpha=1;arrows=arrows.filter(a=>a.life>0);
      if(shot){shot.p=Math.min(1,shot.p+dt*2.9);const x=shot.sx+(shot.tx-shot.sx)*shot.p+shot.wind*22*shot.p,y=shot.sy+(shot.ty-shot.sy)*shot.p-Math.sin(shot.p*Math.PI)*40;ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(shot.ty-shot.sy,shot.tx-shot.sx));ctx.strokeStyle='#f7ead2';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-38,0);ctx.lineTo(6,0);ctx.stroke();ctx.fillStyle='#c9e8e0';ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(3,-4);ctx.lineTo(3,4);ctx.fill();ctx.restore();
        if(shot.p>=1){const d=Math.hypot(x-o.x,y-o.y);if(d<=o.r){hits++;streak++;const pts=d<o.r*.2?50:d<o.r*.4?30:d<o.r*.6?20:10;score+=pts+Math.min(20,(streak-1)*2);arrows.push({dx:x-o.x,dy:y-o.y,life:3});feedback((pts===50?'BULLSEYE ':'HIT ')+'+'+pts,o.x,o.y-o.r-22,'#ffd985');burst(x,y,'#ffc26b',12);report(score);}else{streak=0;feedback('MISS • LEAD THE TARGET',W*.62,H-95,'#b9c6da');announce('wrong');}shot=null;}}
      ctx.fillStyle='#d2e3dc';ctx.font='700 16px Arial';ctx.textAlign='left';ctx.fillText(`HITS ${hits}/${shotsFired}  •  STREAK ${streak}`,24,H-22);ctx.textAlign='right';ctx.fillText(`WIND ${wind<0?'←':'→'} ${Math.abs(wind).toFixed(1)}`,W-24,H-22);
    }
    const activePower=kind=>(effects[kind]||0)>t;
    function effectList(){return Object.entries(effects).filter(([kind,until])=>until>t).map(([kind,until])=>({kind,name:powerInfo[kind].name,remaining:Math.ceil(until-t)}));}
    function dropPower(x,y){dropAttempts++;const kind=rollDrop(config.type);if(!kind)return;dropHits++;pickups.push({x,y,kind,age:0});}
    function collectPower(kind){const def=powerInfo[kind];if(kind==='life'){if(lives<5)lives++;else score+=50;}else effects[kind]=t+def.duration;feedback(def.name.toUpperCase(),W/2,H*.52,def.color);announce('score');if(kind==='slow'&&ball&&!ball.waiting)feedback('BALL SPEED −28%',W/2,H*.6,def.color);report(Math.floor(score));}
    function powerDrops(dt){
      for(const o of pickups){o.age+=dt;o.y+=dt*(config.type==='breaker'?135:110);const d=powerInfo[o.kind];ctx.save();ctx.translate(o.x,o.y);glow(d.color,8);rr(-17,-14,34,28,7,'#172c40',d.color);clearGlow();ctx.fillStyle=d.color;ctx.font='800 17px Arial';ctx.textAlign='center';ctx.fillText(d.code,0,6);ctx.restore();
        const caught=config.type==='breaker'?Math.abs(o.x-player.x)<paddleHalf()+17&&Math.abs(o.y-(H-62))<24:Math.hypot(o.x-player.x,o.y-player.y)<43;
        if(caught&&run){o.used=true;collectPower(o.kind);}}
      pickups=pickups.filter(o=>!o.used&&o.y<H+30&&o.age<10);
    }
    function paddleHalf(){return activePower('wide')?96:62;}
    function destroyBrick(b){if(ended||!b||!bricks.includes(b))return;bricks=bricks.filter(v=>v!==b);score+=25;burst(b.x+b.w/2,b.y,b.c,10);dropPower(b.x+b.w/2,b.y+b.h/2);report(score);}
    function setupBricks(){bricks=[];for(let row=0;row<4;row++)for(let col=0;col<9;col++)bricks.push({x:64+col*86,y:105+row*36,w:76,h:25,hp:row===0&&level>1?2:1,c:['#ae8fff','#63d6e9','#e796bc','#f0c56e'][row]});}
    function serveBall(){ball={x:W/2,y:H-105,vx:170,vy:-310,waiting:true};player.x=W/2;player.targetX=W/2;}
    function launchBall(){if(ball?.waiting){ball.waiting=false;announce('shoot');}}
    function breaker(dt){
      const half=paddleHalf();if(keys.ArrowLeft)player.targetX-=dt*620;if(keys.ArrowRight)player.targetX+=dt*620;player.targetX=clamp(player.targetX,half+8,W-half-8);player.x+=(player.targetX-player.x)*(1-Math.exp(-dt*18));
      for(const b of bricks){rr(b.x,b.y,b.w,b.h,4,b.c,'#e7ecfb');ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillRect(b.x+5,b.y+4,b.w-10,3);if(b.hp>1){ctx.fillStyle='#24304a';ctx.fillRect(b.x+30,b.y+9,16,7);}}
      glow('#62e7ed',8);rr(player.x-half,H-68,half*2,15,5,'#70e4ee','#deffff');clearGlow();
      if(ball.waiting){ball.x=player.x;ball.y=H-84;ctx.fillStyle='#d7e9f5';ctx.font='700 16px Arial';ctx.textAlign='center';ctx.fillText('MOVE THE PADDLE • TAP / SPACE TO LAUNCH',W/2,H*.6);}
      else{const steps=Math.max(1,Math.ceil(dt/.008));for(let i=0;i<steps;i++){const d=dt/steps*(activePower('slow')?.72:1),px=ball.x,py=ball.y;ball.x+=ball.vx*d;ball.y+=ball.vy*d;
        if(ball.x<12||ball.x>W-12){ball.x=clamp(ball.x,12,W-12);ball.vx*=-1;}if(ball.y<76){ball.y=76;ball.vy=Math.abs(ball.vy);}
        if(ball.vy>0&&py<=H-75&&ball.y>=H-75&&Math.abs(ball.x-player.x)<half+10){const offset=clamp((ball.x-player.x)/half,-1,1),speed=Math.min(600,350+level*32);ball.vx=offset*speed*.82;ball.vy=-Math.sqrt(speed*speed-ball.vx*ball.vx);ball.y=H-76;announce('score');}
        const b=bricks.find(b=>(b.hitAt||0)<=t&&ball.x>b.x-9&&ball.x<b.x+b.w+9&&ball.y>b.y-9&&ball.y<b.y+b.h+9);if(b){b.hp--;b.hitAt=t+.07;if(!activePower('pierce')){if(px<b.x||px>b.x+b.w)ball.vx*=-1;else ball.vy*=-1;ball.x=px;ball.y=py;}if(!b.hp)destroyBrick(b);if(!bricks.length){level++;score+=250;setupBricks();serveBall();feedback('WAVE '+level,W/2,H*.5);break;}}
        if(ball.y>H+15){lives--;if(!lives){stop('Three balls lost');break;}pickups=[];effects={};bullets=[];serveBall();feedback('NEW BALL • '+lives+' LEFT',W/2,H*.5);break;}}}
      if(activePower('laser')&&run&&t>=(player.laserAt||0)){player.laserAt=t+.28;for(const x of [player.x-half+10,player.x+half-10])bullets.push({x,y:H-74});}
      for(const laser of bullets){laser.y-=dt*680;rr(laser.x-2,laser.y-10,4,20,2,'#ffe9a6');const b=bricks.find(b=>laser.x>b.x&&laser.x<b.x+b.w&&laser.y>b.y&&laser.y<b.y+b.h);if(b){laser.used=true;b.hp--;if(!b.hp)destroyBrick(b);}}
      bullets=bullets.filter(o=>!o.used&&o.y>65);powerDrops(dt);
      if(!bricks.length&&run){level++;score+=250;setupBricks();serveBall();feedback('WAVE '+level,W/2,H*.5);report(score);}
      glow(activePower('pierce')?'#ef9ade':'#ffe7a2',12);cir(ball.x,ball.y,9,'#fff2c6');clearGlow();ctx.fillStyle='#dce8f5';ctx.font='700 16px Arial';ctx.textAlign='left';ctx.fillText('LIVES '+ '♥'.repeat(lives),24,H-23);ctx.textAlign='right';ctx.fillText('WAVE '+level,W-24,H-23);
    }
    function drawShip(x,y,enemy=false){if(sprite(enemy?'ship-enemy':'ship-player',x,y,enemy?60:68,enemy?54:65))return;ctx.save();ctx.translate(x,y);ctx.fillStyle=enemy?'#dc7b97':'#a8d9e2';ctx.strokeStyle=enemy?'#ffbfd1':'#e2f5f8';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-27);ctx.lineTo(24,20);ctx.lineTo(7,12);ctx.lineTo(0,19);ctx.lineTo(-7,12);ctx.lineTo(-24,20);ctx.closePath();ctx.fill();ctx.stroke();rr(-5,-10,10,20,4,enemy?'#443348':'#214b63');if(!enemy){glow('#59dcf7',12);ctx.fillStyle='#7bebff';ctx.beginPath();ctx.moveTo(-7,17);ctx.lineTo(0,36+Math.sin(t*40)*7);ctx.lineTo(7,17);ctx.fill();clearGlow();}ctx.restore();}
    function segmentHit(ax,ay,bx,by,x,y,r){const dx=bx-ax,dy=by-ay,u=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(ax+u*dx-x,ay+u*dy-y)<=r;}
    function moveTarget(v,dt,minY=100,maxY=H-45){
      let dx=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),dy=(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0);
      if(dx||dy){const n=Math.hypot(dx,dy);player.x+=dx/n*v*dt;player.y+=dy/n*v*dt;player.targetX=player.x;player.targetY=player.y;}
      else if(down){dx=(player.targetX??player.x)-player.x;dy=(player.targetY??player.y)-player.y;const n=Math.hypot(dx,dy),step=Math.min(n,v*dt);if(n){player.x+=dx/n*step;player.y+=dy/n*step;}}
      player.x=clamp(player.x,32,W-32);player.y=clamp(player.y,minY,maxY);
    }
    function shooter(dt){
      moveTarget(activePower('overdrive')?535:390,dt);
      for(let i=0;i<50;i++){ctx.fillStyle=i%7?'#6c7d9c':'#c5d5ed';cir((i*127)%W,((i*83+t*(25+i%4*20))%H),i%7?1:2,ctx.fillStyle);}
      if(t>=player.fireAt){player.fireAt=t+(activePower('rapid')?.075:.17);for(const vx of activePower('spread')?[-170,0,170]:[0])bullets.push({x:player.x,y:player.y-24,vx,vy:activePower('overdrive')?790:600});}
      if(t>=nextSpawn){nextSpawn=t+Math.max(.4,.95-t*.004);const enemy=Math.random()<.3;items.push({x:rand(45,W-45),y:-45,r:enemy?24:rand(22,36),enemy,hp:enemy?2:1,speed:rand(90,160)+Math.min(t,90),phase:rand(0,6)});}
      for(const o of items){o.prevX=o.x;o.prevY=o.y;o.y+=o.speed*dt;if(o.enemy)o.x=clamp(o.x+Math.sin(t*2+o.phase)*dt*50,35,W-35);}
      for(const b of bullets){const ax=b.x,ay=b.y;b.x+=dt*(b.vx||0);b.y-=dt*(b.vy||600);let victim=null,nearest=Infinity;for(const o of items){if(o.dead)continue;if(segmentHit(ax,ay,b.x,b.y,o.x,o.y,o.r+6)){const distance=Math.hypot(ax-o.x,ay-o.y);if(distance<nearest){victim=o;nearest=distance;}}}if(victim){b.dead=true;victim.hp--;if(victim.hp<=0){victim.dead=true;score+=victim.enemy?40:20;dropPower(victim.x,victim.y);burst(victim.x,victim.y,victim.enemy?'#f08cab':'#9aafe4',12);report(score);}}}
      for(const o of items){if(o.dead)continue;if(t>=immuneUntil&&segmentHit(o.prevX,o.prevY,o.x,o.y,player.x,player.y,o.r+18)){if(activePower('shield')){effects.shield=0;feedback('SHIELD ABSORBED HIT',W/2,H*.45,'#86eddc');}else{lives=Math.max(0,lives-1);feedback('HULL −1',W/2,H*.45,'#ffae9c');}immuneUntil=t+1.6;o.dead=true;burst(player.x,player.y,'#ffbc7c',18);report(score);if(!lives){stop('Hull lost • mission complete');break;}}
        if(o.dead)continue;if(o.enemy)drawShip(o.x,o.y,true);else{ctx.save();ctx.translate(o.x,o.y);ctx.rotate(t*.35+o.phase);ctx.beginPath();for(let k=0;k<9;k++){const a=k*Math.PI*2/9,rad=o.r*(.8+.16*Math.sin(k*3+o.phase));k?ctx.lineTo(Math.cos(a)*rad,Math.sin(a)*rad):ctx.moveTo(Math.cos(a)*rad,Math.sin(a)*rad);}ctx.closePath();ctx.fillStyle='#596a86';ctx.strokeStyle='#a0b0c6';ctx.lineWidth=2;ctx.fill();ctx.stroke();cir(-o.r*.2,-o.r*.15,o.r*.24,'#3d4e68');ctx.restore();}}
      items=items.filter(o=>!o.dead&&o.y<H+60);bullets=bullets.filter(b=>!b.dead&&b.y>35&&b.x>-10&&b.x<W+10).slice(-100);ctx.fillStyle='#abf5f3';for(const b of bullets){rr(b.x-3,b.y-10,6,20,3,'#7be7e9');rr(b.x-1,b.y-8,2,16,1,'#efffff');}
      powerDrops(dt);if(activePower('shield')){glow('#7decdf',10);cir(player.x,player.y,46,null,'#7decdf');clearGlow();}ctx.save();if(t<immuneUntil)ctx.globalAlpha=.65+.2*Math.sin(t*20);drawShip(player.x,player.y);ctx.restore();ctx.fillStyle='#d4e8f7';ctx.font='700 16px Arial';ctx.textAlign='left';ctx.fillText('HULL '+ '♥'.repeat(lives),24,H-22);ctx.textAlign='right';ctx.fillText('AUTO FIRE • DODGE & SURVIVE',W-24,H-22);
    }
    // Aurora Glide: moving river, readable gates, short rechargeable shield dash.
    function riverCenter(y){return W/2+Math.sin((y-t*165)*.006)*105+Math.sin((y-t*165)*.0027)*46;}
    function riverHalf(){return Math.max(190,248-t*.32);}
    function dashGlide(){if(t<glideReady)return;glideDash=t+1.2;glideReady=t+5;announce('jump');burst(player.x,player.y,'#a7ffe8',16);}
    function glideDamage(){if(t<immuneUntil||t<glideDash)return;lives=Math.max(0,lives-1);immuneUntil=t+1.4;feedback('HULL −1',W/2,300,'#ffbba6');burst(player.x,player.y,'#ffbe85',18);report(Math.floor(score));if(!lives)stop('River run complete');}
    function glide(dt){
      const half=riverHalf(),speed=165+Math.min(t*1.2,100),dx=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);
      if(dx){player.x+=dx*390*dt;player.targetX=player.x;}else if(down){const delta=(player.targetX??player.x)-player.x;player.x+=clamp(delta,-470*dt,470*dt);}player.x=clamp(player.x,35,W-35);
      // Only the sky portion is an illustration; the river and geometry are the live world.
      sprite('aurora-sky',W/2,100,W,200);const land=ctx.createLinearGradient(0,120,0,H);land.addColorStop(0,'#122c3a');land.addColorStop(1,'#17273f');ctx.fillStyle=land;ctx.fillRect(0,150,W,H-150);
      ctx.beginPath();for(let y=150;y<=H+20;y+=20){const x=riverCenter(y)-half;y===150?ctx.moveTo(x,y):ctx.lineTo(x,y);}for(let y=H+20;y>=150;y-=20)ctx.lineTo(riverCenter(y)+half,y);ctx.closePath();const water=ctx.createLinearGradient(0,150,0,H);water.addColorStop(0,'#217c89');water.addColorStop(.5,'#176372');water.addColorStop(1,'#124655');ctx.fillStyle=water;ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#74c8c8';ctx.stroke();
      for(let i=0;i<45;i++){const y=150+(i*57+t*speed*.7)%450,x=riverCenter(y)+(i%7-3)*half/4;ctx.strokeStyle=i%3?'rgba(137,229,221,.16)':'rgba(179,249,235,.4)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-7,y+24);ctx.stroke();}
      // Painted shore clusters decorate the banks without looking like in-channel hazards.
      for(let i=0;i<12;i++){const y=160+(i*121+t*speed)%500;for(const side of [-1,1]){const x=riverCenter(y)+side*(half+48+(i%3)*16);if(!sprite(i%3?'glide-rock':'glide-shore',x,y, i%3?70:105, i%3?66:135)){cir(x,y,24,'#29445b');}}}
      // A subtle haze bridges the illustrated horizon and the live river geometry.
      const haze=ctx.createLinearGradient(0,145,0,210);haze.addColorStop(0,'rgba(88,151,168,.3)');haze.addColorStop(1,'rgba(88,151,168,0)');ctx.fillStyle=haze;ctx.fillRect(0,145,W,65);
      if(t>=nextSpawn){nextSpawn=t+Math.max(.72,1.3-t*.004);const y=140,c=riverCenter(y),choice=Math.random();if(choice<.25)items.push({x:c+rand(-75,75),y,gate:true,passed:false,r:18});else items.push({x:c+rand(-half+48,half-48),y,orb:choice<.62,r:choice<.62?13:26});}
      for(const o of items){o.y+=speed*dt;if(o.gate){for(const side of [-1,1]){const x=o.x+side*85;rr(x-6,o.y-28,12,56,4,'#f2c781','#fff0ae');cir(x,o.y-30,8,'#ffe5a1');}ctx.strokeStyle='rgba(255,220,143,.3)';ctx.lineWidth=2;ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(o.x-75,o.y);ctx.lineTo(o.x+75,o.y);ctx.stroke();ctx.setLineDash([]);if(!o.passed&&o.y>=player.y){o.passed=true;if(Math.abs(player.x-o.x)<60){score+=50;feedback('GATE +50',player.x,player.y-70,'#ffe09f');announce('score');}else if(Math.abs(Math.abs(player.x-o.x)-85)<35)glideDamage();}}
        else if(o.orb){if(!sprite('glide-crystal',o.x,o.y,36,44)){cir(o.x,o.y,13,'#b6fae0');}if(Math.hypot(o.x-player.x,o.y-player.y)<30){o.dead=true;score+=20;burst(o.x,o.y,'#b7f9df',8);feedback('+20',player.x,player.y-60,'#c9f7db');announce('score');}}
        else{cir(o.x,o.y+6,o.r*1.05,'rgba(8,25,39,.35)');if(!sprite('glide-rock',o.x,o.y,o.r*2.4,o.r*2.4)){cir(o.x,o.y,o.r,'#31485f','#85a9ba');}if(Math.hypot(o.x-player.x,o.y-player.y)<o.r+18){o.dead=true;glideDamage();}}}
      items=items.filter(o=>!o.dead&&o.y<H+60);if(Math.abs(player.x-riverCenter(player.y))>half-22)glideDamage();score+=dt*8;report(Math.floor(score));
      ctx.save();ctx.translate(player.x,player.y);if(t<immuneUntil)ctx.globalAlpha=.6;ctx.strokeStyle='#95e8de';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-13,20);ctx.lineTo(-20,65);ctx.moveTo(13,20);ctx.lineTo(20,65);ctx.stroke();if(!sprite('glide-skimmer',0,0,80,83)){ctx.fillStyle='#b3edf0';ctx.strokeStyle='#f0ffff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-29);ctx.lineTo(23,19);ctx.lineTo(0,12);ctx.lineTo(-23,19);ctx.closePath();ctx.fill();ctx.stroke();rr(-7,-12,14,23,6,'#1b526b');}if(t<glideDash){glow('#d1ffee',15);cir(0,0,43,null,'#b8fbdc');clearGlow();}ctx.restore();rr(20,H-56,W-40,40,8,'rgba(9,29,40,.88)','#376b79');ctx.font='700 16px Arial';ctx.fillStyle='#d9f7ee';ctx.textAlign='left';ctx.fillText('HULL '+ '♥'.repeat(lives),35,H-30);ctx.textAlign='right';ctx.fillText(t<glideDash?'SHIELD DASH ACTIVE':t<glideReady?`DASH RECHARGE ${Math.ceil(glideReady-t)}s`:'SHIELD DASH READY',W-35,H-30);
    }
    // Nova Rally: substepped puck motion, finite-speed paddles, positional separation.
    function servePuck(direction){puck={x:W/2,y:H/2,vx:rand(-75,75),vy:direction*270,trail:[]};}
    function hockeyGoal(you){if(you)youGoals++;else cpuGoals++;score=youGoals*100;report(score);hockeyFlash=you?'YOUR GOAL':'RIVAL GOAL';hockeyFlashUntil=t+1.3;burst(W/2,you?90:H-60,you?'#8be7ed':'#ee93d8',20);announce(you?'score':'wrong');if(youGoals>=7||cpuGoals>=7){stop(youGoals>=7?'You win • arena champion':'Rival wins • rematch?');return;}servePuck(you?1:-1);serveAt=t+1.1;}
    function paddleHit(p,r,playerSide){const dx=puck.x-p.x,dy=puck.y-p.y,d=Math.hypot(dx,dy),sum=r+11;if(d>=sum||!d)return;const nx=dx/d,ny=dy/d;puck.x=p.x+nx*(sum+.6);puck.y=p.y+ny*(sum+.6);const into=(puck.vx-p.vx)*nx+(puck.vy-p.vy)*ny;if(into<0){puck.vx-=2*into*nx;puck.vy-=2*into*ny;puck.vx+=p.vx*.28;puck.vy+=p.vy*.28;const mag=Math.hypot(puck.vx,puck.vy),scale=clamp(mag,290,650)/(mag||1);puck.vx*=scale;puck.vy*=scale;if(Math.abs(puck.vy)<85)puck.vy=(playerSide?-1:1)*85;announce('jump');}}
    function hockey(dt){
      const oldX=player.x,oldY=player.y;let dx=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),dy=(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0);if(dx||dy){const n=Math.hypot(dx,dy);player.x+=dx/n*480*dt;player.y+=dy/n*480*dt;player.targetX=player.x;player.targetY=player.y;}else if(down){dx=player.targetX-player.x;dy=player.targetY-player.y;const n=Math.hypot(dx,dy),step=Math.min(n,560*dt);if(n){player.x+=dx/n*step;player.y+=dy/n*step;}}
      player.x=clamp(player.x,66,W-66);player.y=clamp(player.y,H/2+40,H-84);player.vx=dt?(player.x-oldX)/dt:0;player.vy=dt?(player.y-oldY)/dt:0;
      const cpuX=hockeyCPU.x,cpuY=hockeyCPU.y,targetX=puck.vy<0?clamp(puck.x+Math.sin(t*1.7)*19,70,W-70):W/2,targetY=puck.y<300?clamp(puck.y-60,120,280):150;hockeyCPU.x+=clamp(targetX-hockeyCPU.x,-230*dt,230*dt);hockeyCPU.y+=clamp(targetY-hockeyCPU.y,-155*dt,155*dt);hockeyCPU.vx=dt?(hockeyCPU.x-cpuX)/dt:0;hockeyCPU.vy=dt?(hockeyCPU.y-cpuY)/dt:0;
      if(t>=serveAt){const steps=Math.max(1,Math.ceil(dt/(1/180))),sd=dt/steps;for(let k=0;k<steps;k++){puck.x+=puck.vx*sd;puck.y+=puck.vy*sd;if(puck.x<48){puck.x=48;puck.vx=Math.abs(puck.vx);}if(puck.x>W-48){puck.x=W-48;puck.vx=-Math.abs(puck.vx);}if(puck.y<92){if(puck.x>W/2-60&&puck.x<W/2+60){hockeyGoal(true);break;}puck.y=92;puck.vy=Math.abs(puck.vy);}if(puck.y>H-58){if(puck.x>W/2-60&&puck.x<W/2+60){hockeyGoal(false);break;}puck.y=H-58;puck.vy=-Math.abs(puck.vy);}paddleHit(player,27,true);paddleHit(hockeyCPU,27,false);}puck.trail.push({x:puck.x,y:puck.y});puck.trail=puck.trail.slice(-12);}
      ctx.fillStyle='#0f2031';ctx.fillRect(0,0,W,H);const floor=ctx.createLinearGradient(0,80,0,H-45);floor.addColorStop(0,'#27283e');floor.addColorStop(.5,'#163447');floor.addColorStop(1,'#123c48');rr(36,80,W-72,H-126,20,floor,'#5b8199');for(let x=58;x<W-40;x+=26)for(let y=108;y<H-65;y+=26)cir(x,y,1,'rgba(170,213,229,.1)');ctx.strokeStyle='#668ca4';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(38,H/2);ctx.lineTo(W-38,H/2);ctx.stroke();cir(W/2,H/2,57,null,'#64889f');cir(W/2,H/2,5,'#91c7cc');ctx.lineWidth=7;ctx.strokeStyle='#f1a6db';ctx.beginPath();ctx.moveTo(W/2-60,84);ctx.lineTo(W/2+60,84);ctx.stroke();ctx.strokeStyle='#87e7ed';ctx.beginPath();ctx.moveTo(W/2-60,H-48);ctx.lineTo(W/2+60,H-48);ctx.stroke();
      const drawPaddle=(p,c)=>{ctx.save();ctx.shadowColor=c;ctx.shadowBlur=12;cir(p.x,p.y+4,29,'#0d1b2c');cir(p.x,p.y,27,'#163449',c);ctx.shadowBlur=0;cir(p.x,p.y,20,c);cir(p.x,p.y,10,'#193d50',c);cir(p.x-6,p.y-8,4,'rgba(240,255,255,.55)');ctx.restore();};drawPaddle(hockeyCPU,'#ed9fd4');drawPaddle(player,'#8be2e4');for(let i=1;i<puck.trail.length;i++){ctx.strokeStyle=`rgba(251,215,122,${i/puck.trail.length*.5})`;ctx.lineWidth=2+i*.6;ctx.beginPath();ctx.moveTo(puck.trail[i-1].x,puck.trail[i-1].y);ctx.lineTo(puck.trail[i].x,puck.trail[i].y);ctx.stroke();}glow('#ffd983',13);cir(puck.x,puck.y,11,'#ffe7a5','#fff7d7');clearGlow();ctx.textAlign='center';ctx.fillStyle='#dfeef8';ctx.font='700 18px Arial';ctx.fillText(`YOU ${youGoals}  :  ${cpuGoals} RIVAL`,W/2,30);ctx.font='600 14px Arial';ctx.fillStyle='#bdcdda';ctx.fillText(`${Math.max(0,90-Math.floor(t))}s · FIRST TO 7`,W/2,55);if(t<serveAt||t<hockeyFlashUntil){rr(W/2-110,H/2-24,220,48,9,'rgba(10,24,37,.95)','#90a8ba');ctx.font='700 16px Arial';ctx.fillStyle='#ffe0a3';ctx.fillText(t<hockeyFlashUntil?hockeyFlash:'READY TO RALLY',W/2,H/2+6);}ctx.fillStyle='#b6dae2';ctx.font='500 13px Arial';ctx.fillText('DRAG YOUR CYAN PADDLE · DEFEND THE LOWER GOAL',W/2,H-18);
    }
    function flipGravity(){if(config.type!=='gravity'||t<flipReady)return;flipSign*=-1;flipReady=t+.15;player.vy=flipSign*235;announce('jump');burst(player.x,player.y,'#8ddfec',7);}
    function gravity(dt){
      const top=100,bottom=H-80,speed=235+Math.min(t*2.3,160);player.vy=clamp(player.vy+flipSign*1100*dt,-650,650);player.y=clamp(player.y+player.vy*dt,top+22,bottom-22);if(player.y===top+22||player.y===bottom-22)player.vy=0;
      const gradient=ctx.createLinearGradient(0,top,0,bottom);gradient.addColorStop(0,'#18283d');gradient.addColorStop(.5,'#0b1627');gradient.addColorStop(1,'#202840');ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
      for(let i=0;i<12;i++){const x=((i*105-t*speed*.3)%(W+105)+W+105)%(W+105)-105;ctx.strokeStyle='#273951';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x-110,bottom);ctx.stroke();rr(x,top-55,60,25,3,'#1d3650','#315269');rr(x,bottom+30,60,25,3,'#25334a','#3a5171');}
      for(const y of [top,bottom]){glow('#60d9ef',10);ctx.strokeStyle='#61d7ee';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();clearGlow();}
      if(t>=nextSpawn){nextSpawn=t+Math.max(.95,1.65-t*.006);const ceiling=Math.random()<.5;items.push({x:W+60,y:ceiling?top:bottom-100,w:48,h:100,ceiling});if(Math.random()<.7)items.push({orb:true,x:W+150,y:ceiling?bottom-35:top+35,r:11});}
      for(const o of items){o.x-=speed*dt;if(o.orb){glow('#f3cb70',8);ctx.save();ctx.translate(o.x,o.y);ctx.rotate(t);ctx.fillStyle='#f0c768';ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(10,0);ctx.lineTo(0,12);ctx.lineTo(-10,0);ctx.closePath();ctx.fill();ctx.restore();clearGlow();if(Math.hypot(o.x-player.x,o.y-player.y)<32){o.dead=true;score+=50;feedback('+50 ENERGY',player.x,player.y-35,'#f1ca77');}}
        else{rr(o.x,o.y,o.w,o.h,6,'#3c2742','#e888bc');rr(o.x+7,o.y+8,o.w-14,o.h-16,4,'#19233a');ctx.strokeStyle='#e79cc5';ctx.beginPath();ctx.moveTo(o.x+12,o.y+18);ctx.lineTo(o.x+o.w-12,o.y+o.h-18);ctx.stroke();if(player.x+18>o.x&&player.x-18<o.x+o.w&&player.y+18>o.y&&player.y-18<o.y+o.h&&t>immuneUntil){lives--;immuneUntil=t+1.7;o.dead=true;burst(player.x,player.y,'#f0ba7a',15);if(!lives){stop('Energy depleted • run complete');break;}}}}
      items=items.filter(o=>!o.dead&&o.x>-100);ctx.save();if(t<immuneUntil)ctx.globalAlpha=.65;glow('#6edbea',12);const metal=ctx.createRadialGradient(player.x-6,player.y-8,2,player.x,player.y,21);metal.addColorStop(0,'#ecf7f9');metal.addColorStop(.45,'#72b8cb');metal.addColorStop(1,'#1a4c6a');cir(player.x,player.y,21,metal,'#aff1f4');clearGlow();cir(player.x,player.y,9,'#153343','#89f2ed');ctx.restore();if(!ended){score+=dt*12;report(Math.floor(score));}ctx.fillStyle='#d6e5ed';ctx.font='700 16px Arial';ctx.textAlign='left';ctx.fillText('ENERGY '+ '♥'.repeat(lives),24,H-23);ctx.textAlign='right';ctx.fillText(flipSign>0?'GRAVITY ↓ • TAP TO FLIP':'GRAVITY ↑ • TAP TO FLIP',W-24,H-23);
    }
    const memoryColors=['#7ae2db','#ebaecc','#f0cd7d','#aebcf7','#acddb1','#efac84','#bcabef','#a8d4f0'];
    function memoryMetrics(){return{left:34,top:118,cell:103,size:88};}
    function memoryReveal(index){if(config.type!=='memory'||memoryDone.has(index)||memoryOpen.includes(index)||memoryOpen.length>=2||index<0||index>15)return;selected=index;memoryOpen.push(index);announce('score');if(memoryOpen.length===2){memoryMoves++;const [a,b]=memoryOpen;if(board[a]===board[b]){memoryDone.add(a);memoryDone.add(b);memoryOpen=[];score+=100;feedback('PAIR +100',W/2,95,memoryColors[board[a]]);report(score);if(memoryDone.size===16){score+=Math.max(0,Math.floor(90-t))*3+Math.max(0,30-memoryMoves)*10;stop('Circuit complete');}}else memoryCloseAt=t+.85;}}
    function memory(dt){if(memoryOpen.length===2&&t>=memoryCloseAt)memoryOpen=[];const g=memoryMetrics();ctx.textAlign='center';ctx.fillStyle='#d9e5ef';ctx.font='700 20px Arial';ctx.fillText('MEMORY CIRCUIT',W/2,55);ctx.font='500 16px Arial';ctx.fillStyle='#a9bbd0';const matchNotice=notices.at(-1);if(matchNotice)ctx.fillStyle=matchNotice.c;ctx.fillText(matchNotice?matchNotice.label:'Reveal two cards. Find every pair.',W/2,82);
      for(let i=0;i<16;i++){const x=g.left+(i%4)*g.cell,y=g.top+Math.floor(i/4)*g.cell,shown=memoryDone.has(i)||memoryOpen.includes(i),color=memoryColors[board[i]];ctx.lineWidth=i===selected?3:1;rr(x,y,g.size,g.size,9,shown?'#223648':'#122035',i===selected?'#eaf5ba':shown?color:'#46617b');if(shown){ctx.save();ctx.translate(x+g.size/2,y+g.size/2-8);ctx.strokeStyle=color;ctx.lineWidth=3;ctx.fillStyle=color;const type=board[i];if(type===0)cir(0,0,14,null,color);else if(type===1){ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(17,0);ctx.lineTo(0,17);ctx.lineTo(-17,0);ctx.closePath();ctx.stroke();}else if(type===2){ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(18,15);ctx.lineTo(-18,15);ctx.closePath();ctx.stroke();}else if(type===3)rr(-14,-14,28,28,3,null,color);else if(type===4){ctx.beginPath();ctx.moveTo(-15,-15);ctx.lineTo(15,15);ctx.moveTo(15,-15);ctx.lineTo(-15,15);ctx.stroke();}else if(type===5){ctx.beginPath();for(let k=0;k<6;k++){const a=k*Math.PI/3;k?ctx.lineTo(Math.cos(a)*18,Math.sin(a)*18):ctx.moveTo(18,0);}ctx.closePath();ctx.stroke();}else if(type===6){ctx.beginPath();ctx.moveTo(-16,0);ctx.lineTo(16,0);ctx.moveTo(0,-16);ctx.lineTo(0,16);ctx.stroke();}else{ctx.beginPath();for(let k=0;k<10;k++){const a=k*Math.PI/5-Math.PI/2,rad=k%2?8:19;k?ctx.lineTo(Math.cos(a)*rad,Math.sin(a)*rad):ctx.moveTo(Math.cos(a)*rad,Math.sin(a)*rad);}ctx.closePath();ctx.stroke();}ctx.font='700 14px Arial';ctx.fillText(String.fromCharCode(65+type),0,32);ctx.restore();}else{ctx.strokeStyle='#476680';ctx.lineWidth=2;rr(x+27,y+27,34,34,6,null,'#476680');cir(x+44,y+44,4,'#8dabc1');}}
      ctx.font='700 16px Arial';ctx.fillStyle='#cfe0ed';ctx.textAlign='left';ctx.fillText(`PAIRS ${memoryDone.size/2}/8`,34,H-55);ctx.textAlign='right';ctx.fillText(`MOVES ${memoryMoves}`,W-34,H-55);ctx.textAlign='center';ctx.font='500 14px Arial';ctx.fillText('Arrows select • Enter reveals • Tap a card',W/2,H-25);
    }
    function jump(){if(config.type!=='runner'||player.jumps>=2||keys.ArrowDown)return;player.jumps++;player.vy=player.jumps===2?-500:-545;if(player.jumps===2){burst(player.x+player.w/2,player.y+player.h,config.accent,12);feedback('DOUBLE JUMP',player.x+40,player.y-25);}announce('jump');}
    function gridMetrics(s=false){const size=Math.min(W*(s&&config.externalControls?.9:.84),H*(s&&config.externalControls?.78:s?.68:.72),s?H-(config.externalControls?140:W<480?210:166):H);return{size,left:(W-size)/2,top:s?Math.max(66,H*.07):(H-size)/2,cell:size/(s?9:3)}}
    function numberPad(g){const columns=W<480?5:9,bw=Math.min(48,(W-36)/columns);return{columns,bw,rows:Math.ceil(9/columns),left:(W-bw*columns)/2,top:g.top+g.size+20}}
    function drawGrid(sudoku=false){
      const g=gridMetrics(sudoku),n=sudoku?9:3;
      const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]],winner=!sudoku?lines.find(a=>board[a[0]]&&a.every(i=>board[i]===board[a[0]])):null;
      rr(g.left-10,g.top-10,g.size+20,g.size+20,14,"#0c1527","#4b617f");
      board.forEach((v,i)=>{
        const row=Math.floor(i/n),col=i%n,x=g.left+col*g.cell,y=g.top+row*g.cell;ctx.lineWidth=1;
        const peer=sudoku&&selected>=0&&(row===Math.floor(selected/9)||col===selected%9||Math.floor(row/3)===Math.floor(selected/27)&&Math.floor(col/3)===Math.floor(selected%9/3));
        ctx.fillStyle=selected===i?"#34587e":winner?.includes(i)?"#264b5b":peer?"#1e314d":sudoku&&v&&selected>=0&&v===board[selected]?"#294562":"#17253c";
        if(sudoku)ctx.fillRect(x+1,y+1,g.cell-2,g.cell-2);else rr(x+6,y+6,g.cell-12,g.cell-12,12,ctx.fillStyle,"#3b4e6b");
        if(!v)return;
        if(sudoku){ctx.fillStyle=fixed.has(i)?"#e3ebf6":"#ffd59c";ctx.font=`${fixed.has(i)?600:800} ${g.cell*.46}px Arial`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(v,x+g.cell/2,y+g.cell*.53)}
        else{
          const cx=x+g.cell/2,cy=y+g.cell/2,r=g.cell*.23;ctx.strokeStyle=v==='X'?"#86def0":"#efbbdc";ctx.lineWidth=7;ctx.lineCap="round";
          ctx.beginPath();if(v==='X'){ctx.moveTo(cx-r,cy-r);ctx.lineTo(cx+r,cy+r);ctx.moveTo(cx+r,cy-r);ctx.lineTo(cx-r,cy+r)}else ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();
        }
      });
      if(sudoku)for(let i=0;i<=9;i++){ctx.strokeStyle=i%3===0?"#8198b6":"#364b66";ctx.lineWidth=i%3===0?2:1;ctx.beginPath();ctx.moveTo(g.left+i*g.cell,g.top);ctx.lineTo(g.left+i*g.cell,g.top+g.size);ctx.moveTo(g.left,g.top+i*g.cell);ctx.lineTo(g.left+g.size,g.top+i*g.cell);ctx.stroke()}
      if(winner){ctx.strokeStyle="#a5efd2";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(g.left+(winner[0]%3+.5)*g.cell,g.top+(Math.floor(winner[0]/3)+.5)*g.cell);ctx.lineTo(g.left+(winner[2]%3+.5)*g.cell,g.top+(Math.floor(winner[2]/3)+.5)*g.cell);ctx.stroke()}
      ctx.textBaseline="alphabetic";
      if(sudoku){
        if(!config.externalControls){const pad=numberPad(g);for(let v=1;v<=9;v++){const x=pad.left+((v-1)%pad.columns)*pad.bw,y=pad.top+Math.floor((v-1)/pad.columns)*48;rr(x+2,y,pad.bw-4,44,7,"#24354e","#5c7598");ctx.fillStyle="#fff";ctx.font="700 18px Arial";ctx.textAlign="center";ctx.fillText(v,x+pad.bw/2,y+28)}}
        ctx.font="600 14px Arial";ctx.textAlign="left";ctx.fillStyle="#c8d6e8";ctx.fillText(`MISTAKES ${mistakes}/3`,20,H-20);ctx.textAlign="right";ctx.fillText(`${String(Math.floor(t/60)).padStart(2,"0")}:${String(Math.floor(t%60)).padStart(2,"0")}`,W-20,H-20);
        if(selected>=0){ctx.textAlign="center";ctx.fillStyle="#d6e7fa";ctx.fillText(fixed.has(selected)?"Given number":"Choose a number below",W/2,g.top+g.size+34)}
      }else{ctx.textAlign="center";ctx.fillStyle="#c8d6e8";ctx.font="600 15px Arial";ctx.fillText("YOU  X     ·     CPU  O",W/2,g.top-30)}
      return g;
    }
    const announce=(kind)=>{if(typeof CustomEvent==='function')document.dispatchEvent?.(new CustomEvent('gameverse:feedback',{detail:{kind}}))};
    const feedback=(label,x,y,c=config.accent)=>{notices.push({label,x,y,c,life:1});announce('score')};
    function sceneHUD(){
      ctx.lineWidth=1;
      const changed=[lives,combo,player.jumps,memoryMoves,memoryDone.size,flipSign,youGoals,cpuGoals,fruitCharge,glideDash>t,effectList().map(x=>x.name+x.remaining)].join('|');if(t>=metricsNext||changed!==metricsKey){metricsNext=t+.08;metricsKey=changed;if(typeof CustomEvent==='function')document.dispatchEvent?.(new CustomEvent('gameverse:metrics',{detail:{type:config.type,lives,combo,mistakes,wind,time:Math.floor(t),remaining:Math.max(0,Math.ceil((config.duration||60)-t)),effects:effectList(),pairs:memoryDone.size/2,moves:memoryMoves,flip:flipSign,level,hits,shotsFired,jumps:player.jumps,boost,frenzy:Math.max(0,Math.ceil(fruitFrenzy-t)),charge:fruitCharge,dashReady:Math.max(0,Math.ceil(glideReady-t)),youGoals,cpuGoals,speed:Math.floor((config.type==='runner'?310+t*13:raceSpeed*.65))}}));}
      ctx.textBaseline="alphabetic";ctx.textAlign="left";
      if(!puzzle&&config.type!=='hockey'){
        rr(20,20,300,42,8,"rgba(8,16,30,.75)","rgba(196,216,240,.18)");ctx.font="600 14px Arial";ctx.fillStyle="#d0ddeb";
        const label={arcade:"SLICE · KEEP THE COMBO",flyer:"SKY HOP · FIND YOUR FLOW",runner:"VECTOR RUN · STAY AHEAD",racing:config.id==='bike-racing'?"VOLT RIDER · NIGHT RIDE":"APEX NEON · CITY CIRCUIT",target:"PULSE ARCHERY · PRECISION RANGE",breaker:"PRISM BREAKER · CLEAR THE WAVE",shooter:"ORBIT DEFENDER · HOLD THE LINE",gravity:"GRAVITY SHIFT · SWITCH RAILS",glide:"AURORA GLIDE · CHASE THE LIGHT"}[config.type];
        ctx.fillText(label||config.id.toUpperCase(),32,46);
      }
      if(config.type==='target'){
        const fraction=clamp(1-t/(config.duration||60),0,1);rr(24,H-60,W-48,5,2,"#304957");rr(24,H-60,(W-48)*fraction,5,2,"#9ed9c9");
        ctx.font="600 14px Arial";ctx.fillStyle="#e8eee2";ctx.textAlign="center";ctx.fillText("AIM • RELEASE • LEAD THE TARGET",W*.7,85);
      }
      if(config.type==='runner'){
        for(let i=0;i<20;i++){ctx.fillStyle="rgba(141,215,223,.3)";ctx.fillRect(((i*70-t*320)%(W+70)+W+70)%(W+70)-70,H*.88,32,2)}
      }
      
    }
    function renderScene(dt){
      ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();bg();
      if(config.type==='arcade')fruitGame(dt);if(config.type==='flyer')flyer(dt);if(config.type==='runner')runner(dt);if(config.type==='racing')racing(dt);if(config.type==='target')target(dt);if(config.type==='breaker')breaker(dt);if(config.type==='shooter')shooter(dt);if(config.type==='gravity')gravity(dt);if(config.type==='glide')glide(dt);if(config.type==='hockey')hockey(dt);if(config.type==='memory')memory(dt);if(config.type==='grid')drawGrid();if(config.type==='sudoku')drawGrid(true);
      if(config.type!=='arcade')particles(dt);sceneHUD();
      notices.forEach(o=>{o.life-=dt;if(config.type==='memory')return;o.y-=dt*28;ctx.globalAlpha=clamp(o.life*2,0,1);ctx.font='800 22px Arial';ctx.textAlign='center';ctx.fillStyle=o.c;ctx.strokeStyle='#0c1422';ctx.lineWidth=4;ctx.strokeText(o.label,o.x,o.y);ctx.fillText(o.label,o.x,o.y)});notices=notices.filter(o=>o.life>0);ctx.globalAlpha=1;ctx.restore();
    }
    function loop(now){if(!run)return;const dt=clamp((now-last)/1000,0,.05);last=Math.max(last,now);t+=dt;frame++;renderScene(dt);if(config.type==='target'&&t>=(config.duration||60))stop('Range complete');if(config.type==='hockey'&&t>=90){stop(youGoals===cpuGoals?'Draw • play another round':youGoals>cpuGoals?'You win • arena champion':'Rival wins • rematch?');}if(config.type==='memory'&&t>=90)stop('Time up • try a fresh circuit');if(run)schedule()}
    function preview(){resize();reset();renderScene(0);if(config.type==='arcade')for(let i=0;i<5;i++)fruit({x:W*(.22+i*.14),y:H*.55+Math.sin(i)*45,r:34,rot:(i-2)*.18,e:['🍉','🍊','🥝','🍓','🍍'][i],bomb:false});}
    const point=e=>{const r=canvas.getBoundingClientRect(),p=e.touches?.[0]||e;return{x:((p.clientX-r.left)*canvas.clientWidth/r.width-view.x)/view.scale,y:((p.clientY-r.top)*canvas.clientHeight/r.height-view.y)/view.scale}};
    function slice(p){const prev=trail.at(-1)||p,dx=p.x-prev.x,dy=p.y-prev.y;trail.push({...p,at:t});for(const o of items){const u=clamp(((o.x-prev.x)*dx+(o.y-prev.y)*dy)/(dx*dx+dy*dy||1),0,1);if(o.hit||Math.hypot(prev.x+u*dx-o.x,prev.y+u*dy-o.y)>o.r+9)continue;o.hit=true;
      if(o.bomb){burst(o.x,o.y,'#ff705d',24);if(t>=immuneUntil){immuneUntil=t+.8;fruitCharge=Math.max(0,fruitCharge-3);loseFruitLife('BOMB −1 LIFE',o.x,clamp(o.y-45,90,H-90));}}
      else{if(t-lastSlice>.85)combo=0;lastSlice=t;combo++;fruitSliced++;for(const side of [-1,1])pieces.push({name:fruitName(o),side,x:o.x,y:o.y,r:o.r*1.1,rot:o.rot,spin:side*2.1,vx:side*130,vy:-135,life:1.1});const gained=(o.gold?50:10+Math.min(20,Math.max(0,combo-1)*2))*(t<fruitFrenzy?2:1);score+=gained;splats.push({x:o.x,y:o.y,r:o.r*1.1,c:o.c,life:3});feedback((o.gold?'GOLDEN +':'+')+gained,o.x,clamp(o.y-28,95,H-100),o.gold?'#ffda82':o.c);burst(o.x,o.y,o.c,18);if(t>=fruitFrenzy&&++fruitCharge>=12){fruitCharge=0;fruitFrenzy=t+6;for(const b of items)if(b.bomb)b.hit=true;feedback('FRENZY ×2',W/2,110,'#9ef2d5');}report(score);}}
      items=items.filter(o=>!o.hit);fx=fx.slice(-220);pieces=pieces.slice(-36);
    }
    function setSudoku(v){if(selected<0||fixed.has(selected))return;if(sudokuSolution[selected]!==v){announce("wrong");mistakes++;burst((selected%9+.5)*gridMetrics(true).cell+gridMetrics(true).left,(Math.floor(selected/9)+.5)*gridMetrics(true).cell+gridMetrics(true).top,"#ff4f7b",10);if(mistakes>=3)stop("Three mistakes");return}board[selected]=v;announce("score");score=board.filter(Boolean).length-fixed.size;report(score);if(board.every(Boolean))stop("Puzzle complete")}
    function act(e){if(!run)return;e.preventDefault();const p=point(e);if(p.x<0||p.x>W||p.y<0||p.y>H)return;if(config.type==="arcade")slice(p);if(config.type==="flyer")player.vy=-340;if(config.type==="runner")jump();if(config.type==="gravity")flipGravity();if(config.type==="memory"){const g=memoryMetrics(),c=Math.floor((p.x-g.left)/g.cell),r=Math.floor((p.y-g.top)/g.cell);if(c>=0&&c<4&&r>=0&&r<4&&p.x<g.left+c*g.cell+g.size&&p.y<g.top+r*g.cell+g.size)memoryReveal(r*4+c);}if(config.type==="racing")player.targetSteer=clamp((p.x-W/2)/175,-1,1);if(config.type==="target")aim={x:p.x,y:p.y};if(config.type==="breaker"){player.targetX=p.x;launchBall()}if(config.type==='shooter'){dragOffset={x:player.x-p.x,y:player.y-p.y};player.targetX=player.x;player.targetY=player.y;}if(config.type==='glide')player.targetX=p.x;if(config.type==='hockey'){player.targetX=clamp(p.x,64,W-64);player.targetY=clamp(p.y,H/2+40,H-80);}if(config.type==="grid"){const g=gridMetrics(),c=Math.floor((p.x-g.left)/g.cell),r=Math.floor((p.y-g.top)/g.cell),i=r*3+c;if(c>=0&&c<3&&r>=0&&r<3&&!board[i]){board[i]="X";score++;report(score);const L=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]],win=b=>L.some(a=>b[a[0]]&&a.every(j=>b[j]===b[a[0]]));if(win(board))return stop("You win");const open=board.map((v,j)=>v?null:j).filter(v=>v!==null);if(open.length){const cpu=open.find(j=>{const b=[...board];b[j]="O";return win(b)})??open.find(j=>{const b=[...board];b[j]="X";return win(b)})??(open.includes(4)?4:pick(open));board[cpu]="O";if(win(board))stop("CPU wins");else if(board.every(Boolean))stop("Draw")}else stop("Draw")}}if(config.type==="sudoku"){const g=gridMetrics(true),c=Math.floor((p.x-g.left)/g.cell),r=Math.floor((p.y-g.top)/g.cell);if(c>=0&&c<9&&r>=0&&r<9)selected=r*9+c;const pad=numberPad(g),column=Math.floor((p.x-pad.left)/pad.bw),row=Math.floor((p.y-pad.top)/48);if(!config.externalControls&&column>=0&&column<pad.columns&&row>=0&&row<pad.rows&&selected>=0){const v=row*pad.columns+column+1;if(v<=9)setSudoku(v)}}}
    const key=e=>{if(document.querySelector("dialog[open]")||/INPUT|TEXTAREA|BUTTON|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;keys[e.key]=true;if(!run)return;
      if(puzzle&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();const n=config.type==='sudoku'?9:config.type==='memory'?4:3;selected=clamp((selected<0?0:selected)+({ArrowUp:-n,ArrowDown:n,ArrowLeft:-1,ArrowRight:1}[e.key]),0,n*n-1);return;
      }
      if(config.type==='memory'&&['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)memoryReveal(Math.max(0,selected));return;}if(config.type==='glide'&&e.code==='Space'&&!e.repeat){e.preventDefault();dashGlide();}if(config.type==='gravity'&&e.code==='Space'&&!e.repeat){e.preventDefault();flipGravity();}if(config.type==='grid'&&['Enter',' '].includes(e.key)){
        e.preventDefault();selected=Math.max(0,selected);const g=gridMetrics(),x=g.left+(selected%3+.5)*g.cell,y=g.top+(Math.floor(selected/3)+.5)*g.cell,r=canvas.getBoundingClientRect();
        act({preventDefault(){},clientX:r.left+(view.x+x*view.scale)*r.width/canvas.clientWidth,clientY:r.top+(view.y+y*view.scale)*r.height/canvas.clientHeight});return;
      }if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();if(config.type==="flyer"&&e.code==="Space"){e.preventDefault();player.vy=-340}if(config.type==="runner"&&["Space","ArrowUp"].includes(e.code)&&!e.repeat){e.preventDefault();jump()}if(config.type==="target"&&e.code==="Space"&&!e.repeat){e.preventDefault();fireArrow()}if(config.type==="breaker"&&e.code==="Space"&&!e.repeat){e.preventDefault();launchBall()}if(config.type==="racing"){if(e.code==="Space"){e.preventDefault();keys.brake=true}if(e.code==="ShiftLeft"||e.code==="ShiftRight")keys.boost=true}if(config.type==="sudoku"&&/^[1-9]$/.test(e.key))setSudoku(Number(e.key));if(config.type==="sudoku"&&e.key.toLowerCase()==="h"&&selected>=0)setSudoku(sudokuSolution[selected])};
    listen(canvas,"pointerdown",e=>{if(!run||activePointer!==null)return;activePointer=e.pointerId;if(config.type==="arcade")trail=[];canvas.focus({preventScroll:true});down=true;try{canvas.setPointerCapture?.(e.pointerId)}catch{}act(e)});
    listen(canvas,"pointermove",e=>{if(!run||(down&&e.pointerId!==activePointer))return;e.preventDefault();if(config.type!=="target"&&config.type!=="breaker"&&!down)return;const p=point(e);if(p.x<0||p.x>W||p.y<0||p.y>H)return;if(config.type==='arcade'){const samples=e.getCoalescedEvents?.();for(const sample of samples?.length?samples:[e]){const q=point(sample);if(q.x>=0&&q.x<=W&&q.y>=0&&q.y<=H)slice(q);}}if(config.type==="target")aim={x:p.x,y:p.y};if(config.type==="breaker")player.targetX=p.x;if(config.type==='shooter'){player.targetX=clamp(p.x+(dragOffset?.x||0),32,W-32);player.targetY=clamp(p.y+(dragOffset?.y||0),100,H-45);}if(config.type==='glide')player.targetX=clamp(p.x,35,W-35);if(config.type==='hockey'){player.targetX=clamp(p.x,64,W-64);player.targetY=clamp(p.y,H/2+40,H-80);}if(config.type==="racing")player.targetSteer=clamp((p.x-W/2)/175,-1,1)});
    for(const event of ["pointerup","pointercancel","lostpointercapture"])listen(canvas,event,e=>{if(e.pointerId!==undefined&&activePointer!==e.pointerId)return;if(event==="pointerup"&&down&&config.type==="target"&&run)fireArrow();down=false;activePointer=null;dragOffset=null;if(['shooter','hockey','glide'].includes(config.type)){player.targetX=player.x;player.targetY=player.y;}});
    listen(window,"keydown",key);listen(window,"keyup",e=>{keys[e.key]=false;if(e.code==="Space")keys.brake=false;if(e.code==="ShiftLeft"||e.code==="ShiftRight")keys.boost=false});
    listen(window,'blur',()=>{down=false;activePointer=null;dragOffset=null;keys={};player.targetX=player.x;player.targetY=player.y;});
    for(const event of ['contextmenu','selectstart','dragstart'])listen(canvas,event,e=>e.preventDefault());
    listen(window,"resize",resize);listen(document,"fullscreenchange",resize);
    if(window.visualViewport)listen(window.visualViewport,"resize",resize);
    // Re-arm when the browser moves between displays with different pixel densities.
    let density;
    const watchDensity=()=>{density?.removeEventListener?.("change",densityChanged);density=window.matchMedia?.(`(resolution: ${window.devicePixelRatio||1}dppx)`);density?.addEventListener?.("change",densityChanged,{once:true})};
    const densityChanged=()=>{resize();watchDensity()};watchDensity();
    if(typeof ResizeObserver!=="undefined"){observer=new ResizeObserver(resize);observer.observe(canvas)}
    resize();
    return{start,stop,pause,resume,revive,resize,preview,ready,
      input(action,pressed=true){if(!run)return;if(action==="jump"&&pressed){if(config.type==="flyer")player.vy=-340;if(config.type==="runner")jump()}if(action==='dash'&&pressed)dashGlide();if(action==="flip"&&pressed)flipGravity();if(config.type==='memory'&&pressed){if(action==='reveal')memoryReveal(selected);if(['left','right','up','down'].includes(action))selected=clamp(selected+({left:-1,right:1,up:-4,down:4}[action]),0,15);}if(action==="shoot"&&pressed)fireArrow();if(action==="launch"&&pressed)launchBall();if(action==="boost"||action==="brake")keys[action]=pressed;if(action==="duck")keys.ArrowDown=pressed;if(action==="left")keys.ArrowLeft=pressed;if(action==="right")keys.ArrowRight=pressed;if(action==="up")keys.ArrowUp=pressed;if(action==="down")keys.ArrowDown=pressed;if(config.type==="sudoku"&&pressed&&/^[1-9]$/.test(action))setSudoku(Number(action));if(config.type==="sudoku"&&action==="hint"&&pressed&&selected>=0)setSudoku(sudokuSolution[selected])},
      inspect(){return{fruitCharge,fruitFrenzy,fruitSliced,fruitWave,glideDash,glideReady,youGoals,cpuGoals,puck:puck?{...puck}:null,hockeyCPU:hockeyCPU?{...hockeyCPU}:null,type:config.type,score,lives,time:t,running:run,paused,player:{...player},items:items.map(o=>({...o})),ball:ball?{...ball}:null,bricks:bricks.length,brickStates:bricks.map(b=>({...b})),pickups:pickups.map(o=>({...o})),effects:effectList(),dropAttempts,dropHits,board:[...board],memoryOpen:[...memoryOpen],memoryDone:[...memoryDone],memoryMoves,flip:flipSign,paddleHalf:paddleHalf(),bullets:bullets.map(o=>({...o})),hits,shotsFired,boost,shot:shot?{...shot}:null}},
      destroy(){run=false;cancelAnimationFrame(raf);observer?.disconnect();density?.removeEventListener?.("change",densityChanged);removers.forEach(remove=>remove())}
    };

  }
  return{register,create,rollDrop,powerInfo};
})();

GameVerseEngine.register({"id":"fruit-slice","type":"arcade","accent":"#ff789f","colors":["#f47791","#ffba6a","#b3dc75","#f6d36d"],"controls":"Swipe or drag through fruit. Catch golden fruit for +50. Slice 12 fruits to trigger 6 seconds of slow-motion, bomb-free Frenzy with double points. Three lives: missed fruit or a bomb costs one. Quick chains add combo points."});

GameVerseEngine.register({id:"sky-hop",type:"flyer",accent:"#59dcff",controls:"Tap, click or press Space to flap. Thread each tower gap as speed and difficulty rise."});

GameVerseEngine.register({id:"sudoku",type:"sudoku",accent:"#8a7dff",controls:"Tap a square or use Arrow keys, then choose a number below or type it. Three mistakes end the puzzle; press H for a hint."});

GameVerseEngine.register({id:"tic-tac-toe",type:"grid",accent:"#f35dcc",controls:"Choose an empty square, or use Arrow keys and Enter. You are X; the adaptive GameVerse CPU plays O."});

GameVerseEngine.register({id:"archery",type:"target",accent:"#ffb84d",duration:60,controls:"Move or drag to aim; release to shoot. Tap aims and fires. Arrow keys adjust aim; Space or Fire shoots. Lead the moving target and account for wind. Gold hits earn 50 points."});

GameVerseEngine.register({id:"vector-run",type:"runner",accent:"#71f6d2",controls:"Tap, Space or Up to jump; press again in the air for one double jump. Hold Down or Duck for low flying drones. Two jumps reset on landing."});

GameVerseEngine.register({id:"bike-racing",type:"racing",accent:"#4ce4ef",controls:"Drag horizontally or hold Left/Right to steer smoothly. Hold Brake or Space to slow down; Nitro or Shift boosts while the meter lasts. Pass traffic, collect N canisters; 3 collisions end the run."});

GameVerseEngine.register({id:"car-racing",type:"racing",accent:"#dc5cff",controls:"Drag horizontally or hold Left/Right to steer smoothly. Hold Brake or Space to slow down; Nitro or Shift boosts while the meter lasts. Pass traffic, collect N canisters; 3 collisions end the run."});

GameVerseEngine.register({id:"prism-breaker",type:"breaker",accent:"#68ddeb",controls:"Drag or move the pointer to position the paddle. Left/Right also move it. Tap, Space or Launch serves the ball. Catch random drops: W wide, S slow, P pierce, L lasers, + extra life. Drops and types roll independently for each destroyed block; 3 lost balls end a fresh run."});

GameVerseEngine.register({id:"orbit-defender",type:"shooter",accent:"#a495f5",controls:"Drag relative to your touch point or use Arrow keys and directional buttons. Release to stop immediately. Your ship fires automatically. Destroy asteroids and drones; catch random drops: T triple-shot, R rapid-fire, S shield, B overdrive, + repair. Shield absorbs one collision. Three hull hits end a fresh run."});

GameVerseEngine.register({id:"gravity-shift",type:"gravity",accent:"#6ddce8",controls:"Tap, Space or Flip gravity reverses your pull. Switch rails before barriers arrive; collect gold energy crystals. Three collisions end the run."});

GameVerseEngine.register({id:"memory-circuit",type:"memory",accent:"#c2a2f6",controls:"Tap two cards to find matching symbols. Arrow keys or directional buttons select a card; Enter or Reveal opens it. Match all 8 pairs in 90 seconds. Wrong pairs close after a short preview."});

GameVerseEngine.register({"id":"aurora-glide","type":"glide","accent":"#77e5d8","controls":"Drag or hold Left/Right to steer. Cross gates and collect crystals; avoid rocks and riverbanks. Space or Shield dash grants 1.2 seconds of protection, recharging in 5 seconds. Three hull lives."});

GameVerseEngine.register({"id":"nova-rally","type":"hockey","accent":"#f4bf72","controls":"Drag your cyan paddle in the lower half, or use Arrow keys and directional buttons. Score through the magenta goal. First to 7 wins; otherwise the leader at 90 seconds wins."});

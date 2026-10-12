// Generated: engine and all game registrations; no per-game download needed.
window.GameVerseGames = {};
window.GameVerseEngine = (() => {
  const register = c => window.GameVerseGames[c.id] = c;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rand=(a,b)=>Math.random()*(b-a)+a, pick=a=>a[Math.floor(Math.random()*a.length)];
  const sudokuSolution=[5,3,4,6,7,8,9,1,2,6,7,2,1,9,5,3,4,8,1,9,8,3,4,2,5,6,7,8,5,9,7,6,1,4,2,3,4,2,6,8,5,3,7,9,1,7,1,3,9,2,4,8,5,6,9,6,1,5,3,7,2,8,4,2,8,7,4,1,9,6,3,5,3,4,5,2,8,6,1,7,9];
  function create(config,canvas,report){
    const ctx=canvas.getContext("2d",{alpha:false});if(!ctx)throw Error("This browser could not create a game canvas. Try another browser or enable hardware acceleration.");const puzzle=["grid","sudoku"].includes(config.type);let W=puzzle?480:900,H=puzzle?640:600,run=false,paused=false,ended=false,raf=0,immuneUntil=0,last=0,t=0,frame=0,score=0,lives=3,combo=0,selected=-1,mistakes=0,down=false;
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
    const reset=()=>{notices=[];t=frame=score=combo=mistakes=nextSpawn=0;keys={};down=false;lives=3;items=[];fx=[];trail=[];selected=-1;shot=null;wind=rand(-.8,.8);player={x:W*.2,y:H*.68,w:34,h:52,vy:0,steer:0,duck:false};if(config.type==="grid")board=Array(9).fill("");if(config.type==="sudoku"){board=[5,3,0,0,7,0,0,0,0,6,0,0,1,9,5,0,0,0,0,9,8,0,0,0,0,6,0,8,0,0,0,6,0,0,0,3,4,0,0,8,0,3,0,0,1,7,0,0,0,2,0,0,0,6,0,6,0,0,0,0,2,8,0,0,0,0,4,1,9,0,0,5,0,0,0,0,8,0,0,7,9];fixed=new Set(board.map((v,i)=>v?i:-1).filter(i=>i>=0))}report(0)};
    const schedule=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)};
    const start=()=>{cancelAnimationFrame(raf);resize();reset();immuneUntil=0;paused=ended=false;run=true;last=performance.now();schedule()};
    const stop=m=>{if(!run)return;if(config.type==="grid"||config.type==="sudoku"){bg();drawGrid(config.type==="sudoku")}announce("end");run=false;ended=true;paused=false;cancelAnimationFrame(raf);report(Math.floor(score),m||"Run complete")};
    const pause=()=>{if(!run)return;run=false;paused=true;down=false;keys={};cancelAnimationFrame(raf)};
    const resume=()=>{if(!paused||ended)return;paused=false;run=true;last=performance.now();schedule()};
    const revive=()=>{if(!ended)return;ended=paused=false;items=[];shot=null;trail=[];keys={};down=false;lives=Math.max(1,lives);immuneUntil=t+2;player.y=config.type==="runner"?H*.79-player.h:H*.5;player.vy=config.type==="flyer"?-150:0;player.steer=0;run=true;last=performance.now();schedule()};
    function bg(type=config.type){
      ctx.globalAlpha=1;ctx.textBaseline="alphabetic";ctx.textAlign="left";ctx.setLineDash([]);ctx.lineWidth=1;clearGlow();
      const palettes={arcade:["#0e192b","#2b153b"],flyer:["#163b63","#bd747d"],runner:["#131c35","#39204a"],racing:["#071d30","#392342"],target:["#12363a","#091d2c"],grid:["#13213c","#151e33"],sudoku:["#142440","#171f36"]};
      const colors=palettes[type]||palettes.arcade,g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,colors[0]);g.addColorStop(1,colors[1]);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      if(!["flyer","target"].includes(type))for(let i=0;i<35;i++)cir((i*83+t*4*(i%3+1))%W,(i*47)%Math.max(1,H*.65),i%6?.8:1.5,"rgba(221,236,255,.25)");
      if(type==="arcade"){
        ctx.strokeStyle="rgba(169,199,240,.045)";ctx.lineWidth=1;
        for(let y=60;y<H;y+=60){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
        for(let x=0;x<W;x+=90){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
        const light=ctx.createRadialGradient(W*.5,H*.8,10,W*.5,H*.8,W*.6);light.addColorStop(0,"rgba(200,108,180,.12)");light.addColorStop(1,"transparent");ctx.fillStyle=light;ctx.fillRect(0,0,W,H);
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
    function fruit(o){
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
    function fruitGame(dt){if(t>=nextSpawn){nextSpawn=t+Math.max(18,36-Math.floor(t*.6))/60;const count=Math.random()<.34?2:1;for(let i=0;i<count;i++){const bomb=t>8&&Math.random()<.1;items.push({x:rand(48,W-48),y:H+45,r:rand(27,38),vx:rand(-105,105),vy:rand(-590,-455),rot:0,spin:rand(-2.8,2.8),bomb,e:pick(["🍉","🍊","🥝","🍓","🍍"]),c:pick(config.colors),hit:false})}}items.forEach(o=>{o.vy+=500*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.rot+=o.spin*dt;fruit(o);if(!o.hit&&!o.bomb&&o.vy>0&&o.y>H+35){o.hit=true;lives=Math.max(0,lives-1);combo=0;if(lives<=0&&t>immuneUntil)stop("Three fruits missed")}});items=items.filter(o=>!o.hit&&o.y<H+80);particles(dt);if(trail.length>1){ctx.lineCap="round";for(let i=1;i<trail.length;i++){ctx.strokeStyle=`rgba(89,230,255,${i/trail.length})`;ctx.lineWidth=2+i*.45;ctx.beginPath();ctx.moveTo(trail[i-1].x,trail[i-1].y);ctx.lineTo(trail[i].x,trail[i].y);ctx.stroke()}trail=trail.slice(-12)}ctx.fillStyle="#dbe6f7";ctx.font="700 13px Arial";ctx.textAlign="left";ctx.fillText(`LIVES ${"◆".repeat(lives)}${"◇".repeat(3-lives)}`,20,H-22);if(combo>1){ctx.fillStyle="#ffda67";ctx.font="800 18px Arial";ctx.textAlign="right";ctx.fillText(`${combo}× COMBO`,W-20,50)}}
    function flyer(dt){city(H*.82);player.vy+=760*dt;player.y+=player.vy*dt;const speed=205+Math.min(score*5,90),gap=Math.max(112,150-score*2);if(t>=nextSpawn){nextSpawn=t+Math.max(74,94-score)/60;items.push({x:t<.05?W*.88:W+70,g:rand(145,H-175),w:58,pass:false});}items.forEach(o=>{o.x-=speed*dt;const gr=ctx.createLinearGradient(o.x,0,o.x+o.w,0);gr.addColorStop(0,"#152747");gr.addColorStop(.5,"#3c6394");gr.addColorStop(1,"#11223f");ctx.fillStyle=gr;ctx.fillRect(o.x,0,o.w,o.g-gap/2);ctx.fillRect(o.x,o.g+gap/2,o.w,H);glow(config.accent,11);ctx.strokeStyle=config.accent;ctx.lineWidth=2;ctx.strokeRect(o.x,0,o.w,o.g-gap/2);ctx.strokeRect(o.x,o.g+gap/2,o.w,H);clearGlow();if(!o.pass&&o.x<player.x){o.pass=true;score++;feedback("+1",player.x,player.y-35);report(score)}if(t>immuneUntil&&player.x+20>o.x&&player.x-18<o.x+o.w&&(player.y-17<o.g-gap/2||player.y+17>o.g+gap/2))stop("Flight complete")});items=items.filter(o=>o.x>-90);ctx.save();ctx.translate(player.x,player.y);ctx.rotate(clamp(player.vy/550,-.5,.9));glow("#ffd744",17);const bird=ctx.createRadialGradient(-6,-8,2,0,0,20);bird.addColorStop(0,"#fff1a8");bird.addColorStop(1,"#efad42");cir(0,0,18,bird);ctx.strokeStyle="#fff1c3";ctx.lineWidth=2;ctx.beginPath();ctx.arc(-2,2,10,.4,2.7);ctx.stroke();clearGlow();ctx.fillStyle="#ff9c30";ctx.beginPath();ctx.moveTo(15,-2);ctx.lineTo(29,4);ctx.lineTo(15,9);ctx.fill();cir(7,-7,5,"#fff");cir(9,-7,2,"#14203b");ctx.strokeStyle="#fff18a";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-7,3);ctx.lineTo(-23,10+Math.sin(frame*.34)*6);ctx.stroke();ctx.restore();if(t>immuneUntil&&(player.y<16||player.y>H-16))stop("Flight complete")}
    function runner(dt){city(H*.7);const ground=H*.79,speed=Math.min(310+t*13,650);ctx.fillStyle="#080c18";ctx.fillRect(0,ground,W,H-ground);glow(config.accent,10);ctx.strokeStyle=config.accent;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,ground);ctx.lineTo(W,ground);ctx.stroke();clearGlow();player.duck=!!keys.ArrowDown;player.h=player.duck?30:52;player.vy+=1180*dt;player.y+=player.vy*dt;if(player.y>ground-player.h){player.y=ground-player.h;player.vy=0}if(t>=nextSpawn){nextSpawn=t+Math.max(45,78-Math.floor(t))/60;const type=pick(t>12?["cactus","double","crate","drone"]:["cactus","crate"]);const dims={cactus:[28,52],double:[55,42],crate:[38,38],drone:[46,26]}[type];items.push({type,x:t<.05?W*.9:W+40,w:dims[0],h:dims[1],y:type==="drone"?ground-72:ground-dims[1]})}items.forEach(o=>{o.x-=speed*dt;if(o.type==="cactus"){ctx.fillStyle="#70f0bd";ctx.fillRect(o.x+9,o.y,o.w-18,o.h);ctx.fillRect(o.x,o.y+18,13,8);ctx.fillRect(o.x+o.w-12,o.y+10,12,8)}else if(o.type==="double"){ctx.fillStyle="#ff5fa8";ctx.fillRect(o.x,o.y,22,o.h);ctx.fillRect(o.x+31,o.y-12,24,o.h+12)}else if(o.type==="drone"){glow("#ffbe55",12);rr(o.x,o.y,o.w,o.h,8,"#ffbe55");clearGlow();ctx.strokeStyle="#ffbe55";ctx.beginPath();ctx.moveTo(o.x-12,o.y+8);ctx.lineTo(o.x+o.w+12,o.y+8);ctx.stroke()}else{rr(o.x,o.y,o.w,o.h,5,"#8d6cff","#d7caff")}const hit=player.x+player.w>o.x&&player.x<o.x+o.w&&player.y+player.h>o.y+3&&player.y<o.y+o.h;if(hit&&t>immuneUntil)stop("Obstacle hit")});items=items.filter(o=>o.x>-90);ctx.save();ctx.translate(player.x+player.w/2,player.y);
      const duck=player.duck,h=player.h,step=player.vy===0?Math.sin(t*16):.25;
      cir(duck?5:0,9,8,"#e2edf5");rr(duck?2:-5,7,11,5,2,"#447e94");
      rr(-8,duck?16:20,duck?23:16,duck?9:17,4,"#d1e0eb");cir(1,duck?20:27,3,config.accent);
      ctx.strokeStyle="#85b7c4";ctx.lineWidth=5;ctx.lineCap="round";ctx.beginPath();
      ctx.moveTo(-7,duck?20:24);ctx.lineTo(-15,duck?24:31+step*4);ctx.moveTo(8,duck?20:24);ctx.lineTo(17,duck?16:30-step*4);
      ctx.moveTo(-3,duck?24:37);ctx.lineTo(-8-step*5,duck?27:44);ctx.lineTo(-12-step*7,h-2);
      ctx.moveTo(4,duck?24:37);ctx.lineTo(9+step*5,duck?27:44);ctx.lineTo(13+step*7,h-2);ctx.stroke();
      ctx.strokeStyle="#e4f4fa";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-15-step*7,h-1);ctx.lineTo(-8-step*7,h-1);ctx.moveTo(10+step*7,h-1);ctx.lineTo(17+step*7,h-1);ctx.stroke();ctx.restore();score+=dt*(10+t*.18);report(Math.floor(score));ctx.fillStyle="#c3cede";ctx.font="700 12px Arial";ctx.textAlign="right";ctx.fillText(`${Math.floor(speed)} SPEED`,W-20,H-20)}
    function road(curve){const top=H*.14;ctx.fillStyle="#080b15";ctx.beginPath();ctx.moveTo(W*.38+curve*.2,top);ctx.lineTo(W*.62+curve*.2,top);ctx.lineTo(W*.97,H);ctx.lineTo(W*.03,H);ctx.closePath();ctx.fill();glow(config.accent,12);ctx.strokeStyle=config.accent;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(W*.38+curve*.2,top);ctx.lineTo(W*.03,H);ctx.moveTo(W*.62+curve*.2,top);ctx.lineTo(W*.97,H);ctx.stroke();clearGlow();for(let i=1;i<4;i++){ctx.strokeStyle="rgba(255,255,255,.28)";ctx.setLineDash([25,24]);ctx.lineDashOffset=frame*6;ctx.beginPath();ctx.moveTo(W*(.38+i*.06)+curve*.2,top);ctx.lineTo(W*(.03+i*.235),H);ctx.stroke();ctx.setLineDash([])}}
    function vehicle(x,y,w,h,c,bike=false){ctx.save();ctx.translate(x,y);glow(c,17);if(bike){clearGlow();rr(-w*.15,-h*.5,w*.3,h*.18,4,"#0b101b","#7690a6");rr(-w*.17,h*.31,w*.34,h*.2,4,"#0b101b","#7690a6");
      const fairing=ctx.createLinearGradient(-w/2,0,w/2,0);fairing.addColorStop(0,"#235364");fairing.addColorStop(.5,c);fairing.addColorStop(1,"#1c4657");
      ctx.fillStyle=fairing;ctx.beginPath();ctx.moveTo(0,-h*.43);ctx.lineTo(w*.33,-h*.16);ctx.lineTo(w*.25,h*.24);ctx.lineTo(-w*.25,h*.24);ctx.lineTo(-w*.33,-h*.16);ctx.closePath();ctx.fill();
      rr(-w*.17,h*.1,w*.34,h*.22,3,"#142132");ctx.strokeStyle="#c8d9e5";ctx.lineWidth=Math.max(1,w*.06);ctx.beginPath();ctx.moveTo(-w*.4,-h*.19);ctx.lineTo(w*.4,-h*.19);ctx.stroke();
      ctx.fillStyle="#24364b";ctx.beginPath();ctx.ellipse(0,0,w*.31,h*.13,0,0,Math.PI*2);ctx.fill();cir(0,-h*.12,w*.2,"#e5eff4");rr(-w*.12,-h*.18,w*.24,h*.045,2,"#4c92a5");
      ctx.fillStyle="#eaf4db";ctx.fillRect(-w*.1,-h*.36,w*.2,2);ctx.fillStyle="#fc8b91";ctx.fillRect(-w*.1,h*.26,w*.2,2)}else{const g=ctx.createLinearGradient(-w/2,0,w/2,0);g.addColorStop(0,"#101b30");g.addColorStop(.5,c);g.addColorStop(1,"#17223a");rr(-w/2,-h/2,w,h,10,g,c);rr(-w*.29,-h*.25,w*.58,h*.27,5,"#8bb9d1");ctx.fillStyle="rgba(229,247,255,.4)";ctx.fillRect(-w*.2,-h*.23,w*.34,h*.04);ctx.fillStyle="#07101d";ctx.fillRect(-w*.58,-h*.24,w*.1,h*.22);ctx.fillRect(w*.48,-h*.24,w*.1,h*.22);ctx.fillRect(-w*.58,h*.18,w*.1,h*.22);ctx.fillRect(w*.48,h*.18,w*.1,h*.22);ctx.fillStyle="#eaf6dd";ctx.fillRect(-w*.35,-h*.39,w*.2,4);ctx.fillRect(w*.15,-h*.39,w*.2,4);ctx.fillStyle="#ff527e";ctx.fillRect(-w*.32,h*.31,w*.17,4);ctx.fillRect(w*.15,h*.31,w*.17,4)}clearGlow();ctx.restore()}
    function racing(dt){city(H*.38);const bike=config.id==="bike-racing",curve=Math.sin(t*.48)*W*.08;road(curve);const maxSteer=bike?.9:.78;if(keys.ArrowLeft)player.steer-=dt*(bike?1.9:1.55);if(keys.ArrowRight)player.steer+=dt*(bike?1.9:1.55);player.steer=clamp(player.steer,-maxSteer,maxSteer);const roadCenter=W/2+curve*.35,roadHalf=W*.39;player.x=roadCenter+player.steer*roadHalf;player.y=H-(bike?78:86);const speed=bike?(.48+Math.min(t*.003,.13)):(.40+Math.min(t*.0025,.11));if(t>=nextSpawn){nextSpawn=t+Math.max(35,bike?49:56)/60;items.push({offset:rand(-.78,.78),p:0,s:speed*rand(.72,1.02),c:pick(["#ff5fa8","#ffbe55","#6aebc7","#7c6cff"])});}items.forEach(o=>{o.p+=o.s*dt;const e=o.p*o.p,x=W/2+curve*(.2+.25*e)+o.offset*(W*.12+W*.29*e),y=H*.14+(H*.88-H*.14)*e,sc=.22+e*.78;vehicle(x,y,(bike?34:54)*sc,(bike?66:82)*sc,o.c,bike);if(t>immuneUntil&&o.p>.83&&o.p<1.08&&Math.abs(x-player.x)<(bike?28:45))stop(bike?"Rider down":"Collision")});items=items.filter(o=>o.p<1.15);ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.steer*(bike?.22:.08));vehicle(0,0,bike?40:62,bike?76:94,config.accent,bike);ctx.restore();score+=dt*(bike?21:17);report(Math.floor(score));ctx.fillStyle="#c7d2e4";ctx.font="700 12px Arial";ctx.textAlign="left";ctx.fillText(`${Math.floor((bike?140:115)+t*2)} KM/H`,20,H-20)}
    function target(dt){if(!items.length)items=[{x:W*.76,y:H*.48,r:64,v:86}];const o=items[0];o.y+=o.v*dt;if(o.y<100||o.y>H-100)o.v*=-1;wind+=Math.sin(t*.4)*dt*.04;wind=clamp(wind,-1,1);ctx.strokeStyle="rgba(89,230,255,.22)";for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(W*.5,H*.56,120+i*72,Math.PI,Math.PI*2);ctx.stroke()}[1,.76,.5,.23].forEach((n,i)=>{glow(i===3?"#f6c66f":"transparent",i===3?6:0);cir(o.x,o.y,o.r*n,["#264754","#e0ece6","#a36672","#f6c66f"][i],"#10333c")});clearGlow();ctx.strokeStyle="#e5edf9";ctx.lineWidth=3;ctx.beginPath();ctx.arc(W*.13,H*.56,42,-1.2,1.2);ctx.stroke();ctx.beginPath();ctx.moveTo(W*.13+15,H*.56);ctx.lineTo(W*.28,H*.56);ctx.stroke();if(shot){shot.p=Math.min(1,shot.p+dt*2.4);const sx=W*.28,sy=H*.56,x=sx+(shot.tx-sx)*shot.p,y=sy+(shot.ty-sy)*shot.p-Math.sin(shot.p*Math.PI)*42+wind*42*shot.p;ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-34,y);ctx.lineTo(x,y);ctx.stroke();if(shot.p>=1){const d=Math.hypot(x-o.x,y-o.y);if(d<o.r){const pts=Math.max(1,6-Math.floor(d/12));score+=pts;feedback(pts>4?"BULLSEYE +"+pts:"+"+pts,x,y-25,"#ffce8a");report(score);burst(x,y,pts>4?"#ffbd5c":config.accent,14)}shot=null;wind=rand(-1,1)}}ctx.fillStyle="#d5ddeb";ctx.font="700 12px Arial";ctx.textAlign="left";ctx.fillText(`WIND ${wind<0?"←":"→"} ${Math.abs(wind).toFixed(1)}`,20,H-20);ctx.textAlign="right";ctx.fillText(`${Math.max(0,Math.ceil((config.duration||60)-t))} SEC`,W-20,H-20)}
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
      if(typeof CustomEvent==='function')document.dispatchEvent?.(new CustomEvent('gameverse:metrics',{detail:{type:config.type,lives,combo,mistakes,wind,time:Math.floor(t),remaining:Math.max(0,Math.ceil((config.duration||60)-t)),speed:Math.floor((config.type==='runner'?310+t*13:config.id==='bike-racing'?140+t*2:115+t*2))}}));
      ctx.textBaseline="alphabetic";ctx.textAlign="left";
      if(!puzzle){
        rr(20,20,300,42,8,"rgba(8,16,30,.75)","rgba(196,216,240,.18)");ctx.font="600 14px Arial";ctx.fillStyle="#d0ddeb";
        const label={arcade:"SLICE · KEEP THE COMBO",flyer:"SKY HOP · FIND YOUR FLOW",runner:"VECTOR RUN · STAY AHEAD",racing:config.id==='bike-racing'?"VOLT RIDER · NIGHT RIDE":"APEX NEON · CITY CIRCUIT",target:"PULSE ARCHERY · WIND CHECK"}[config.type];
        ctx.fillText(label,32,46);
      }
      if(config.type==='target'){
        const fraction=clamp(1-t/(config.duration||60),0,1);rr(24,H-60,W-48,5,2,"#304957");rr(24,H-60,(W-48)*fraction,5,2,"#9ed9c9");
        ctx.font="600 14px Arial";ctx.fillStyle="#e8eee2";ctx.textAlign="center";ctx.fillText("AIM FOR THE GOLD",W*.76,85);
      }
      if(config.type==='runner'){
        for(let i=0;i<20;i++){ctx.fillStyle="rgba(141,215,223,.3)";ctx.fillRect(((i*70-t*320)%(W+70)+W+70)%(W+70)-70,H*.88,32,2)}
      }
      if(config.type==='racing'){
        ctx.fillStyle="rgba(157,225,235,.15)";ctx.fillRect(25,H-70,100,5);ctx.fillStyle=config.accent;ctx.fillRect(25,H-70,clamp(40+t*1.5,0,100),5);
      }
    }
    function renderScene(dt){
      ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();bg();
      if(config.type==='arcade')fruitGame(dt);if(config.type==='flyer')flyer(dt);if(config.type==='runner')runner(dt);if(config.type==='racing')racing(dt);if(config.type==='target')target(dt);if(config.type==='grid')drawGrid();if(config.type==='sudoku')drawGrid(true);
      if(config.type!=='arcade')particles(dt);sceneHUD();
      notices.forEach(o=>{o.life-=dt;o.y-=dt*28;ctx.globalAlpha=clamp(o.life*2,0,1);ctx.font='800 22px Arial';ctx.textAlign='center';ctx.fillStyle=o.c;ctx.strokeStyle='#0c1422';ctx.lineWidth=4;ctx.strokeText(o.label,o.x,o.y);ctx.fillText(o.label,o.x,o.y)});notices=notices.filter(o=>o.life>0);ctx.globalAlpha=1;ctx.restore();
    }
    function loop(now){if(!run)return;const dt=clamp((now-last)/1000,0,.033);last=Math.max(last,now);t+=dt;frame++;renderScene(dt);if(config.type==='target'&&t>=(config.duration||60))stop('Range complete');if(run)schedule()}
    function preview(){resize();reset();renderScene(0);if(config.type==='arcade')for(let i=0;i<5;i++)fruit({x:W*(.22+i*.14),y:H*.55+Math.sin(i)*45,r:34,rot:(i-2)*.18,e:['🍉','🍊','🥝','🍓','🍍'][i],bomb:false});}
    const point=e=>{const r=canvas.getBoundingClientRect(),p=e.touches?.[0]||e;return{x:((p.clientX-r.left)*canvas.clientWidth/r.width-view.x)/view.scale,y:((p.clientY-r.top)*canvas.clientHeight/r.height-view.y)/view.scale}};
    function slice(p){const prev=trail.at(-1)||p,dx=p.x-prev.x,dy=p.y-prev.y;trail.push(p);items.forEach(o=>{const u=clamp(((o.x-prev.x)*dx+(o.y-prev.y)*dy)/(dx*dx+dy*dy||1),0,1);if(config.type!=="arcade"||o.hit||Math.hypot(prev.x+u*dx-o.x,prev.y+u*dy-o.y)>o.r+15)return;o.hit=true;if(o.bomb){burst(o.x,o.y,"#ff365f",35);if(t>immuneUntil)stop("Bomb sliced")}else{combo++;const gained=10+Math.max(0,combo-1)*2;score+=gained;feedback("+"+gained,o.x,o.y-20);burst(o.x,o.y,o.c,22);report(score)}});items=items.filter(o=>!o.hit)}
    function setSudoku(v){if(selected<0||fixed.has(selected))return;if(sudokuSolution[selected]!==v){announce("wrong");mistakes++;burst((selected%9+.5)*gridMetrics(true).cell+gridMetrics(true).left,(Math.floor(selected/9)+.5)*gridMetrics(true).cell+gridMetrics(true).top,"#ff4f7b",10);if(mistakes>=3)stop("Three mistakes");return}board[selected]=v;announce("score");score=board.filter(Boolean).length-fixed.size;report(score);if(board.every(Boolean))stop("Puzzle complete")}
    function act(e){if(!run)return;e.preventDefault();const p=point(e);if(p.x<0||p.x>W||p.y<0||p.y>H)return;if(config.type==="arcade")slice(p);if(config.type==="flyer")player.vy=-340;if(config.type==="runner"&&player.vy===0)player.vy=-545;if(config.type==="racing")player.steer=clamp((p.x-W/2)/(W*.4),-.9,.9);if(config.type==="target"&&!shot)shot={tx:p.x,ty:p.y,p:0};if(config.type==="grid"){const g=gridMetrics(),c=Math.floor((p.x-g.left)/g.cell),r=Math.floor((p.y-g.top)/g.cell),i=r*3+c;if(c>=0&&c<3&&r>=0&&r<3&&!board[i]){board[i]="X";score++;report(score);const L=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]],win=b=>L.some(a=>b[a[0]]&&a.every(j=>b[j]===b[a[0]]));if(win(board))return stop("You win");const open=board.map((v,j)=>v?null:j).filter(v=>v!==null);if(open.length){const cpu=open.find(j=>{const b=[...board];b[j]="O";return win(b)})??open.find(j=>{const b=[...board];b[j]="X";return win(b)})??(open.includes(4)?4:pick(open));board[cpu]="O";if(win(board))stop("CPU wins");else if(board.every(Boolean))stop("Draw")}else stop("Draw")}}if(config.type==="sudoku"){const g=gridMetrics(true),c=Math.floor((p.x-g.left)/g.cell),r=Math.floor((p.y-g.top)/g.cell);if(c>=0&&c<9&&r>=0&&r<9)selected=r*9+c;const pad=numberPad(g),column=Math.floor((p.x-pad.left)/pad.bw),row=Math.floor((p.y-pad.top)/48);if(!config.externalControls&&column>=0&&column<pad.columns&&row>=0&&row<pad.rows&&selected>=0){const v=row*pad.columns+column+1;if(v<=9)setSudoku(v)}}}
    const key=e=>{if(document.querySelector("dialog[open]")||/INPUT|TEXTAREA|BUTTON|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;keys[e.key]=true;if(!run)return;
      if(puzzle&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();const n=config.type==='sudoku'?9:3;selected=clamp((selected<0?0:selected)+({ArrowUp:-n,ArrowDown:n,ArrowLeft:-1,ArrowRight:1}[e.key]),0,n*n-1);return;
      }
      if(config.type==='grid'&&['Enter',' '].includes(e.key)){
        e.preventDefault();selected=Math.max(0,selected);const g=gridMetrics(),x=g.left+(selected%3+.5)*g.cell,y=g.top+(Math.floor(selected/3)+.5)*g.cell,r=canvas.getBoundingClientRect();
        act({preventDefault(){},clientX:r.left+(view.x+x*view.scale)*r.width/canvas.clientWidth,clientY:r.top+(view.y+y*view.scale)*r.height/canvas.clientHeight});return;
      }if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();if(config.type==="flyer"&&e.code==="Space"){e.preventDefault();player.vy=-340}if(config.type==="runner"&&["Space","ArrowUp"].includes(e.code)&&player.vy===0){e.preventDefault();player.vy=-545}if(config.type==="sudoku"&&/^[1-9]$/.test(e.key))setSudoku(Number(e.key));if(config.type==="sudoku"&&e.key.toLowerCase()==="h"&&selected>=0)setSudoku(sudokuSolution[selected])};
    listen(canvas,"pointerdown",e=>{if(!run)return;if(config.type==="arcade")trail=[];canvas.focus({preventScroll:true});down=true;try{canvas.setPointerCapture?.(e.pointerId)}catch{}act(e)});
    listen(canvas,"pointermove",e=>{if(!run||!down)return;const p=point(e);if(p.x<0||p.x>W||p.y<0||p.y>H)return;if(config.type==="arcade")slice(p);if(config.type==="racing")player.steer=clamp((p.x-W/2)/(W*.4),-.9,.9)});
    for(const event of ["pointerup","pointercancel","lostpointercapture"])listen(canvas,event,()=>down=false);
    listen(window,"keydown",key);listen(window,"keyup",e=>keys[e.key]=false);
    listen(window,"blur",()=>{down=false;keys={}});
    listen(window,"resize",resize);listen(document,"fullscreenchange",resize);
    if(window.visualViewport)listen(window.visualViewport,"resize",resize);
    // Re-arm when the browser moves between displays with different pixel densities.
    let density;
    const watchDensity=()=>{density?.removeEventListener?.("change",densityChanged);density=window.matchMedia?.(`(resolution: ${window.devicePixelRatio||1}dppx)`);density?.addEventListener?.("change",densityChanged,{once:true})};
    const densityChanged=()=>{resize();watchDensity()};watchDensity();
    if(typeof ResizeObserver!=="undefined"){observer=new ResizeObserver(resize);observer.observe(canvas)}
    resize();
    return{start,stop,pause,resume,revive,resize,preview,
      input(action,pressed=true){if(!run)return;if(action==="jump"&&pressed){if(config.type==="flyer")player.vy=-340;if(config.type==="runner"&&player.vy===0)player.vy=-545}if(action==="duck")keys.ArrowDown=pressed;if(action==="left")keys.ArrowLeft=pressed;if(action==="right")keys.ArrowRight=pressed;if(config.type==="sudoku"&&pressed&&/^[1-9]$/.test(action))setSudoku(Number(action));if(config.type==="sudoku"&&action==="hint"&&pressed&&selected>=0)setSudoku(sudokuSolution[selected])},
      destroy(){run=false;cancelAnimationFrame(raf);observer?.disconnect();density?.removeEventListener?.("change",densityChanged);removers.forEach(remove=>remove())}
    };

  }
  return{register,create};
})();

GameVerseEngine.register({id:"fruit-slice",type:"arcade",accent:"#ff4fa3",colors:["#ff4fa3","#76f7c7","#ffbd5c","#8b7cff"],controls:"Swipe across fruit to build combos. Avoid bombs—three missed fruits end the run."});

GameVerseEngine.register({id:"sky-hop",type:"flyer",accent:"#59dcff",controls:"Tap, click or press Space to flap. Thread each tower gap as speed and difficulty rise."});

GameVerseEngine.register({id:"sudoku",type:"sudoku",accent:"#8a7dff",controls:"Tap a square or use Arrow keys, then choose a number below or type it. Three mistakes end the puzzle; press H for a hint."});

GameVerseEngine.register({id:"tic-tac-toe",type:"grid",accent:"#f35dcc",controls:"Choose an empty square, or use Arrow keys and Enter. You are X; the adaptive GameVerse CPU plays O."});

GameVerseEngine.register({id:"archery",type:"target",duration:60,accent:"#ffb84d",controls:"Tap or click to release an arrow. Read the wind and aim for the illuminated center rings."});

GameVerseEngine.register({id:"vector-run",type:"runner",accent:"#71f6d2",controls:"Tap, click, Space or Up to jump. Hold Down to duck beneath drones as the speed increases."});

GameVerseEngine.register({id:"bike-racing",type:"racing",accent:"#4ce4ef",controls:"Drag across the road or use Left and Right arrows to lean, steer and pass traffic."});

GameVerseEngine.register({id:"car-racing",type:"racing",accent:"#dc5cff",controls:"Drag to steer or use Left and Right arrows. Follow the changing road and avoid rival cars."});

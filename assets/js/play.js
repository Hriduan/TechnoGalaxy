// A tiny controller around the engine: loading, pause, ad breaks and score persistence.
(async () => {
  const games=window.GAMEVERSE_GAMES||[];
  const id=window.GAMEVERSE_GAME_ID||new URLSearchParams(location.search).get('id')||games[0]?.id;
  const game=games.find(g=>g.id===id);
  const q=s=>document.querySelector(s);
  const canvas=q('[data-game-canvas]'),overlay=q('[data-game-overlay]'),start=q('[data-start]'),revive=q('[data-revive]'),pause=q('[data-pause]');
  const status=t=>q('[data-play-status]').textContent=t;
  if(!game){q('.game-stage').classList.remove('game-await-ready');q('[data-overlay-title]').textContent='Game not found';status('Return to the library to choose a game.');return;}
  document.title=`Play ${game.name} — GameVerse`;
  q('[data-play-title]').textContent=game.name;q('[data-game-info]').href=game.url;
  GameVerseStorage.setItem('gameverse-recent',game.id);
  let best=Number(GameVerseStorage.getItem('gameverse-best-'+game.id))||0;
  q('[data-best]').textContent=best;
  let engine,state='loading',runStarted=0,runSeconds=0,revived=false,busy=false,countedRound=false;
  function message(title,copy){q('[data-overlay-title]').textContent=title;q('[data-overlay-copy]').textContent=copy;overlay.classList.remove('hidden');}
  async function loadModule(){return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=new URL(game.module,GameVerseRoot);script.onload=resolve;script.onerror=()=>reject(Error('Game files could not load. Check your connection and reload.'));document.body.append(script);});}
  try {
    // No artificial delay. Disabled/no-consent/blocked networks bypass the request.
    await GameVerseAds.preroll();
    q('.game-stage').classList.remove('game-await-ready');
    await loadModule();
    const config=window.GameVerseGames[game.id];if(!config)throw Error('Game module did not register its ID.');
    q('[data-controls]').textContent=config.controls;
    engine=GameVerseEngine.create(config,canvas,(score,result)=>{
      q('[data-score]').textContent=score;
      best=Math.max(best,Number(GameVerseStorage.getItem('gameverse-best-'+game.id))||0);q('[data-best]').textContent=best;
      if(score>best){best=score;q('[data-best]').textContent=best;GameVerseStorage.setItem('gameverse-best-'+game.id,best);}
      if(!result)return;
      state='over';pause.disabled=true;runSeconds+=(performance.now()-runStarted)/1000;if(!countedRound){GameVerseAds.completeRun();countedRound=true;}
      message(result,`Score: ${score}. Your best: ${best}.`);start.textContent='Play again';start.disabled=false;
      revive.hidden=!game.rewardedRevive||revived||!GameVerseAds.isEnabled();revive.disabled=false;
      q('[data-ad-note]').textContent=revive.hidden?'':'Optional: a completed ad gives one revive with your score intact. No ad? You can still restart for free.';
      status('Run complete');
    });
    state='ready';start.textContent='Start game';start.disabled=false;message('Ready?', 'One tap to start. No login required.');status('Ready to play');
    // Banners are off by default; only game pages can mount a separately approved unit.
    GameVerseAds.mountBanner(q('[data-banner]'));
  }catch(e){q('.game-stage').classList.remove('game-await-ready');message('Unable to load this game',e.message);status('Game unavailable');return;}
  function launch(){state='playing';runSeconds=0;revived=false;countedRound=false;runStarted=performance.now();overlay.classList.add('hidden');revive.hidden=true;pause.disabled=false;engine.start();canvas.focus({preventScroll:true});status('Playing');}
  start.addEventListener('click',async()=>{
    if(busy)return;
    if(state==='paused'){engine.resume();state='playing';runStarted=performance.now();overlay.classList.add('hidden');pause.disabled=false;status('Playing');return;}
    busy=true;start.disabled=true;revive.disabled=true;
    if(state==='over'){status('Preparing next run');await GameVerseAds.betweenRuns(runSeconds);}
    launch();busy=false;start.disabled=false;
  });
  revive.addEventListener('click',async()=>{
    if(busy||state!=='over'||revived)return;
    busy=true;revive.disabled=true;start.disabled=true;let earned=false;
    status('Checking optional revive ad');
    await GameVerseAds.offerRevive(showAd=>showAd(),()=>{earned=true;});
    if(earned){revived=true;state='playing';overlay.classList.add('hidden');engine.revive();runStarted=performance.now();pause.disabled=false;status('Revived · score kept');}
    else{q('[data-ad-note]').textContent='No completed ad, so no revive was used. Play again whenever you like.';status('Ready for a new run');}
    start.disabled=false;revive.disabled=false;busy=false;
  });
  function pauseRun(){if(state!=='playing')return;runSeconds+=(performance.now()-runStarted)/1000;engine.pause();state='paused';pause.disabled=true;message('Paused','Your run is safe. Resume when you’re ready.');start.textContent='Resume';start.disabled=false;revive.hidden=true;q('[data-ad-note]').textContent='';status('Paused');}
  pause.addEventListener('click',pauseRun);
  document.addEventListener('gameverse:settings-open',pauseRun);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseRun();});
  addEventListener('keydown',e=>{if(e.key==='Escape')pauseRun();});
  document.addEventListener('gameverse:ad-start',()=>{engine.pause();document.body.classList.add('ad-playing');});
  document.addEventListener('gameverse:ad-end',()=>document.body.classList.remove('ad-playing'));
  q('[data-fullscreen]').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await q('.game-stage').requestFullscreen();}catch{status('Full screen is unavailable in this browser.');}});
})();

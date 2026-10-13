// Game startup and every free restart are independent of advertising.
(async () => {
  const root = window.GameVerseRoot || new URL('../../', document.currentScript.src);
  const store = window.GameVerseStorage || {getItem: () => null, setItem() {}};
  const games = window.GAMEVERSE_GAMES || [];
  const id = window.GAMEVERSE_GAME_ID || new URLSearchParams(location.search).get('id') || games[0]?.id;
  const game = games.find(item => item.id === id);
  const q = selector => document.querySelector(selector);
  const canvas = q('[data-game-canvas]'), overlay = q('[data-game-overlay]');
  const start = q('[data-start]'), revive = q('[data-revive]'), pause = q('[data-pause]');
  const repeat = q('[data-repeat]'), recovery = q('[data-recover]');
  let engine, state = 'loading', best = 0, revived = false, rewardPending = false;
  let adActive = false, needsFreshPage = false, repeatTimer = null, generation = 0;
  const status = text => { q('[data-play-status]').textContent = text; };
  document.addEventListener('gameverse:metrics',event=>{const m=event.detail;const text=m.type==='arcade'?`${m.lives} lives · ${Math.max(1,m.combo)}× combo · ${m.frenzy?('Frenzy '+m.frenzy+'s'):('charge '+m.charge+'/12')}`:m.type==='sudoku'?`${m.mistakes}/3 mistakes`:m.type==='target'?`${m.remaining}s · wind ${m.wind<0?"←":"→"}${Math.abs(m.wind).toFixed(1)}`:m.type==='racing'?`${m.lives} lives · ${m.speed} km/h · nitro ${Math.round(m.boost*100)}%`:m.type==='runner'?`${2-m.jumps}/2 air jumps · ${m.speed} speed`:m.type==='flyer'?`${m.time}s in flight`:m.type==='breaker'?`${m.lives} balls · wave ${m.level}`:m.type==='shooter'?`${m.lives} hull lives`:m.type==='pinball'?`${m.lives} balls · ${m.pinMultiplier}× multiplier`:m.type==='match3'?`${m.gemMoves} moves · ${m.gemHints} hints · goal 1800`:m.type==='glide'?`${m.lives} hull lives · ${m.glideChain} gate chain · ${m.dashReady?('dash '+m.dashReady+'s'):'dash ready'}`:m.type==='hockey'?`You ${m.youGoals} : ${m.cpuGoals} rival · ${Math.max(0,90-m.time)}s`:m.type==='gravity'?`${m.lives} energy lives · gravity ${m.flip>0?'↓':'↑'}`:m.type==='memory'?`${m.pairs}/8 pairs · ${m.moves} moves · ${Math.max(0,90-m.time)}s`:'You are X';const node=q('[data-run-metric]');if(node&&node.textContent!==text)node.textContent=text;const effects=q('[data-power-effects]');if(effects){const summary=m.effects?.length?m.effects.map(x=>`${x.name} ${x.remaining}s`).join(' · '):'No active power-ups — catch falling capsules';if(effects.textContent!==summary)effects.textContent=summary;}});
  const message = (title, copy) => {
    q('[data-overlay-title]').textContent = title;
    q('[data-overlay-copy]').textContent = copy;
    overlay.classList.remove('hidden');
  };
  const ads = () => window.GameVerseAds;
  const clearRepeat = () => { clearTimeout(repeatTimer); repeatTimer = null; };
  function adFreeURL(autoplay = false) {
    const url = new URL(location.href); url.searchParams.set('ads-off', '1');
    if (autoplay) url.searchParams.set('play-now', '1');
    return url.href;
  }
  function freshPlay() { location.replace(adFreeURL(true)); }
  if (recovery) recovery.href = new URL('repair.html?return=' + encodeURIComponent(location.href), root);
  q('.game-stage').classList.remove('game-await-ready');
  if (!game) {
    message('Game not found', 'Choose a game from the library.');
    start.textContent = 'Open library'; start.disabled = false;
    start.onclick = () => location.assign(new URL('games.html', root));
    return;
  }
  document.title = `Play ${game.name} — GameVerse`;
  q('[data-play-title]').textContent = game.name;
  document.documentElement.style.setProperty('--game-accent',game.accent);
  for(const img of document.querySelectorAll('[data-play-icon],[data-overlay-icon]')){img.src=new URL(game.icon,root);img.dataset.gameId=game.id;}
  q('[data-game-info]').href = new URL(game.url, root);
  store.setItem('gameverse-recent', game.id);
  best = Number(store.getItem('gameverse-best-' + game.id)) || 0;
  q('[data-best]').textContent = best;
  if (repeat) repeat.checked = store.getItem('gameverse-auto-repeat') === 'true';
  message('Preparing your game', 'Loading game files—not waiting for ads.');
  async function loadModule() {
    if(window.GameVerseGames?.[game.id]&&window.GameVerseEngine?.create)return;
    const requests=[];
    async function download(path){
      const url=new URL(path,root);url.searchParams.set('gv-network','1');url.searchParams.set('v',window.GAMEVERSE_BUILD||Date.now());requests.push(url.href);
      await new Promise((resolve,reject)=>{
        const script=document.createElement('script');let done=false;
        const finish=error=>{if(done)return;done=true;clearTimeout(timer);if(error){script.remove();reject(error)}else resolve()};
        const timer=setTimeout(()=>finish(Error('Timed out')),6000);script.src=url;
        script.onload=()=>finish();script.onerror=()=>finish(Error('Missing file'));document.head.append(script);
      });
    }
    try{
      const current=document.querySelector('script[src*="game-bundle.js"]')?.src;
      await download(current||'assets/js/game-bundle.js');
    }catch{
      // Source-mode fallback also works when only the bundled file is missing.
      if(!window.GameVerseEngine?.create)await download('assets/js/games/engine.js');
      if(!window.GameVerseGames?.[game.id])await download(game.module);
    }
    if(!window.GameVerseEngine?.create||!window.GameVerseGames?.[game.id])throw Error('Game registration is missing.');
    window.GameVerseLoadDiagnostics={build:window.GAMEVERSE_BUILD,root:root.href,requests};
  }
  function freeControls() {
    start.disabled = adActive;
    pause.disabled = state !== 'playing';
    if (revive) { revive.disabled = rewardPending || adActive; revive.hidden = !game.rewardedRevive || revived || !ads()?.isEnabled?.(); }
  }
  function report(score, result) {
    if(q('[data-score]').textContent!==String(score))q('[data-score]').textContent=score;
    best = Math.max(best, Number(store.getItem('gameverse-best-' + game.id)) || 0);
    if (score > best) { best = score; store.setItem('gameverse-best-' + game.id, best); }
    q('[data-best]').textContent = best;
    if (!result) return;
    state = 'over';
    message(result, `Score: ${score}. Your best: ${best}. Restart as often as you like.`);
    start.textContent = 'Play again'; freeControls(); status('Ready for another run');
    q('[data-ad-note]').textContent = revive?.hidden ? 'Free restarts. No ad required.' : 'Revive is optional. Play again is always free.';
    clearRepeat();
    if (repeat?.checked && !document.hidden && !document.querySelector('dialog[open]')) {
      revive.hidden = true;
      status('Next run in a moment · turn off Repeat runs to stop');
      repeatTimer = setTimeout(() => { if (state === 'over' && !document.hidden && repeat.checked) launch(); }, 900);
    }
  }
  function launch() {
    clearRepeat();
    if (!engine || adActive) return;
    if (rewardPending || needsFreshPage) return freshPlay();
    generation++;
    try {
      revived = false; state = 'playing';
      engine.start(); window.GameVersePlayStats?.recordRun(game.id); overlay.classList.add('hidden'); revive.hidden = true;
      start.disabled = false; pause.disabled = false;
      canvas.focus({preventScroll: true}); status('Playing');
    } catch (error) {
      state = 'error'; engine.pause?.();
      message('Let’s retry that run', error.message || 'Reload or refresh the game files.');
      start.textContent = 'Try again'; start.disabled = false; pause.disabled = true;
    }
  }
  function pauseRun() {
    clearRepeat();
    if (state !== 'playing') return;
    engine.pause(); state = 'paused';
    message('Paused', 'Your run is safe. Resume when you’re ready.');
    start.textContent = 'Resume'; start.disabled = false; pause.disabled = true; revive.hidden = true;
    q('[data-ad-note]').textContent = ''; status('Paused');
  }
  start.addEventListener('click', () => {
    if (adActive) return;
    if (state === 'error' && !engine) return location.reload();
    if (state === 'paused') {
      try { engine.resume(); state = 'playing'; overlay.classList.add('hidden'); pause.disabled = false; status('Playing'); }
      catch { freshPlay(); }
      return;
    }
    if (state !== 'loading') launch();
  });
  pause.addEventListener('click', pauseRun);
  repeat?.addEventListener('change', () => {
    store.setItem('gameverse-auto-repeat', repeat.checked);
    clearRepeat();
    if (!repeat.checked && state === 'over') status('Ready for another run');
  });
  document.addEventListener('gameverse:settings-open', pauseRun);
  addEventListener('blur', pauseRun);
  addEventListener('pagehide', event => {if(event.persisted)pauseRun();else engine?.destroy?.();});
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseRun(); });
  addEventListener('keydown', event => { if (event.key === 'Escape') pauseRun(); });
  document.addEventListener('gameverse:ad-start', () => {
    clearRepeat(); adActive = true; engine?.pause(); start.disabled = true; pause.disabled = true;
    document.body.classList.add('ad-playing'); status('Optional ad · game paused');
  });
  document.addEventListener('gameverse:ad-end', () => {
    adActive = false; document.body.classList.remove('ad-playing'); freeControls();
  });
  document.addEventListener('gameverse:ad-recovery', event => {
    needsFreshPage = true;
    q('[data-ad-note]').textContent = 'The ad service stopped responding. Continue ad-free without earning a revive.';
    if (!event.detail?.active) { adActive = false; freeControls(); status('Play again is available · ads bypassed'); }
    if (recovery) recovery.hidden = false;
  });
  revive?.addEventListener('click', async () => {
    if (state !== 'over' || rewardPending || revived || !ads()?.isEnabled?.()) return;
    clearRepeat(); rewardPending = true; revive.disabled = true;
    const token = generation; let earned = false;
    status('Checking optional revive · free restart stays available');
    try {
      await ads().offerRevive(show => show(), () => { earned = true; });
      if (earned && generation === token && state === 'over') {
        revived = true; engine.revive(); state = 'playing'; overlay.classList.add('hidden');
        status('Revived · score kept');
      } else if (state === 'over') {
        q('[data-ad-note]').textContent = 'No completed ad. Restart for free—your best score is saved.';
        status('Ready for another run');
      }
    } catch { needsFreshPage = true; }
    finally { rewardPending = false; freeControls(); if (state === 'playing') revive.hidden = true; }
  });
  q('[data-fullscreen]')?.addEventListener('click', async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await q('.game-stage').requestFullscreen(); }
    catch { status('Full screen is unavailable in this browser.'); }
  });
  try {
    await loadModule();
    const config = window.GameVerseGames?.[game.id];
    if (!config || !window.GameVerseEngine?.create) throw Error('The game engine is unavailable. Refresh the game files to get a complete version.');
    config.externalControls=true;
    q('[data-controls]').textContent = config.controls;
    q('.game-stage').dataset.gameType = config.type;
    if(config.type==='hockey'){const label=document.createElement('label');label.className='challenge-picker';label.textContent='Rival difficulty ';const select=document.createElement('select');select.setAttribute('aria-label','Nova Rally rival difficulty');select.innerHTML='<option value="relaxed">Relaxed</option><option value="normal" selected>Normal</option><option value="expert">Expert</option>';select.addEventListener('change',()=>{config.challenge=select.value;});label.append(select);q('.game-toolbar').append(label);}

    const controls = q('[data-touch-controls]');
    const actions = config.type === 'runner' ? [['jump','Jump / double'],['duck','Hold to duck']] : config.type === 'flyer' ? [['jump','Flap']] : config.type === 'racing' ? [['left','◀ Left'],['right','Right ▶'],['brake','Brake'],['boost','Nitro']] : config.type === 'target' ? [['shoot','Fire arrow']] : config.type === 'breaker' ? [['left','◀ Left'],['launch','Launch'],['right','Right ▶']] : config.type === 'shooter' ? [['left','◀'],['up','▲'],['down','▼'],['right','▶']] : config.type === 'pinball' ? [['left','Left flipper'],['launch','Launch'],['right','Right flipper']] : config.type === 'match3' ? [['left','◀'],['up','▲'],['select','Select'],['down','▼'],['right','▶'],['hint','Hint']] : config.type === 'glide' ? [['left','◀ Left'],['dash','Shield dash'],['right','Right ▶']] : config.type === 'hockey' ? [['left','◀'],['up','▲'],['smash','Smash'],['down','▼'],['right','▶']] : config.type === 'gravity' ? [['flip','Flip gravity']] : config.type === 'memory' ? [['left','◀'],['up','▲'],['reveal','Reveal'],['down','▼'],['right','▶']] : config.type === 'sudoku' ? [...Array.from({length:9},(_,i)=>[String(i+1),String(i+1)]),['hint','Hint']] : [];
    controls.hidden = !actions.length;
    controls.classList.toggle('number-controls', config.type === 'sudoku');
    for (const [action,label] of actions) {
      const button = document.createElement('button');button.type='button';button.className='game-control';button.textContent=label;button.setAttribute('aria-label',['shooter','memory','hockey'].includes(config.type)?({left:'Move left',right:'Move right',up:'Move up',down:'Move down'}[action]||label):label);button.dataset.action=action;
      const hold = !['memory','match3'].includes(config.type)&&['left','right','up','down','duck','brake','boost'].includes(action);
      // Scoped to gameplay only: ordinary page text and links keep their native menus.
      for(const name of ['contextmenu','selectstart','dragstart'])button.addEventListener(name,event=>event.preventDefault());
      if (hold) {
        const heldPointers=new Set();let keyHeld=false;const apply=()=>engine?.input(action,keyHeld||heldPointers.size>0);
        button.addEventListener('pointerdown',event=>{event.preventDefault();heldPointers.add(event.pointerId);try{button.setPointerCapture(event.pointerId)}catch{}apply();});
        for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,event=>{heldPointers.delete(event.pointerId);apply();});
        button.addEventListener('keydown',event=>{if([' ','Enter'].includes(event.key)){event.preventDefault();keyHeld=true;apply();}});
        button.addEventListener('keyup',event=>{if([' ','Enter'].includes(event.key)){event.preventDefault();keyHeld=false;apply();}});
        const release=()=>{keyHeld=false;heldPointers.clear();apply();};button.addEventListener('blur',release);window.addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});
      } else {
        button.addEventListener('pointerdown',event=>{event.preventDefault();try{button.setPointerCapture(event.pointerId)}catch{}engine?.input(action);});
        // Keyboard/assistive clicks (detail=0) stay operable, without double-firing pointer clicks.
        button.addEventListener('click',event=>{if(event.detail===0)engine?.input(action);});
      }
      controls.append(button);
    }
    if(['breaker','shooter'].includes(config.type)){const effects=document.createElement('p');effects.className='power-effects';effects.dataset.powerEffects='';effects.textContent='No active power-ups — catch falling capsules';q('.game-hud').append(effects);const guide=document.createElement('p');guide.className='power-guide';guide.textContent=config.type==='breaker'?'RANDOM DROPS · W wide paddle (12s) · S slow ball (10s) · P pierce (10s) · L lasers (12s) · + extra life. Catch capsules with the paddle.':'RANDOM DROPS · T triple-shot (12s) · R rapid-fire (10s) · S one-hit shield (12s) · B movement/projectile boost (12s) · + hull repair. Fly into capsules to collect.';q('.controls-panel').append(guide);}
    engine = window.GameVerseEngine.create(config, canvas, report);
    await engine.ready;
    engine.preview?.();
    state = 'ready'; start.textContent = 'Start game'; start.disabled = false;
    message(game.name, config.controls);
    status('Ready to play');
    document.dispatchEvent(new Event('gameverse:player-ready'));
    // Optional banners initialize independently; errors cannot reject game initialization.
    const initBanner = () => { try { Promise.resolve(ads()?.mountBanner?.(q('[data-banner]'))).catch(() => {}); } catch {} };
    document.addEventListener('gameverse:ad-consent', freeControls);
    document.addEventListener('gameverse:ads-updated', freeControls);
    if (document.readyState === 'complete') initBanner();
    else addEventListener('load', initBanner, {once: true});
    if (new URLSearchParams(location.search).get('play-now') === '1') launch();
  } catch (error) {
    state = 'error';
    message('Let’s get this game running', 'The game files are missing or outdated. Retry, or use Repair loading to refresh this website’s cache without removing your saved scores.');
    window.GameVerseLoadDiagnostics={build:window.GAMEVERSE_BUILD,root:root.href,error:error.message};
    start.textContent = 'Retry loading'; start.disabled = false;
    if (recovery) recovery.hidden = false;
    status('Loading issue · build '+(window.GAMEVERSE_BUILD||'source').slice(0,8));
    if(revive)revive.hidden=true;
  }
})();

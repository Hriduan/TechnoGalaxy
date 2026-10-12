// Gameplay never waits for this adapter. Automatic fullscreen placements are retired.
// Approved rewarded ads are opt-in; the publisher must connect its required CMP.
window.GameVerseAds = (() => {
  const config = window.GAMEVERSE_CONFIG?.ads || {};
  const query = new URLSearchParams(location.search);
  let consent = false, ready = false, loading = null, h5Ready = null, request = null, failed = false;
  let bypass = query.get('ads-off') === '1';
  try {
    if (bypass) sessionStorage.setItem('gv-ad-free-session', 'true');
    bypass ||= sessionStorage.getItem('gv-ad-free-session') === 'true';
  } catch {}
  function allowed() {
    return !bypass && !failed && config.enabled === true && consent && navigator.onLine !== false &&
      /^ca-pub-\d{16}$/.test(config.client || '') &&
      window.GameVerseStorage?.getItem('gameverse-ads-disabled') !== 'true';
  }
  function signal(name, detail = {}) { document.dispatchEvent(new CustomEvent(name, {detail})); }
  function load() {
    if (!allowed()) return Promise.resolve(false);
    if (ready) return Promise.resolve(true);
    if (loading) return loading;
    loading = new Promise(resolve => {
      window.adsbygoogle ||= [];
      const enqueue = value => window.adsbygoogle.push(value);
      // Keep an existing network integration instead of overwriting its real functions.
      if (typeof window.adBreak !== 'function') window.adBreak = enqueue;
      if (typeof window.adConfig !== 'function') window.adConfig = enqueue;
      let settled = false;
      const script = document.createElement('script');
      script.async = true; script.crossOrigin = 'anonymous';
      script.dataset.adClient = config.client;
      script.dataset.adFrequencyHint = '120s';
      if (config.testMode) script.dataset.adbreakTest = 'on';
      script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(config.client);
      const finish = ok => {
        if (settled) return;
        settled = true; clearTimeout(timer); ready = ok;
        if (!ok) { failed = true; script.remove(); }
        resolve(ok);
      };
      const timer = setTimeout(() => finish(false), 2500);
      // Display units only need the downloaded SDK; H5 readiness is checked
      // separately for a player-requested revive.
      script.onload = () => finish(allowed());
      script.onerror = () => finish(false);
      document.head.append(script);
    });
    return loading;
  }
  async function rewardReady() {
    if (!await load() || !allowed()) return false;
    if (h5Ready) return h5Ready;
    h5Ready = new Promise(resolve => {
      let settled = false;
      const finish = ok => { if (settled) return; settled = true; clearTimeout(timer); resolve(ok); };
      const timer = setTimeout(() => finish(false), 2500);
      try { window.adConfig({preloadAdBreaks: 'on', sound: 'off', onReady: () => finish(allowed())}); }
      catch { finish(false); }
    });
    return h5Ready;
  }
  function offerRevive(offer, reward) {
    if (request || config.rewardedEnabled !== true) return Promise.resolve(false);
    return (async () => {
      if (!await rewardReady() || !allowed() || request) return false;
      return new Promise(resolve => {
        const current = {started: false, earned: false, finished: false, timer: null};
        request = current;
        const live = () => request === current && !current.finished;
        const finish = value => {
          if (!live()) return;
          current.finished = true; clearTimeout(current.timer); request = null;
          if (current.started) signal('gameverse:ad-end');
          resolve(value);
        };
        const timeout = () => {
          if (!live()) return;
          failed = true;
          if (!current.started) {
            // A malformed SDK might call back late. Request a fresh, ad-free document
            // before resuming, rather than risking a late ad over a new run.
            signal('gameverse:ad-recovery', {active: false});
            finish(false);
          } else {
            // Never run the game behind an ad or invent a reward after a timer.
            signal('gameverse:ad-recovery', {active: true});
          }
        };
        current.timer = setTimeout(timeout, 2500);
        try {
          window.adBreak({
            type: 'reward', name: 'optional_revive',
            beforeReward(showAd) { if (live() && allowed()) offer(showAd); },
            beforeAd() {
              if (!live()) return;
              current.started = true;
              clearTimeout(current.timer); current.timer = setTimeout(timeout, 90000);
              signal('gameverse:ad-start');
            },
            adViewed() { if (live() && current.started) current.earned = true; },
            adDismissed() { if (live()) current.earned = false; },
            afterAd() {
              // Some providers omit adBreakDone. afterAd is enough to unlock play,
              // but only a prior adViewed callback can earn the reward.
              if (!live()) return;
              if (current.earned) { try { reward(); } catch {} }
              finish(current.earned);
            },
            adBreakDone() {
              if (!live()) return;
              if (current.earned) { try { reward(); } catch {} }
              finish(current.earned);
            }
          });
        } catch { failed = true; signal('gameverse:ad-recovery', {active: false}); finish(false); }
      });
    })().catch(() => false);
  }
  document.addEventListener('gameverse:ad-consent', event => { consent = event.detail?.allowed === true; });
  return {
    setConsent(value) { consent = value === true; },
    // Kept for compatibility with older integrations; neither can gate play now.
    preroll: () => Promise.resolve(false),
    betweenRuns: () => Promise.resolve(false),
    completeRun() {},
    isEnabled: () => allowed() && config.rewardedEnabled === true,
    isBusy: () => !!request,
    isActive: () => request?.started === true,
    offerRevive,
    async mountBanner(element) {
      if (!element || config.banner?.enabled !== true || !/^\d+$/.test(config.banner.slot || '') || !await load()) return;
      const slot = document.createElement('ins'); slot.className = 'adsbygoogle';
      slot.style.display = 'block'; slot.dataset.adClient = config.client;
      slot.dataset.adSlot = config.banner.slot; slot.dataset.adFormat = 'horizontal';
      slot.dataset.fullWidthResponsive = 'true';
      element.replaceChildren(slot); element.hidden = false; document.body.classList.add('has-game-banner');
      try { window.adsbygoogle.push({}); }
      catch { element.hidden = true; document.body.classList.remove('has-game-banner'); }
    }
  };
})();

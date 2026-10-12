# Seamless playback hotfix

The previous controller awaited H5 preroll completion before loading a game and awaited an interstitial before restarting. A missing callback could leave the stage hidden or the start button disabled indefinitely. This is a confirmed vulnerable code path, not a claim that the user's live deployment has been inspected.

Fixed:
- Removed ad dependencies from startup and all free restarts.
- No forced fullscreen ads before play or between runs.
- Optional Repeat runs control with a 900 ms transition and cancellation on settings/backgrounding.
- Player controller works even when the optional advertising script fails to load.
- Async display banners cannot reject or block game initialization.
- Separate display-SDK download and H5-readiness checks.
- Rewarded ads require explicit publisher enablement and player opt-in.
- Free restart remains available while a reward request is pending; cancellation switches to a fresh ad-free document to avoid late ads.
- Only confirmed completed ads grant a revive. afterAd also unlocks play when adBreakDone is absent.
- Bounded SDK, readiness, pre-display placement and game-module loading waits.
- Standalone recover.html clears only this app's worker/file cache, preserves local progress and supports ad-free play.
- Visible retry/recovery controls instead of permanently disabled loading buttons.
- Older-canvas roundRect and ResizeObserver fallbacks, with actionable errors if 2D graphics are unavailable.

Retained:
- All 8 games, original covers and dedicated per-game folders.
- C++17 local server, GitHub Pages build, clean URLs, no-login save codes and offline PWA.

Important:
- Ads and H5 rewards ship disabled. Merge your actual approved publisher ID/CMP when updating.
- Unrelated third-party automatic/vignette scripts must be disabled separately for game pages.
- Deploy the full project; use recover.html if an installed PWA still caches the previous version.

Validation completed:
- All 8 games launched; 32 manual free restarts passed in Chromium.
- Blocked/missing ad scripts, unready H5 initialization, no-fill, silent placement timeout, dismissed rewards and missing adBreakDone callback were exercised with mocks.
- An enabled but blocked display banner did not disable game startup.
- Repeat mode restarted exactly once per scheduled transition and stopped scheduling when settings opened.
- A failed game-module request displayed Retry loading and recovered after the request was restored.
- Responsive checks covered 320/390 px phones, tablet, desktop and landscape layouts.
- Offline recovery refused to clear cached games; online recovery preserved a saved best score.
- Visual review covered the game controls, recovery page, loading-error state, support and privacy pages.
- JavaScript syntax, generated links/assets, engine/ad regression suites and C++17 compilation passed.

These are local Chromium/mock-network checks, not verification of the deployed URL, actual publisher account or every native device/browser.

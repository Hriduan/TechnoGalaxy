# GameVerse — no-login, monetization-ready browser arcade

Original games with clean URLs, optional H5 ad hooks, portable local saves and an offline PWA. C++17 remains the local HTTP/API server; JavaScript runs games and the static-site build. HTML/CSS are required browser presentation formats. There are no runtime frameworks or build dependencies.

## Publish on GitHub Pages (automatic updates)

1. Upload this repository's **contents**, including `.github/`, not the containing GameVerse folder.
2. Use a `main` branch. In **Settings → Pages → Source**, choose **GitHub Actions** (not “Deploy from a branch”).
3. Push a change or run **Build and publish GameVerse** from the Actions tab.
4. The workflow discovers game folders, generates pages, validates links, creates an offline cache and publishes only `_site/`. It automatically uses the correct Pages URL, including the repository subpath or configured custom domain.

The root `index.html` remains the entry point. The workflow is necessary for automatic discovery of new folders. A static browser cannot enumerate a GitHub Pages directory. Existing root files also work for branch-based hosting after running the build locally, but that mode does **not** automatically regenerate new games.

Clean routes look like `https://YOUR-NAME.github.io/YOUR-REPO/games/apex-neon-car-racing/` and `.../games/apex-neon-car-racing/play/`. Legacy `detail.html?id=car-racing` and `play.html?id=car-racing` still work; website navigation uses clean links.

## Run locally

From this folder:

```bash
node tools/build-catalog.js
node tools/check-build.js
node tools/test-engine.js
node tools/test-ads.js
g++ -std=c++17 -O2 -pthread src/main.cpp -o gameverse
./gameverse 8080
```

Open `http://localhost:8080`. Node is only needed when building/updating the catalog; there are no npm dependencies. The C++ server serves `_site/` when present. Rebuild after editing source files. CMake is also available. The simple C++ server is for local use, not a hardened public production backend. Do not expose it directly to the internet.

For custom hosting, set `siteUrl` in `site.config.json` or build with `SITE_URL=https://example.com/`. Until then, local pages omit absolute canonical URLs and sitemap entries rather than inventing a production address. GitHub Actions fills them at deployment time.

## Add a game — one folder, no central list

Create:

```
games/my-new-game/
  game.json
  game.js
  images/
    cover.jpg
    card.jpg
```

Copy an existing `game.json`, use a unique `id`, and update these fields:

```json
{
  "id": "my-new-game",
  "name": "My New Game",
  "short": "One-line invitation.",
  "description": "A specific description of the game.",
  "category": "Arcade",
  "players": "1 player",
  "difficulty": "Reflex",
  "accent": "#a855f7",
  "cover": "images/cover.jpg",
  "card": "images/card.jpg",
  "module": "game.js",
  "order": 9,
  "rewardedRevive": false
}
```

Paths are relative to that game folder. `game.js` must register the same ID via `GameVerseEngine.register(...)`. Existing engine modes: `arcade`, `flyer`, `sudoku`, `grid`, `target`, `runner`, `racing`. A genuinely new game type needs its gameplay implemented in `assets/js/games/engine.js`; metadata alone cannot invent a working game. Turn on `rewardedRevive` only if its engine mode safely supports revival.

Push the folder. Actions automatically updates the library, category filters, clean detail/play pages, schema, sitemap and offline cache. The home page's featured grid intentionally shows the first four by `order`; the full library shows every discovered game. Never hand-edit generated `assets/js/data.js`, `site-config.js`, per-game `index.html`/`play/index.html`, or `sw.js`.

## Gameplay-first advertising

**Game startup and free restarts never call or await the ad SDK.** Automatic fullscreen loading/preroll and between-run interstitials have been removed from this release. The old adapter method names remain no-op compatibility functions, so an older caller cannot reintroduce these waits.

Ads and optional revives ship disabled, with labeled placeholders enabled across the site. **Edit only `site.config.json` to change ad keys, add script/iframe providers, or route each placement to a different provider.** Build locally or push to the included GitHub Pages workflow to regenerate the public configuration.

See **[AD-CONFIGURATION.md](AD-CONFIGURATION.md)** for AdSense, Adsterra-style banner scripts, custom web embeds, consent callbacks, and provider-specific limits. The Meta entry is an unconfigured approved-web-embed integration point, not a native Audience Network SDK.

### Safe playback rules

- No automatic fullscreen ads at startup, on restart, during play or when pausing.
- Unlimited free “Play again” actions. “Repeat runs” optionally starts another run after a short 900 ms game-over transition. Turn it off at any time. Opening settings or hiding the page cancels a scheduled repeat and pauses a live game.
- A rewarded revive is explicitly player-selected and limited to one per supported run. The reward requires `adViewed` **and** a real ad-start callback. Dismissal, no-fill, SDK failure or timeout earns nothing.
- Free restart remains available while a revive request is pending. Choosing it creates a fresh ad-free document, preventing that old SDK from displaying a delayed ad over the new run. The `ads-off=1` setting applies to the browser session.
- A visible optional ad pauses gameplay. `afterAd` unlocks play even if the SDK omits `adBreakDone`; duplicate callbacks cannot grant duplicate rewards.
- SDK loading/readiness and pre-display placement requests have bounded waits. For a malformed placement that never completes, recovery offers a fresh ad-free document. A timer never awards a reward or resumes a game behind a visible ad.
- Optional ordinary banners reserve their own desktop/mobile space. The project does not enable Google auto/anchor/vignette ads. **If you added automatic fullscreen/vignette ads in a separate script or the publisher dashboard, disable those for game pages too**—this project cannot control unrelated third-party code.
- Live account approval, publisher verification, legal disclosures, age settings and network-specific policy compliance are still the publisher's responsibility. There is no guarantee of earnings.

Complete your actual privacy notice and consent revocation UI before live advertising. Add `ads.txt` only using your provider's exact authorized-seller record. A GitHub project-site subdirectory is not the origin root; use an owner site/custom domain or follow the provider's domain-verification instructions.

Official H5 API reference: https://developers.google.com/ad-placement/apis

## Responsive gameplay fixes

The engine uses a stable logical scene (900×600 for action games, 480×640 for puzzles), uniformly fitted to the available canvas. Resizing, rotation, browser zoom/DPR changes and fullscreen change the view—not the physics, collision shapes, Sudoku selection or scores. A single idempotent resize path prevents duplicate resets, and paused scenes are preserved. Letterboxed pointer coordinates map back into the logical scene; taps outside it are ignored.

Runner jump/duck, flyer flap, racing left/right and Sudoku numbers/hints have real touch-friendly buttons. Pause clears held inputs; hidden/background pages pause; destruction removes game listeners and observers. Obstacle spawns use elapsed simulation time rather than refresh-rate-dependent frame divisibility. Grid Duel now correctly ends in a draw when the CPU fills the final square without a win.

The responsive layout handles narrow screens, tablets and short landscape screens, safe-area padding and reduced-motion preferences. Fixed ads were removed from the mobile viewport so they cannot cover controls. Extremely short non-fullscreen screens can scroll; fullscreen uses the available viewport and fits the scene without distorting it.

See `QA-REPORT.md` for the verification scope and optional browser test commands. No code change can guarantee every issue on every browser/device without real-device testing.

## If the old version is stuck

Replace the full project, including generated assets and `.github/`, and let the Pages workflow complete. If a previously installed PWA still serves the old version, open **`recover.html` at the repository root** (for example, `/GameVerse/recover.html`). Choose **Refresh game files**. It unregisters only this app's worker and deletes only its offline file caches. Best scores and favorites in local storage are **not** removed. A connection check prevents intentionally clearing the cache while offline.

“Play ad-free now” skips the cache reset and disables this adapter's ad requests for the current browser session. Do not use “Clear all site data” unless you have first exported your save code.

Game-file download failures now show **Retry loading** and the recovery link instead of leaving a disabled “Preparing…” button forever. No live-site URL or updated publisher configuration was supplied with the report, so these are project fixes rather than a verified diagnosis of your deployed site's external ad settings.

## PWA / offline behavior

`manifest.webmanifest` contains a subpath-safe scope, full-screen/standalone display preferences, normal and maskable icons. Installation is optional and supported differently by each browser. iOS uses Safari's Share → Add to Home Screen. Browsers may require engagement before showing an install prompt, and may use standalone rather than full-screen.

The built service worker pre-caches public game files after the first successful online visit. It never caches cross-origin ads or `/api/` requests. A content hash changes the cache version each build. Updates wait until old game tabs close, avoiding a forced reload in the middle of a run. Open the site again after closing existing tabs to activate an update. Newly added games need an online update before working offline. Browser storage eviction can remove the cache.

## Save codes

Use the settings gear → Generate code → Copy code. On another device, paste it → Preview import → Merge this progress. Best scores merge using the higher value, favorites combine, and the last-played game and optional-ad preference transfer. No unfinished-run state, accounts, server synchronization or verified leaderboard records are included. Codes have a checksum to detect accidental damage, not encryption or anti-cheat security. The wrapper keeps play working when persistent storage is blocked; in that case saves last only in memory.

## File map

```
index.html, games.html, about.html, support.html  # authored pages
privacy.html, offline.html                      # player information
play.html, detail.html                          # legacy compatibility pages
games/<slug>/game.json, game.js, images/        # each game's source files
games/<slug>/index.html, play/index.html        # generated clean routes
assets/css/styles.css                          # shared neon-purple design
assets/js/app.js                               # navigation, catalog, favorites
assets/js/play.js                              # game lifecycle and transitions
assets/js/games/engine.js                       # actual gameplay/rendering
assets/js/ads.js                                # optional network adapter
assets/js/storage.js, platform.js              # safe storage, saves, PWA controls
site.config.json                               # publisher settings, no secrets
templates/                                     # generated page foundations
tools/build-catalog.js, check-build.js           # dependency-free build and audit
tools/test-engine.js, test-ads.js               # lifecycle and ad regression checks
tools/service-worker.template.js                # offline cache source
recover.html                                   # standalone score-preserving cache recovery
src/main.cpp                                   # optional C++17 local HTTP/API server
.github/workflows/pages.yml                     # automatic Pages build/deployment
_site/                                         # generated public deployment (ignored by Git)
```

## SEO notes

Each game has a static heading/description, a clean detail route, a clean play route, `VideoGame` JSON-LD, and—when your real URL is known—canonical/Open Graph URLs and a sitemap. Structured data does not guarantee special search presentation, and query-parameter URLs are not inherently unrankable. Do not add invented ratings or claim guaranteed rankings/CPMs.

# GAMEVERSE / YOUR NEXT HIGH SCORE

**Fourteen original browser games. One arcade. Zero account walls.**

![GameVerse expanded arcade](docs/lobby-preview.png)

> **ONE ZIP · DIRECT-UPLOAD ROOT · RESPONSIVE ARENAS · ONE-FILE AD SETTINGS**

GameVerse is an independent browser arcade by Rdx Siam. The Arena UI pairs a dark gaming console with electric-lime actions, artwork-led discovery, local personal bests and player-first advertising.

## 01 / DEPLOY THE ARENA

The delivered **`GameVerse-All-In-One.zip` is the only archive you need**. It contains the ready-built website and its editable source, templates, tools and workflow. There is no enclosing `GameVerse/` or `_site/` folder in the archive: `index.html`, `assets/`, `games/`, `site.config.json`, and this README are at its root.

1. Extract the ZIP and upload **all its files and folders**, including `.github/` and `.nojekyll`, to your GitHub repository root.
2. Commit the upload.
3. Choose one Pages deployment method below.

### Recommended: GitHub Actions / automatic rebuilds

In **Settings → Pages → Source**, choose **GitHub Actions**. Push to `main`, or run **Build and publish GameVerse** from Actions. The workflow discovers games, reads `site.config.json`, builds clean routes and a fresh offline cache, validates the public output and publishes `_site/`.

After setup, future source/configuration commits rebuild and deploy automatically. No local build is needed to activate this archive through the included workflow.

### Alternative: ready-built branch hosting

In **Settings → Pages → Source**, choose **Deploy from a branch**, then your branch and **`/ (root)`**. The archive already contains complete compiled root pages and release assets, so the initial upload does not require a manual build.

For subsequent edits, run `node tools/build-catalog.js` and commit the resulting root mirror too—or switch to the recommended Actions workflow. Editing only an authored template or ad JSON does not update a previously compiled branch build by itself.

**Deployment is automatic, not zero-delay realtime.** GitHub Pages must process the commit/build before the live site updates. Cache/network conditions and the hosting platform determine timing; this project cannot guarantee instant publication.

See [DEPLOYMENT.md](DEPLOYMENT.md) for the one-time cache repair and verification steps. Actions publishes only public website files. Branch-root hosting also makes development files readable; never include private credentials in this repository.

## 02 / THE NEW PLAYSPACE

| Area | What players get |
| --- | --- |
| Discover | Artwork-led spotlight, genre shortcuts, a real quick-match action, recent play and personal bests |
| Game library | Live search, genre/favorite filters, shareable query links, sorting and clear empty-state recovery |
| Navigation | Desktop gaming console, global search and an accessible collapsible mobile menu |
| Game briefing | Cover artwork, genre/difficulty, local best, control intelligence and related games |
| Arena | Score, best and run stats; pause, fullscreen, sound, repeat runs, touch controls and a player toolkit |
| Player settings | Portable save codes, install help, offline status and optional-ad preferences |
| Support | Cache repair, browser guidance and expandable answers |
| Privacy | Clear explanations of local storage, save codes and advertising requirements |
| Offline / error screens | Standalone recovery, scoped cache repair and a helpful 404 route back to the lobby |

The design uses local assets and system fonts—no external font or visual-library dependency. Layouts reflow across mobile, tablet and desktop. Touch targets, focus states, reduced-motion behavior, labeled advertising and stable gameplay coordinates are retained.

## GAMEPLAY UPGRADE / FOURTEEN WORLDS, BETTER RUNS

- **Vector Run:** a second airborne jump, no third jump, reset on landing, low and high flying drones, and ducking.
- **Fruit Slice Rush:** a hand-painted twilight orchard, six new textured fruit/bomb sprites, glowing timed blade trails, falling halves and soft juice splashes. Wave spacing and separate bomb lanes make launches readable. Golden fruit gives +50; 12 slices charge a 6-second slow-motion, bomb-free Frenzy with double points. Three lives; a missed fruit or bomb costs one. Combo bonuses cap at +20 per fruit.
- **Pulse Archery:** aim/drag and release, keyboard aiming, a Fire button, moving five-ring target, readable wind, projectile travel, stuck-arrow markers, streak bonuses and 50-point gold-ring shots in 60-second rounds.
- **Volt Rider / Apex Neon:** rebuilt top-down highway arenas with illustrated vehicles, smooth damped steering, three collision lives, safety cooldowns, brakes, regenerating nitro, nitro pickups and close-pass bonuses. Arrow/touch releases and cancellations stop held controls.
- **Prism Breaker:** paddle-and-ball waves with randomized falling capsules. Each destroyed block independently has a 35% drop chance; a separate random selection chooses wide paddle, slow ball, piercing ball, lasers or extra life. Catch drops with the paddle. Timed effects show their remaining duration; life pickups cap at five.
- **Orbit Defender:** illustrated spacecraft, auto-fire and randomized capsules from destroyed asteroids/drones. Each destruction independently has a 35% drop chance, then randomly selects triple-shot, rapid-fire, one-hit shield, movement/projectile overdrive or hull repair. Catch drops with the ship. Relative touch dragging no longer teleports to the finger. Movement is bounded, diagonal speed is normalized, releasing/cancelling stops drag, and swept projectile checks prevent slow-frame tunnelling. Dead targets cannot be damaged repeatedly.
- **Gravity Shift:** a new neon-rail runner. Reverse gravity to dodge barriers and collect energy crystals; three collisions end a run.
- **Memory Circuit:** find eight shuffled pairs within 90 seconds; touch, keyboard and on-screen selection/reveal controls.
- **Aurora Glide:** skim an illustrated alpine river under northern lights. Steer around painted rocks, collect energy crystals and pass golden gates; a 1.2-second shield dash recharges in 5 seconds. Three hull lives and a damage safety cooldown.
- **Nova Rally:** portrait-friendly air hockey against a reactive rival. Finite-speed paddles, directional rebounds and substepped puck collisions. First to 7 wins, or lead at the end of 90 seconds.

All artwork is local. Sprite files use immutable release URLs and are cached with the website; missing artwork falls back to native drawings rather than blocking play. Pausing, saves, favorites, offline play, ads and free restarts remain independent of the new modes. Existing personal bests are kept, although upgraded scoring is not directly comparable with earlier versions.

## DISCOVERY / MORE GAMES, LESS FRICTION

- All 14 games are available directly on the homepage, with live search, genre/favorite filters, sorting and empty-state reset.
- The quick game menu works across pages. Open it from the header/sidebar/mobile navigation or Ctrl/Cmd+K. Search/filter instantly, use arrow keys to navigate results, Escape to close, and return focus to the opener. Opening it pauses an active game; resume explicitly when ready.
- **Fruit Slice Rush is permanently featured** with a “Most played” badge and explicit **Pinned spotlight** label. This is an editorial selection requested by the owner, not a measured global ranking. Other games' play counts never replace it.
- The library includes a most-played sort based on real device-local run counters. Save codes continue to merge scores/favorites; they do not export play-count history.

## MOBILE CONTROLS / HOLD WITHOUT THE INTERRUPTION

Gameplay buttons and the canvas disable long-press context menus, touch callouts, selection and native dragging. Controls use pointer capture, support simultaneous holds, and release on pointer-up/cancel/lost capture or window blur. Keyboard and assistive clicks remain supported. Ordinary page links/text retain their normal menus; browser-toolbar menus cannot be disabled by a website. Physical-device behavior still needs verification.

## 03 / PICK YOUR CHALLENGE

| Game | Playstyle | Input |
| --- | --- | --- |
| Fruit Slice Rush | Arcade / combos | Swipe or drag; avoid bombs |
| Sky Hop | Timing / flight | Tap, Space or the Flap button |
| Neon Sudoku | Puzzle / precision | Tap or Arrow keys to select; number buttons, digits or H for a hint |
| Grid Duel | Strategy / quick rounds | Tap a cell or use Arrow keys and Enter |
| Pulse Archery | Precision / wind | Aim/drag and release; Arrow keys; Space or Fire |
| Vector Run | Reflex / survival | Tap, Space or Up twice to double-jump; Down or Hold to duck |
| Volt Rider | Motorcycle racing | Drag or Left/Right; Brake/Space and Nitro/Shift |
| Apex Neon | Car racing | Drag or Left/Right; Brake/Space and Nitro/Shift |
| Prism Breaker | Paddle / precision | Move or drag; Left/Right; Tap, Space or Launch serves |
| Orbit Defender | Space / survival | Drag, Arrow keys or directional touch buttons; auto-fire |
| Gravity Shift | Runner / reflex | Tap, Space or Flip gravity |
| Memory Circuit | Puzzle / memory | Tap cards; Arrow keys and Enter; directional/reveal buttons |
| Aurora Glide | River / reflex | Drag or Left/Right; Space or Shield dash |
| Nova Rally | Air hockey / duel | Drag paddle or Arrow/directional buttons |

All games retain the refreshed native graphics, local scores, unlimited free restarts and offline-capable files. Startup uses one bundled engine/registration file rather than depending on separate game-module requests. Source-mode and missing-bundle fallbacks remain available.

Action worlds use fixed logical coordinates; puzzles use their own stable scene. Rotation, zoom, resize and fullscreen fit the display without moving physics objects or resetting scores. Paused images are preserved. Backgrounding or opening settings pauses play. Free restarts never await advertising.

Optional sound is synthesized locally and starts only after player opt-in. Scores and favorites are local records, not authenticated online leaderboard results. Save codes preserve higher scores and merge favorites; they are checksummed, not encrypted.

## 04 / MONETIZATION WITHOUT THE FRICTION

**Change ad keys and provider settings in `site.config.json` only.** Rebuild/deploy through Actions or the local build. Do not edit generated release scripts.

- AdSense display and approved H5 rewarded hooks are retained.
- Adsterra-style script banners and approved HTTPS iframe embeds can be routed independently by placement.
- Meta is an unconfigured **approved-web-embed** integration point, not a native Audience Network SDK.
- Placeholders ship enabled; live requests and rewarded revives ship disabled.
- Live requests require valid provider settings, permission from your consent integration, online state and an enabled optional-ad preference.

The new layout places the first display slot **after the page’s primary introduction**, not ahead of its main call to play. Content slots are separated from cards; game banners follow controls; bottom placements accompany the next browsing step. Slots are reserved, labeled and loaded lazily. There are no forced prerolls, fake clicks, popunders, ad refresh loops or viewport overlays covering the game.

This supports legitimate viewability and repeat visits while protecting the play experience. It is **not a revenue guarantee**. Earnings depend on approval, provider fill, geography, traffic quality, consent and actual visitor behavior. Use your provider’s real reports to tune placement and density; do not inflate impressions or disguise ads as controls.

Before monetizing, supply approved publisher IDs, compatible units, the required consent-management platform, actual privacy notices, age settings and authorized seller records (`ads.txt` where required). A project subdirectory is not the origin root. No live accounts or earnings were tested.

See [AD-CONFIGURATION.md](AD-CONFIGURATION.md) for the provider fields, consent callbacks, sandbox limitations and no-fill behavior.

## 05 / EDIT ONCE. BUILD CLEANLY.

```text
index.html, games.html, …       Ready-to-upload generated root pages
assets/releases/<revision>/    Immutable public JS/CSS/artwork releases
assets/js/, assets/css/        Editable UI and gameplay sources
assets/icons/                  App and game icons
assets/sprites/                Local fruit, vehicle and spacecraft artwork
site/                          Authored root-page HTML (edit these pages)
templates/                     Authored per-game briefing and arena templates
games/<slug>/game.json          Each game’s metadata
games/<slug>/game.js            Each game’s registration/configuration
games/<slug>/images/            Original game artwork
site.config.json               Single website/provider configuration file
tools/                         Build, regression tests and one-ZIP packaging
.github/workflows/pages.yml    Automatic GitHub Pages build/deployment
README.md, DEPLOYMENT.md        Project and upload instructions
```

**Do not hand-edit the generated root HTML, clean game routes, `data.js`, `runtime.js`, `site-config.js`, `game-bundle.js`, `build.json`, `sw.js`, or release directories.** Edit `site/`, templates, source assets, game metadata or configuration, then rebuild. The build refreshes both `_site/` and the deployable repository-root mirror and excludes old release directories from the next build.

### Local build / static preview

```bash
node tools/build-catalog.js
node tools/check-build.js
node tools/test-engine.js
node tools/test-ads.js
node tools/test-upgrades.js
node tools/test-powerups.js
node tools/test-play-stats.js
node tools/test-refresh.js
python3 -m http.server 8080 --directory _site
```

Open `http://localhost:8080`. Node build/unit scripts use only built-ins. The optional C++17 local server in `src/` is retained; it is not a hardened production backend. For custom hosting, set `siteUrl` or the build’s `SITE_URL` environment variable. Actions supplies the correct Pages base URL automatically.

### Produce exactly one delivery archive

```bash
node tools/package-site.js /path/to/GameVerse-All-In-One.zip
```

This rebuilds, validates and packages the complete upload-ready root plus editable sources. It deliberately excludes `.git`, `node_modules`, `_site/` and older ZIPs. It never emits separate website/source archives.

### Add a game

Copy a `games/<slug>/` folder with unique slug/ID, complete metadata, module and images. Register the same ID in `game.js`; use a supported engine mode or implement a genuinely new mode in the engine. The build discovers it, updates counts/catalogs/clean pages and invalidates the offline release. Metadata alone cannot invent gameplay. Only enable rewarded revival for a mode and approved provider that safely support it.

## 06 / GET BACK IN THE GAME

After replacing an older deployment, open **`repair.html` at your actual site root** and choose **Refresh game files**. It checks the online build, removes only this app’s scoped worker/cache and keeps local scores/favorites. It continues ad-free for the browser session. Export a save code before clearing all browser storage.

Navigation checks the network first, with bounded offline fallback. Immutable release filenames prevent an old cache from silently supplying different JS/CSS to a fresh page. Updates do not force a mid-run reload. A waiting worker activates after old controlled tabs close; cached content can be evicted by the browser.

## 07 / VERIFIED, NOT HYPED

Build/link checks, engine/reward regressions, responsive gameplay, repository-subfolder loading, missing-file recovery, offline startup and UI interactions are covered by included tests. The settings dialog can now reopen, and the mobile-menu event handling is tested.

See [QA-REPORT.md](QA-REPORT.md) for the actual test scope and limitations. Physical Safari/iOS/Firefox, real advertising accounts, live fill and the owner’s deployed GitHub repository still require verification. No guaranteed earnings or impossible instant-deployment claims are made.

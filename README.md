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

## Advertising — OFF until you configure it

This is an integration, **not an approved ad account or a promise of revenue**. No ads, fake countdowns, ad placeholders or third-party SDK requests are shown by default. No login is required for free play.

1. Apply for Google H5 Games Ads or integrate an approved equivalent provider. A regular ad account may not have the required H5 capability.
2. In `site.config.json`, set `ads.enabled: true`, your real `ca-pub-XXXXXXXXXXXXXXXX` client, and initially `testMode: true`.
3. Before requesting ads, connect the appropriate Google-certified CMP/privacy controls and any age/child-directed settings required for your audience and regions. In the CMP's permitted callback, call `GameVerseAds.setConsent(true)`, or dispatch `gameverse:ad-consent` with `{detail:{allowed:true}}`. When permission is withdrawn, send `false`. Do not hard-code consent as true, and do not treat the optional-ad toggle as legal consent.
4. Integrate that CMP on game pages **before** `assets/js/play.js` starts if you want preroll eligibility on first load. Do not delay free play while waiting for consent. A late permission decision can enable later natural-break placements instead.
5. Verify network callbacks with test ads, then set `testMode: false` before going live.
6. Finish the privacy notice, publisher contact information, consent revocation UI and required network disclosures for your actual setup. The included privacy page describes the default release; it is not legal advice or a complete live-network privacy policy.
7. Add `ads.txt` only when the provider supplies your exact authorized-seller record. Never use an invented publisher ID. With a GitHub **project** site, advertisers typically need `ads.txt` at the origin root, not `/GameVerse/ads.txt`; use an owner/user site or a custom domain and follow the provider's domain-verification instructions.

### Placement rules

- **Loading:** one preroll opportunity per game-page load, before the game UI is enabled. No artificial loading delay. The SDK controls whether an ad appears and whether its creative is skippable.
- **Between runs:** requested when the player chooses “Play again”, not while controlling a game. Defaults: every 3 completed runs, at least 25 seconds in the previous run, and at least 120 seconds between ordinary ad breaks. Session frequency state survives page changes. A revived run counts as one run.
- **Reward:** the player explicitly chooses “Watch ad to revive”. Only the network's `adViewed` callback earns the reward. Dismissal, no-fill and SDK-load failure grant no reward. One revive per run; score stays intact and hazards clear with a short immunity period. Puzzles and Grid Duel do not offer arbitrary revives.
- **Pause:** ads never trigger on pause or tab switching. Settings and hidden tabs pause a live game.
- **Failure:** an unavailable or blocked SDK load bypasses monetization. Once an ad starts, the game waits for network completion—there is no timer that resumes play behind an ad.
- **Banners:** off by default. Enable `ads.banner.enabled` and supply a separately approved display `slot`. No auto/anchor ads are enabled by this project. Wide desktops reserve a side column; smaller desktops put the unit below the game. Mobile gives the banner its own bottom viewport row, with the page scrolling above it, so touch controls cannot be covered. Check the network's display placement policies before enabling.
- **Offline / opt-out:** no new ad requests. Settings includes an optional-ad opt-out. Required privacy consent remains separate.

See Google's official integration reference: https://developers.google.com/ad-placement/apis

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
tools/test-engine.js                            # lifecycle regression checks
tools/service-worker.template.js                # offline cache source
src/main.cpp                                   # optional C++17 local HTTP/API server
.github/workflows/pages.yml                     # automatic Pages build/deployment
_site/                                         # generated public deployment (ignored by Git)
```

## SEO notes

Each game has a static heading/description, a clean detail route, a clean play route, `VideoGame` JSON-LD, and—when your real URL is known—canonical/Open Graph URLs and a sitemap. Structured data does not guarantee special search presentation, and query-parameter URLs are not inherently unrankable. Do not add invented ratings or claim guaranteed rankings/CPMs.

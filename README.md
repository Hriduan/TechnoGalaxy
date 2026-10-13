> **Latest update:** [AD-STABILITY-FIX.md](AD-STABILITY-FIX.md) documents the ad/tile flicker fix and additional stable ad slots.

> **Current advertising release:** see [ADSENSE-AND-COOKIE-UPDATE.md](ADSENSE-AND-COOKIE-UPDATE.md) for combined AdSense/Adsterra consent, placement limits and required publisher settings. Older reports describe prior builds.

> **Cookie request update:** `COOKIE-CONSENT-UPDATE.md` explains the replacement visitor cookie banner, Adsterra permission and first-visit upgrade behavior.

> **Current release:** clean page URLs and Google-managed consent initialization are documented in `CLEAN-URLS-ADS-SETUP.md`. Deploy the complete archive, not only the HTML files.

> **October 2026 ad update:** Read `PUBLISH-CHECKLIST.md` and `AD-CONFIGURATION.md` first. Full live advertising is not yet activated: exact Adsterra banner/native/Smartlink codes are now configured, but a connected CMP is still missing; the consent gate remains on. Read ADSENSE-SETUP.md for dashboard steps. See `AD-RELEASE-QA.json` for current mocked ad/layout checks. Older test notes below describe earlier releases.

# GameVerse · Your next high score

![GameVerse — sixteen illustrated worlds](docs/readme-hero.png)

**16 original browser games · No account required · Unlimited free restarts**

A dark, electric-lime arcade built around illustrated worlds, satisfying short runs, touch controls and local personal bests. Fruit Slice Rush is our permanent **Most played / pinned spotlight**—an editorial feature, not a claim backed by global traffic analytics.

[Deploy](#deploy) · [Game library](#game-library) · [Gameplay upgrades](#gameplay-upgrades) · [Ad setup](#ad-setup) · [SEO](#seo) · [Development](#development)

![Desktop lobby](docs/lobby-preview.png)

<a id="deploy"></a>

![Deploy your arcade](docs/section-01.svg)

## Deploy

One archive: **`GameVerse-All-In-One.zip`**. Extract and upload **everything**, including hidden `.github/` and `.nojekyll`, to your repository root. The ready-built website and editable source live together; there is no enclosing folder to remove.

| GitHub Actions — recommended | Branch-root hosting |
| --- | --- |
| Settings → Pages → GitHub Actions. Push to `main` or run **Build and publish GameVerse**. | Settings → Pages → Deploy from a branch → `/ (root)`. |
| Rebuilds, checks and publishes `_site/`; automatically discovers your production URL for SEO. | Upload is ready to serve. Set `site.config.json` → `siteUrl` to your actual public URL, rebuild and commit for canonical URLs/sitemap. |
| Future source changes rebuild automatically. | Source/template changes need `node tools/build-catalog.js`; updating deployed `ad-providers.json` alone does not require an application rebuild. |

Hosting still needs to publish your changes. See [Deployment guide](DEPLOYMENT.md).

<a id="game-library"></a>

![Sixteen worlds](docs/section-02.svg)

## Game library

| Fruit Slice Rush | Sky Hop | Neon Sudoku | Grid Duel |
| --- | --- | --- | --- |
| [![Fruit Slice Rush](docs/cards/fruit-slice-rush.jpg)](games/fruit-slice-rush/) | [![Sky Hop](docs/cards/sky-hop-flappy-game.jpg)](games/sky-hop-flappy-game/) | [![Neon Sudoku](docs/cards/neon-sudoku.jpg)](games/neon-sudoku/) | [![Grid Duel](docs/cards/grid-duel.jpg)](games/grid-duel/) |
| Arcade | Casual | Puzzle | Strategy |

| Pulse Archery | Vector Run | Volt Rider | Apex Neon |
| --- | --- | --- | --- |
| [![Pulse Archery](docs/cards/pulse-archery.jpg)](games/pulse-archery/) | [![Vector Run](docs/cards/vector-run.jpg)](games/vector-run/) | [![Volt Rider](docs/cards/volt-rider-bike-racing.jpg)](games/volt-rider-bike-racing/) | [![Apex Neon](docs/cards/apex-neon-car-racing.jpg)](games/apex-neon-car-racing/) |
| Sports | Runner | Racing | Racing |

| Prism Breaker | Orbit Defender | Gravity Shift | Memory Circuit |
| --- | --- | --- | --- |
| [![Prism Breaker](docs/cards/prism-breaker.jpg)](games/prism-breaker/) | [![Orbit Defender](docs/cards/orbit-defender.jpg)](games/orbit-defender/) | [![Gravity Shift](docs/cards/gravity-shift.jpg)](games/gravity-shift/) | [![Memory Circuit](docs/cards/memory-circuit.jpg)](games/memory-circuit/) |
| Arcade | Arcade | Runner | Puzzle |

| Aurora Glide | Nova Rally | Ember Pinball | Jewel Cascade |
| --- | --- | --- | --- |
| [![Aurora Glide](docs/cards/aurora-glide.jpg)](games/aurora-glide/) | [![Nova Rally](docs/cards/nova-rally.jpg)](games/nova-rally/) | [![Ember Pinball](docs/cards/ember-pinball.jpg)](games/ember-pinball/) | [![Jewel Cascade](docs/cards/jewel-cascade.jpg)](games/jewel-cascade/) |
| Arcade | Sports | Arcade | Puzzle |

<a id="gameplay-upgrades"></a>

![Better runs](docs/section-03.svg)

## Gameplay upgrades

### Fruit Slice Rush / our permanent spotlight

![Fruit Slice Rush gameplay](docs/fruit-preview.png)

Hand-painted twilight orchard, textured fruit, glowing blade trails, falling halves and juice splashes. **Variable-sized batches, staggered launch times, random horizontal positions, fruit types, trajectories and independent bomb chances** replace the repeated ordered trio. Golden fruit awards +50; 12 slices charge a six-second bomb-free, slow-motion Frenzy with double points. Quick chains earn combo bonuses; missed fruit or a bomb costs one life.

### Aurora Glide / chase the light

![Aurora Glide gameplay](docs/glide-preview.png)

Illustrated northern lights, painted banks/rocks/crystals, flowing water and foam. Smooth river progression, gate-chain bonuses and crystal pickups that help recharge your shield dash. Steer by drag or held arrows; three hull lives with collision protection windows.

### Nova Rally / own the rebound

![Nova Rally gameplay](docs/hockey-preview.png)

A luminous air-hockey court with glowing goal nets, puck trails and rally feedback. Choose Relaxed, Normal or Expert for the finite-speed predictive rival. Charge **Smash** for your next strike, then wait for recharge. First to seven points, or lead at the end of 90 seconds.

### Two new worlds / fresh ways to play

| Ember Pinball | Jewel Cascade |
| --- | --- |
| ![Ember Pinball](docs/pinball-preview.png) | ![Jewel Cascade](docs/jewels-preview.png) |
| A molten illustrated table, luminous bumpers, held flippers, launch control, score multipliers and three balls. | A waterfall-lit crystal cavern, six gem types, adjacent swaps, gravity/refill cascades, three hints and a 25-move target. |

### Small-screen, big-play controls

![Mobile arcade experiences](docs/mobile-preview.png)

- **Orbit Defender:** relative drag instead of finger teleportation; bounded movement, normalized diagonals, immediate release/cancel and swept bullet collision checks.
- **Touch buttons:** suppress native context menus, selection and drag only on gameplay controls/canvas; held actions release on cancellation. Regular site/browser interactions remain available elsewhere.
- **Every arena:** pause, optional sound, fullscreen, repeat runs, touch/keyboard controls, saved personal bests and free restarts.
- **Discovery:** search, filters, favorites, clean game routes, helpful briefings, genre pages and quick match. Saves stay local and can be exported/imported.
- **Offline:** local game assets and versioned release caches; approved third-party ads are not cached for offline delivery.

<a id="ad-setup"></a>

![Your ads](docs/section-04.svg)

## Ad setup

Edit **[`ad-providers.json`](ad-providers.json)**. Replace only the public placeholder IDs/keys/approved embed URLs for the providers you actually use. Valid configured providers are detected automatically; unused placeholders remain inactive.

| Provider | Replace |
| --- | --- |
| Google AdSense | `client` (`ca-pub-…`) and the four placement slot IDs |
| Adsterra banner | `key`; confirm the supplied snippet’s hostname, width and height match the template |
| Meta-labelled / custom web embed | The provider-approved HTTPS embed URL; this is **not** a native Meta Audience Network implementation |

The browser fetches this deployed JSON with `cache: no-store` on load and checks again approximately **every 15 seconds** while visible/online. No application rebuild is required for JSON-only key changes. Already-live ads are not automatically refreshed for extra impressions. Changing an already-loaded AdSense publisher requires a fresh page load.

**Keys do not bypass account approval, a compliant CMP/consent setup, provider policy, inventory availability, ad blockers or deployment/CDN delays.** This is fast runtime configuration—not a promise of instant ad delivery. Never put secret API tokens into a public file.

[Full provider setup & consent requirements](AD-CONFIGURATION.md)

<a id="seo"></a>

![Built to be discovered](docs/section-05.svg)

## SEO

- Unique, descriptive game and arena titles, descriptions and useful visible controls/tips.
- Server-built links and cards for all 16 games, plus seven genre landing pages—readable without waiting for JavaScript.
- VideoGame/Breadcrumb structured data, homepage/library schemas, Open Graph and Twitter previews.
- Canonical URLs, a 44-route XML sitemap and robots discovery when the **actual public site URL** is configured; Actions supplies that URL automatically.
- Natural phrases such as free browser games, fruit slicing, air hockey, match-3 puzzles and pinball appear where relevant—not repeated hidden keyword blocks.
- Local assets, lazy-loaded cards, prioritized spotlight artwork and responsive layouts.

No fake ratings, fabricated popularity counters, measured “hot search” claims or ranking guarantees. Search engines decide whether and when pages are indexed. See [SEO guide](SEO-GUIDE.md) for domain setup and Search Console steps.

## Development

```bash
node tools/build-catalog.js
node tools/check-build.js
node tools/test-engine.js
node tools/test-ads.js
node tools/test-ad-config.js
node tools/test-upgrades.js
node tools/test-powerups.js
node tools/test-play-stats.js
node tools/test-refresh.js
node tools/test-sixteen.js
python3 -m http.server 8765 --directory _site
```

Open `http://localhost:8765/`. Use HTTP hosting rather than double-clicking HTML files.

| Directory/file | Purpose |
| --- | --- |
| `games/<slug>/game.json` + `game.js` | Catalog metadata, art, guide text and game setup |
| `assets/js/games/engine.js` | Shared rendering, physics, input and lifecycle |
| `assets/css/` · `site/` | Arena theme and authored source pages |
| `ad-providers.json` | Public live provider settings |
| `site.config.json` | Site identity, production URL and legacy configuration |
| `tools/` · `.github/workflows/` | Build, QA, packaging and Pages deployment |
| `_site/` | Generated production output; not needed as an enclosing archive folder |

Browser test scripts use Playwright (`CHROMIUM_PATH` can select your Chromium) and `TEST_BASE_URL`. See [QA report](QA-REPORT.md) for checked behavior and limitations. Source files remain editable; actual provider delivery has not been tested with live publisher accounts.

---

**GameVerse / Built by Rdx Siam. Your arcade. Your rules.**

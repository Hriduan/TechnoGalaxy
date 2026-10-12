# Verification report

## Completed checks / fourteen-game release

- Build/local-link validation: **14 games, 28 clean briefing/play routes and 250 offline public files**, structured metadata, icons and immutable-release/service-worker versioning.
- Refresh mechanics unit suite: **29 checks** for multi-fruit segment swipes, golden +50, twelve-slice Frenzy and golden double points, pause-preserved Frenzy; relative defender drag without teleport, second-pointer rejection, release/cancel stop, normalized diagonal movement, swept bullet collision at 50ms frames, one-target-per-projectile, paused resize and single animation loop; Glide dash/recharge/damage cooldown; Nova wall/goal collisions, scoring, pause, first-to-seven and 90-second completion.
- Mobile Chromium refresh suite: **124 checks** covering real fruit swipes including empty coalesced-event fallback, new artwork decoding, defender bounded relative dragging and cancellation, scoped context-menu cancellation and no-selection/no-pan CSS on every control, 1.1-second held controls, pause across all fourteen games, permanent fruit spotlight and ordinary page-menu preservation.
- Discovery browser suite: **45 checks** for all fourteen homepage cards, live search/filter/sort/reset, menu navigation/focus/keyboard/mobile support, gameplay pause on menu opening, existing new-mode controls, permanent Fruit Slice Rush spotlight despite other games' plays and retained real device-local popularity sorting.
- Shared UI suite: **59 checks** for library search/sorting/deep links, favorites, save-code export/import, settings reopening, mobile navigation, pause/resume, sound/repeat and root-page layouts.
- Responsive Chromium suite: **185 page/viewport/game/fullscreen checks**, all fourteen games, active/paused resize, score preservation, resume, fullscreen and Sudoku touch selection. Viewports: 320×568, 390×844, 768×1024, 1366×768 and 844×390. No page errors or external requests under default ad placeholders.
- Loading browser suite: **48 checks** covering all fourteen games at root, repository and nested repository paths; image/icon decoding, missing module/bundle/catalog/artwork fallbacks, installed offline game startup and enabled retry after total asset failure. No page errors.
- Existing engine, upgraded-game, power-up, local-play-stat and ad adapter unit suites also pass. The 35% independent power-up drop model, completed-only rewards, high-DPI/idempotent resize and nonnegative frame timing remain covered.
- Visual review: desktop/mobile homepage, upgraded fruit gameplay and Frenzy, defender gameplay, Aurora Glide and Nova Rally arenas and briefing artwork. Fruit splashes were softened, river sprites improved and extracted sprite fringes cleaned; corrected previews were re-rendered and inspected.
- Defender performance changes: bounded projectile arrays and finite-lived particles, batched bullet drawing and throttled DOM metrics with immediate important-state refresh. No universal frame-rate claim is made.
- Existing ad-provider local HTTPS/SDK-fixture tests are retained, not live-account verification. Live providers and rewarded placements still ship disabled.

## Limitations

These are desktop Chromium viewport simulations and dependency-free engine tests, not a guarantee of every possible issue on every physical device. Safari/iOS, Firefox, installed-app orientation changes, real-device touch behavior, long gameplay sessions and live ad-provider account/policy approval still need testing. Synthetic context-menu cancellation and mobile viewport tests do not prove native menu suppression on every physical phone; verify the owner's Android Chrome and iOS Safari after deployment. No real publisher credentials were supplied; no live ad account, live fill or earnings were verified.

Meta Ads is an unconfigured approved-web-iframe integration point, not a native Audience Network integration. Providers that require unsupported SDKs or reject iframe/sandbox embeds need additional implementation and their own testing.

## Re-run required build/unit tests

From the project folder:

```bash
node tools/build-catalog.js
node tools/check-build.js
node tools/test-engine.js
node tools/test-ads.js
node tools/test-upgrades.js
node tools/test-powerups.js
node tools/test-play-stats.js
node tools/test-refresh.js
```

These use only Node built-ins and run in the included deployment workflow.

## Optional browser tests

Install Playwright and its Chromium outside the deployment output. For example:

```bash
npm install --global playwright
playwright install chromium
```

In one terminal:

```bash
python3 -m http.server 8765 --directory _site
```

In another terminal, from the project folder:

```bash
NODE_PATH="$(npm root --global)" node tools/test-gameplay-browser.js
NODE_PATH="$(npm root --global)" node tools/test-ui.js
NODE_PATH="$(npm root --global)" node tools/test-discovery.js
NODE_PATH="$(npm root --global)" node tools/test-refresh-browser.js
NODE_PATH="$(npm root --global)" node tools/test-responsive.js
NODE_PATH="$(npm root --global)" node tools/test-ad-providers.js
NODE_PATH="$(npm root --global)" node tools/test-loading.js
```

The provider suite also needs `openssl` to generate a temporary self-signed loopback-only HTTPS fixture certificate, deleted after success. It ignores TLS errors for that local test environment; production application code does not disable TLS verification.

Set `TEST_BASE_URL` to test another local origin. Set `CHROMIUM_PATH` to use an installed Chromium executable instead of Playwright's downloaded browser. Set `QA_ARTIFACT_DIR` to choose where responsive-suite screenshots are saved (default: system temporary directory).

The test suites are developer tools, not part of `_site/`. They do not contact real publisher accounts. Keep site production settings disabled while doing development tests.


### Repository-path verification

`test-loading.js` accepts one base URL or comma-separated base URLs in `TEST_BASE_URL`. The final build was exercised at a root URL, `/GameVerse/`, and `/nested/GameVerse/` on local servers. To reproduce repository-path tests, serve a directory containing a `GameVerse` folder with the built site's contents, then set `TEST_BASE_URL` to that folder's local HTTP URL. Do not assume a root-only test covers GitHub Pages repository paths.

The missing-file cases intentionally generate HTTP 404s, but require recovery/fallback without JavaScript page errors. No live website URL, repository write access, physical device, or real publisher account was supplied; the screenshot does not establish a uniquely proven deployment cause.

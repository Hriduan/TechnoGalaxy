# Verification report

## Completed checks

- Gameplay-upgrade regression suite: double-jump limits and landing reset, three fruit lives, one-life bomb damage and missed-fruit exhaustion, smooth racing steering, nitro recharge, collision lives/cooldowns, archery aim-release and moving-target scoring, breaker substep collision/serve/pause, and defender auto-fire/movement.
- Real Chromium mobile-input suite: touch double jump, fruit lives, nitro press/cancel, racing progress/pause/resume, archery Fire, 12 sprite decodes, both new modes and missing-sprite fallback. New and upgraded arenas reviewed at 1366px and 390px widths; new briefing art and ten-game catalog reviewed.
- Generated sprite artwork is local and immutable-versioned with the release; native drawing fallbacks were verified. No live repository or physical device was modified/tested.

- Arena UI interaction suite: **59 checks** for search, sorting, deep-link filters, favorites, save-code export/import, settings reopening, mobile navigation, pause/resume, sound/repeat preferences and page layouts.
- Final visual review: all root routes, ten briefings and ten arena layouts; desktop and mobile navigation/settings/player states.
- First-frame timing regression: start/resume never applies negative elapsed time; runner and both racing scores remain nonnegative.

- Build and local-link validation: 10 games, 20 generated clean detail/play routes, 188 cached public files, structured game metadata, PWA icons and service-worker versioning.
- Shared engine unit tests: fruit launches without premature misses; pause/resume has one animation loop; revives preserve scores; archery ends at its duration.
- Resize unit tests: uniform logical-scene fitting, DPR 2/3 backing stores, duplicate notification idempotence, hidden-canvas handling, paused score preservation, resume and destruction cleanup.
- Reward adapter unit tests: no automatic placements; viewed-only, exactly-once rewards; dismissal/no-fill; blocked/unready SDKs; stalled callback recovery.
- Chromium browser checks: **141 page/viewport/game/fullscreen checks**, including all 10 games, active and paused resizing, score preservation, resume, narrow layouts and fullscreen. Verified Sudoku cell selection and external number input.
- Default placeholder configuration: no JavaScript page errors and no external ad/network requests in the responsive suite.
- Viewports: 320×568, 390×844, 768×1024, 1366×768 and 844×390.
- Ad provider test fixtures: Google SDK interception plus locally served HTTPS script/iframe fixtures; separate providers in separate placements; consent gating and withdrawal; optional-ad disablement; isolated script key injection; detected Google no-fill fallback.

- Loading suite: **36 checks** covering all eight games at root, repository and nested subpaths; successful artwork/icon decoding; missing module/bundle/catalog/artwork fallbacks; an enabled retry/recovery state after total game-asset failure; installed offline startup.
- Refreshed game canvases, library and mobile player screens were rendered and reviewed; fixes from visual review included puzzle sizing, target-ring contrast, cloud blending, vehicle detail and consistent board borders.

## Limitations

These are desktop Chromium viewport simulations and dependency-free engine tests, not a guarantee of every possible issue on every physical device. Safari/iOS, Firefox, installed-app orientation changes, real-device touch behavior, long gameplay sessions and live ad-provider account/policy approval still need testing. No real publisher credentials were supplied; no live ad account, live fill or earnings were verified.

Meta Ads is an unconfigured approved-web-iframe integration point, not a native Audience Network integration. Providers that require unsupported SDKs or reject iframe/sandbox embeds need additional implementation and their own testing.

## Re-run required build/unit tests

From the project folder:

```bash
node tools/build-catalog.js
node tools/check-build.js
node tools/test-engine.js
node tools/test-ads.js
node tools/test-upgrades.js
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

# Verification report

## Completed checks

- Build and local-link validation: 8 games, 16 generated clean detail/play routes, 81 cached public files, structured game metadata, PWA icons and service-worker versioning.
- Shared engine unit tests: fruit launches without premature misses; pause/resume has one animation loop; revives preserve scores; archery ends at its duration.
- Resize unit tests: uniform logical-scene fitting, DPR 2/3 backing stores, duplicate notification idempotence, hidden-canvas handling, paused score preservation, resume and destruction cleanup.
- Reward adapter unit tests: no automatic placements; viewed-only, exactly-once rewards; dismissal/no-fill; blocked/unready SDKs; stalled callback recovery.
- Chromium browser checks: **119 page/viewport/game/fullscreen checks**, including all 8 games, active and paused resizing, score preservation, resume, narrow layouts and fullscreen. Verified Sudoku cell selection and external number input.
- Default placeholder configuration: no JavaScript page errors and no external ad/network requests in the responsive suite.
- Viewports: 320×568, 390×844, 768×1024, 1366×768 and 844×390.
- Ad provider test fixtures: Google SDK interception plus locally served HTTPS script/iframe fixtures; separate providers in separate placements; consent gating and withdrawal; optional-ad disablement; isolated script key injection; detected Google no-fill fallback.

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
NODE_PATH="$(npm root --global)" node tools/test-responsive.js
NODE_PATH="$(npm root --global)" node tools/test-ad-providers.js
```

The provider suite also needs `openssl` to generate a temporary self-signed loopback-only HTTPS fixture certificate, deleted after success. It ignores TLS errors for that local test environment; production application code does not disable TLS verification.

Set `TEST_BASE_URL` to test another local origin. Set `CHROMIUM_PATH` to use an installed Chromium executable instead of Playwright's downloaded browser. Set `QA_ARTIFACT_DIR` to choose where responsive-suite screenshots are saved (default: system temporary directory).

The test suites are developer tools, not part of `_site/`. They do not contact real publisher accounts. Keep site production settings disabled while doing development tests.

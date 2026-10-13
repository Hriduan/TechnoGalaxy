> **October 2026 ad update:** Read `PUBLISH-CHECKLIST.md` and `AD-CONFIGURATION.md` first. Full live advertising is not yet activated: exact Adsterra banner/native/Smartlink codes are now configured, but a connected CMP is still missing; the consent gate remains on. Read ADSENSE-SETUP.md for dashboard steps. See `AD-RELEASE-QA.json` for current mocked ad/layout checks. Older test notes below describe earlier releases.

# Verification report

## Completed checks / sixteen-game release

- Build validation: 16 games and 32 clean briefing/arena routes; seven static genre pages. Production-URL test confirmed 44 sitemap entries, exactly one description/canonical per game/genre page, sharing tags and 16 server-built homepage cards. The fictional test domain was removed from the final build.
- Dependency-free unit suites pass for engine/lifecycle, ads, runtime ad settings, upgrades, power-ups, local statistics and previous refresh fixes. New mechanics suite: 21 deterministic checks of varying fruit batches/positions/speeds/arrivals, independent bombs/gold, gate chains, crystal recharge, Smash cooldown, pinball serve/bumpers/flippers/drain and match-three boards/swaps/hints.
- Chromium discovery: 45 checks. UI: 59 checks. Responsive: 207 page/viewport/game/fullscreen checks across all 16 games; Sudoku touch input; no browser errors or default external ad requests.
- Mobile refresh suite: 148 fruit-swipe/art-decoding, defender relative drag/cancel, every game's scoped menu protections, held-control cancellation, pause and pinned Fruit Slice Rush spotlight checks.
- Ad-provider browser fixtures pass for AdSense, Adsterra and approved-web iframe routing, consent/revocation, disabled preference, isolated key injection and no-fill fallback. Runtime JSON browser fixture verifies key-only activation without rebuild, no automatic refresh of live units and disabling/removing ads. These are mocks, not live publisher accounts.
- Visual inspection: desktop/mobile lobby; fruit slicing; defender; Aurora Glide; Nova Rally including difficulty/Smash; Ember Pinball; Jewel Cascade; Puzzle genre landing page; Aurora/Nova briefings. No overlapping/overflowing controls were seen in inspected states. README artwork and screenshots are local assets.
- Real mobile UI checks pass for Jewel Cascade hint/touch swaps, Ember Pinball launch/scoring/held-control cancellation and Nova Rally difficulty/Smash/pause. Loading suite: 54 checks across root, repository and nested paths, artwork/module/catalog failure fallbacks, installed offline startup and retry recovery; no page errors.
- File-preview wrappers cannot fetch the relative runtime JSON over file://; their ten failed Fetch records are preview-only. Normal HTTP browser fixtures validate that endpoint.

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

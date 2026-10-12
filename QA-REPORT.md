# Verification report

## Completed checks / twelve-game release

- Build and local-link validation: **12 games, 24 generated clean detail/play routes and 214 offline public files**, structured game metadata, PWA icons and immutable service-worker/release versioning.
- Power-up regression suite: independent 35% drop/no-drop rolls and all five types in both games; destroyed-block drops, falling capsule catches, wide/slow/piercing/laser effects, five-life cap, duration expiry and pause/resize preservation; triple-shot, rapid-fire, overdrive movement/projectiles and one-hit shield absorption.
- New-game unit tests: Gravity Shift flip/cooldown and progress; Memory Circuit shuffled pairs, mismatch preview/closure and full completion.
- Device-local play-stat tests: successful-run counters, count/recent-play tie-breaking, unknown-game rejection and malformed/negative-value recovery.
- Discovery browser suite: **44 checks** for all 12 homepage cards, search/filter/sort/reset, quick menu search and arrow navigation, Escape/focus return, Ctrl/Cmd+K handling, mobile navigation, gameplay pause on menu opening, new-game touch controls, device-local spotlight updates, cross-tab refresh and shareable library filters.
- Shared UI interaction suite: **59 checks** for search, sorting, deep-link filters, favorites, save-code export/import, settings reopening, mobile navigation, pause/resume, sound/repeat preferences and page layouts.
- Responsive Chromium suite: **163 page/viewport/game/fullscreen checks**, all 12 games, active/paused resizing, score preservation, resume, narrow layouts and fullscreen; Sudoku touch selection and external number input. No JavaScript page errors or external ad requests under default placeholders.
- Loading browser suite: **42 checks**, all 12 games at root, repository and nested repository paths; image/icon decoding; missing module/bundle/catalog/artwork fallbacks; installed offline startup and enabled retry/recovery after total asset failure. No page errors.
- Gameplay-upgrade unit suite: double-jump limit and landing reset, three fruit lives, bomb/missed-fruit damage, racing steering/nitro/lives, moving-target archery aim-release/scoring, breaker substep physics and defender auto-fire/movement.
- Mobile Chromium gameplay suite: double jump, fruit lives, nitro cancellation, racing progress/pause/resume, archery Fire, 12 sprite decodes, breaker/defender startup/resume and missing-sprite fallback.
- Shared engine/reward tests: pause/resume single animation loop, score-preserving revival, archery duration, high-DPI/idempotent resizing, hidden-canvas handling, nonnegative first-frame timing, explicit completed-only rewards and SDK/callback failure handling.
- New homepage, quick-menu, power-up arenas, both new-game arenas and new briefing artwork rendered and inspected at **1366px and 390px** widths. A Memory Circuit match-feedback overlap was fixed and re-rendered; feedback now occupies a dedicated subtitle line.
- Existing ad-provider local-fixture coverage is retained (not live-account verification): Google SDK interception and HTTPS script/iframe fixtures, consent/optional-ad gating, separate placements and no-fill handling.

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
node tools/test-powerups.js
node tools/test-play-stats.js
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

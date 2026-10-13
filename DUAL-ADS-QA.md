# Joint advertising release QA

## Results

- **551 mocked-browser checks passed** in `tools/test-dual-ads.js`: fresh/rejected/legacy permission blocks both providers, joint acceptance loads the supplied Google and Adsterra adapters, withdrawal reloads cleanly, native no-fill falls back within its reserved height, and background updates preserve card/ad identities. Sorting was also checked to preserve the live iframe's JavaScript state without reloading its creative.
- Content and all 16 game briefing/play routes were checked at **320, 390, 768 and 1440 pixels**; no horizontal overflow or unconsented live slots. All 16 games were started and paused on mobile without requiring ads. Accepted banner/native layouts were also checked at all four widths.
- **59 UI checks passed**: search, sorting, filters, favorites, settings, saves, mobile navigation, gameplay controls and page layouts.
- **72 cookie-banner checks passed**: responsive popup, accessible-sized actions, accept/reject/settings, legacy re-prompt and playable refused-consent gameplay.
- Build/link/clean-route validation passed, and all **45 deployed JavaScript files** parsed successfully.
- Ad reward, engine, device play-stat and power-up regression suites passed.

## Scope

Ad-network scripts were mocked locally. No live paid ads were clicked and no account approval or real inventory was verified. These tests address site-managed loading, spacing and DOM behavior—not third-party creative animation, Google Auto ads layout decisions or vendor service availability. Live publisher/account/CMP setup remains necessary; see `DUAL-ADS-UPDATE.md`.

Privacy, offline, repair, recovery and error routes intentionally remain ad-free. Popunders and the unverified Social Bar are disabled in this combined-provider build.

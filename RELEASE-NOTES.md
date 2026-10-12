# Monetization & retention release

Implemented:
- Optional, consent-gated Google H5 ad adapter with loading, between-run and rewarded placements.
- Natural-break frequency limits; no active-game interstitials.
- Completed-ad-only reward, one revive per supported run, preserved score, hazard clearing and brief immunity.
- Optional ordinary display units outside the canvas, with a separate mobile viewport row.
- Installable PWA manifest, 192/512/maskable icons and content-versioned offline game cache.
- Settings gear, no-login portable save codes, validation, preview and higher-score/favorite merging.
- Per-game folder metadata, dynamically loaded modules and dependency-free automatic catalog build.
- Static clean detail/play routes, VideoGame JSON-LD, production canonical/Open Graph URLs and sitemap.
- GitHub Actions Pages workflow with repository-subpath support and public-only publishing.
- Responsive settings, accessible controls, pause on settings/tab switching, full-screen game view.
- Corrected fruit-launch miss detection and mobile Sudoku HUD/keypad spacing.
- A timed archery round now creates a genuine completion break.

Validation:
- JavaScript syntax, C++17 compilation, generated links/assets, game schema and app icons.
- Chromium checks for all 8 game pages and all 8 clean detail routes.
- Viewports: 320×740, 390×844, 768×1024, 1366×768, 1920×1080, 844×390.
- Offline game launch under a simulated /GameVerse/ repository subpath.
- Save corruption rejection and higher-score merge.
- Mock network callbacks: no SDK without consent, completed revive, dismissal, no-fill and one-revive limit.
- Mobile banner viewport separation.
- New game folder discovery updates generated catalog, pages, canonical metadata, sitemap and offline files.

Not completed by this package:
- Ad-network application/approval, publisher verification, live ad serving or revenue validation.
- A network-specific certified consent-management integration, audience/age settings or final publisher legal disclosures.
- Cross-browser/native-device testing beyond Chromium viewport emulation.
- A guaranteed installation prompt, search ranking, rich result or revenue rate.

Advertising and banners ship disabled. See README.md before enabling them.

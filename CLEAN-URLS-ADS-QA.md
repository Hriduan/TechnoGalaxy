> **Cookie request update:** see `COOKIE-CONSENT-UPDATE.md` and `COOKIE-CONSENT-QA.md` for the current banner and record format.

# Current release validation — 13 October 2026

This report covers the clean-route/Google-managed-CMP/separate-Adsterra-permission release. It is not a claim of live ad fill or account approval.

## Passed
- Build checks: all 16 game definitions/modules, HTML assets/links, schema, icons and generated service worker.
- Clean-route static checks: directory index files, base paths, page identity, canonical sitemap, old HTML query/fragment redirects and /index.html normalization.
- 61 clean-route and mocked-ad/privacy browser checks: Google standard tag initializes once on content pages; no silent Adsterra permission; explicit Allow/Refuse; separate Google revocation; withdrawal; persistence; expired/corrupt records; consent not included in portable saves; mixed Google/Adsterra chains; device-level disable; gameplay/utility exclusions; no-JavaScript policy.
- 59 existing UI checks: discovery, search, favorites, settings, save export/import, mobile navigation, game pause/resume, sound/repeat and page-width checks.
- Existing Adsterra-code browser test with mocked exact banner/native/sponsored URLs, Social Bar exclusions and hard-blocked popunders. No unexpected external provider requests or browser JavaScript errors in that test.
- Existing game/ads/upgrades/powerups/play-stats/refresh/sixteen-game/ad-config unit tests.
- Clean directory navigation and gameplay offline, including the missing-cache-document fallback to offline/index.html.
- Desktop (1440px) and mobile (390px) visual inspection of homepage/library/privacy layouts, in-flow notice, privacy dialog and lower mobile permission controls. The final notice uses matching theme styles and does not overlay gameplay.

## Preserved
All 16 original game modules and definitions, the game engine/bundle, the domain CNAME, ads.txt seller record, Google publisher ID and supplied Adsterra keys/URLs. The changed advertising logic is permission/bootstrap handling and one-time native no-fill fallback; no numeric AdSense unit IDs were invented.

## Limits
Browser advertising checks used local intercepted responses. Real creative fill, billing/impressions, account readiness and policy status were not validated. Public server-side checks of the supplied Adsterra endpoints returned empty or 403 responses in this environment, so real deployed-domain verification with current vendor Get code is still necessary. No live website deployment or AdSense dashboard modification was performed.

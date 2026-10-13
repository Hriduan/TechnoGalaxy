> **Earlier-release reference:** for current routing, ad initialization and consent controls, use `CLEAN-URLS-ADS-SETUP.md`.

# Advertising update verification

## Result
Updated repository/archive, not a claim of full live monetization readiness. The publisher's AdSense seller record and publisher ID are present. All five screenshot unit IDs are recorded as dashboard references. The latest screenshots supplied exact executable banner/native/Smartlink values; these are now integrated. Optional Social Bar is off by default; popunders are recorded but blocked in this AdSense-compatible build.

## Verified
- Build generation and integrity: 16 games, generated routes, local assets, schema, icons, offline cache.
- All dependency-free regressions from the existing GitHub Pages workflow passed (engine, ads, upgrades, powerups, play stats, refresh, sixteen-game additions, runtime ad configuration).
- Existing mocked provider browser checks passed: Google/Adsterra/web-iframe routing, consent withdrawal, device preference and no-fill behavior.
- New release browser checks: 50 routes; widths 320, 390, 768 and 1366; no page errors; no external requests before consent. Responsive/native mock creatives, player separation, manual no-fill fallback, Auto-only mode, SDK deduplication and narrow-screen fixed-banner skipping tested. Exact check count is in AD-RELEASE-QA.json.
- Separate mobile lifecycle smoke: all 16 games start, pause and resume with no browser errors or unconsented ad requests.

## Limitations / unresolved optional check
Live provider accounts, ad approval, actual delivery, policy eligibility, impressions and revenue were not tested. Screenshot Active/Approved statuses are not proof of delivery from this ZIP. A connected CMP is still required; Adsterra screenshot codes are integrated, while Google Auto ads dashboard settings remain publisher-controlled.

The existing optional `tools/test-gameplay-browser.js` did not pass in this environment: one run reported “Nitro cancellation stuck”; another reported “Fire button”. These broader short-delay input assertions were not fixed in this advertising-only update. The game's source logic was not edited. Do not read the separate passing lifecycle smoke as a claim that every gameplay/input regression passed.

## Intentional visitor-experience safeguards
No forced navigation, popunders or automatic gameplay interstitials. Social Bar is optional/off and excluded from gameplay. Smartlink is explicitly labelled sponsored. No ads on privacy/error/repair/recovery/offline pages. Player native recommendations are moved below game-related content, not alongside rapid-click controls. Player banner margin is 150px above the ad; mocked route tests confirm at least 150px distance from the arena. Blank/unconfigured slots collapse. Auto ads overlay settings must still be reviewed/disabled in the publisher dashboard as appropriate.

## Publishing
Extract into the repository root and include hidden .github/.nojekyll files. Keep unrelated repository files. Read PUBLISH-CHECKLIST.md before expecting live advertising. Ads are blocked by default until the consent integration permits them.

## Screenshot-code follow-up verification
`ADSTERRA-CODES-QA.json` records intercepted browser checks against the exact public screenshot URL/key/container and optional-format safeguards; `AD-RELEASE-QA.json` records the full route regression run. These mocks never contact real ad servers or prove paid impressions. See `ADSENSE-SETUP.md` for the dashboard and remaining CMP steps.

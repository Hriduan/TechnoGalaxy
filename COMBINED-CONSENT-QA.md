> **Latest regression:** AD-STABILITY-FIX.md and AD-STABILITY-QA.json cover the ad/tile reload-loop fix and expanded placement limits.

# Current release QA

## Passed
- Static build checks: 16 games, local links/assets, schemas, icons, clean routes, redirects and offline build.
- 72 responsive cookie-banner checks at 320, 390, 768 and 1440px.
- 46 combined-consent checks: request blocking before a choice, persistent rejection, older-choice re-prompt, dual-provider acceptance, Google privacy choices, SDK withdrawal/reload, expiry, mobile density, card filtering, narrow-screen collapse, mocked manual Google fill/no-fill and blocked-SDK fallback.
- 88 automated route/viewport audits: 44 generated sitemap routes at desktop and mobile widths; no horizontal overflow or JavaScript exceptions.
- Visual inspection of representative popup, settings, library, game, about, support, detail, genre and privacy layouts, plus the three-column tablet ad break. Consent controls remain reachable on mobile; support repair tools precede advertising.
- Core engine/gameplay, rewards, upgrades, power-ups, play statistics, refresh, sixteen-game and runtime ad configuration regression suites.

## Scope and limitations
Vendor responses were mocked; no live ad was clicked. This is not a live AdSense approval, fill-rate, regional consent or compliance certification. The publisher must supply real numeric manual AdSense unit IDs, publish/configure the required certified CMP and review dashboard-managed Auto ads. Local placement budgets do not cap external Auto ads. Earlier QA/report files describe previous releases; this file and ADSENSE-AND-COOKIE-UPDATE.md are current.

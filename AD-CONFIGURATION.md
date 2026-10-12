# Advertising / live public settings

## Fast path
1. Obtain approved publisher accounts and units. Configure the required compliant CMP/consent mechanism first; this project deliberately does not invent or assume consent.
2. Open `ad-providers.json`. Replace the public placeholders for the providers you use. Leave other providers unchanged. `enabled: true` and `defaultProvider: auto` detect valid settings and distribute configured providers across placements.
3. Publish that JSON file at the website root. JSON-only edits need no application rebuild; hosting must still deploy the edit.
4. Open a fresh page, allow advertising through the site's preference and obtain the required consent. Confirm delivery in your provider dashboard and browser network tools.

### AdSense
Use the `ca-pub-` publisher ID and numeric slot IDs for `site-top`, `site-content`, `site-bottom`, and `game-bottom`. Do not insert private API credentials. Valid slots select responsive AdSense units. Missing slots do not request ads. An already-loaded publisher ID cannot safely be switched mid-page; reload after changing it.

### Adsterra banner
Replace `key` with your public banner key. The default script URL template is `https://www.highperformanceformat.com/{key}/invoke.js`, with 300×250 sizing. Compare against the exact approved snippet in your account: if its hostname or format differs, set `scriptUrl` to its HTTPS invoke URL or adjust `scriptUrlTemplate`, width and height accordingly. A single key cannot magically support every vendor format. Script banners are isolated to their placement and gated by consent/preferences.

### Meta-labelled and custom iframe embeds
Replace `url` only with a provider-approved HTTPS web embed. A Meta app ID or placement ID alone is not a web banner integration. This adapter does not implement native Meta Audience Network; use it only if your provider offers an approved web embed. HTTPS validation is not an endorsement of an arbitrary URL.

## Runtime behavior
The page loads `ad-providers.json` via a cache-busted, `no-store` request and polls every 15 seconds by default while visible and online (minimum 15, maximum 300 seconds). This JSON is excluded from the offline precache. Changes enable eligible not-yet-live placements; they do **not** refresh already-live ads for extra impressions. Disable configuration clears placements. Failed/invalid fetches retain the last successful settings. Set `enabled: false` to disable all providers.

A normal request can still be served late by a hosting/CDN cache; deploy and cache-control remain host responsibilities. The browser cannot guarantee zero-latency delivery. Account/site approval, consent, policy, geographic inventory, network state and ad blockers remain independent requirements. Placeholder spaces remain labelled; no fake ad delivery or forced request fallback.

## Consent and legacy integration
Existing GameVerse consent/preference callbacks remain the gate for provider requests. Connect your compliant CMP to that integration rather than setting consent true by default. Search `setConsent` in `assets/js/ads.js` and inspect the current adapter before integrating a CMP. Some regions/providers impose additional requirements; use the provider's official setup.

For existing advanced configuration in `site.config.json`, set runtime JSON `mode: legacy` and rebuild. Otherwise runtime settings intentionally override legacy provider flags. No rewarded provider SDK has been added: new runtime settings leave rewarded ads off, and unlimited free restarts never require an ad.

## Validation
Run `node tools/test-ad-config.js` and `node tools/test-ads.js`. `tools/test-ad-providers.js` tests mocked SDK/iframe paths and consent handling in a browser. Mock success is not evidence of approval, impressions or revenue from a real account.

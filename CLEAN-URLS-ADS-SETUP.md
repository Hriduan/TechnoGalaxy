> **Current release:** Read `DUAL-ADS-UPDATE.md`. Its joint v3 AdSense + Adsterra consent and placement behavior supersedes older ad/consent descriptions below.

# Clean URLs and privacy-aware ads — 13 October 2026

This is the current deployment guide. It supersedes the consent-bootstrap instructions in the earlier privacy-only and Adsterra-integration reports.

## Deploy the complete ZIP
Extract and push/upload the archive contents to the existing repository/site root, replacing corresponding files. Preserve .github, .nojekyll and CNAME. No enclosing folder is included. Do not upload only index.html: all regenerated directories, immutable assets and sw.js must be deployed together. GitHub Actions rebuilds _site from the included source pages and tools.

Wait for the existing GitHub Pages deployment to finish, then open a private/incognito window. An already-installed service worker can briefly show the previous build until its replacement activates; reload after deployment if needed. Never interrupt a running game merely to refresh ads.

## Public routes
- Home: https://game-verse.live/
- Library: https://game-verse.live/games/
- About: https://game-verse.live/about/
- Support: https://game-verse.live/support/
- Privacy policy: https://game-verse.live/privacy/
- Offline help: https://game-verse.live/offline/
- Repair: https://game-verse.live/repair/
- Existing individual games: /games/<slug>/ and /games/<slug>/play/

Root *.html pages are small compatibility redirects. They preserve query strings and fragments with JavaScript, while offering a normal link/meta-refresh fallback without JavaScript. /index.html becomes /. Navigation, search, canonical URLs and sitemap entries use clean directory routes. This is a static GitHub Pages implementation, not a claim of server-side HTTP 301 redirects. Physical index.html files are still necessary inside deployment directories.

The privacy.html URL previously entered in AdSense still redirects to the policy. Update the dashboard's policy URL to https://game-verse.live/privacy/ and save/publish the site details after deployment.

## Why ads were blocked
The public ad-providers.json had Auto ads enabled and a real publisher ID, but all network requests were behind requireConsent: true. The original archive had no connected CMP callback to release that gate. Publishing a message in the AdSense dashboard did not by itself call GameVerseAds.setConsent or initialize Google's ad SDK.

## Google AdSense: current initialization
The adapter now uses Google's standard async AdSense tag for ca-pub-1892650351429755 on eligible content pages. This lets Google initialize and manage its published certified consent message and applicable advertising requests. It is loaded once per document, uses the configured Auto ads flag, and does not fabricate manual slot IDs. Google owns its consent/region decisions; the site does not infer consent from IP location or pretend a custom banner is a Google-certified CMP.

The new googleManagedConsent: true setting means permission to initialize Google's standard tag with Google's own messaging integration. It is NOT permission for another ad vendor. requireConsent remains true for third-party adapters.

Google Auto ads is not bootstrapped on active game/player or privacy/offline/repair/recovery/error pages. In AdSense, also maintain Page exclusions for /privacy/, /offline/, /repair/, /recover/, /play/, all /games/<slug>/play/ pages, and their old aliases. Keep intrusive overlay/vignette formats off on a game-focused site. The code cannot change your dashboard exclusions or force inventory to fill.

Privacy and cookie settings now opens a shared settings dialog. Its Google button opens Google's revocation API when available. From pages where Google's tag is deliberately not initialized, it takes you to the home page with a temporary privacy=1 parameter; the parameter is removed after Google's API becomes ready and its message opens. If Google is blocked or unavailable, a truthful status is shown instead of manufacturing consent.

The local “Turn off optional ad requests” preference and an ads-off=1/ad-free session still suppress initialization. To test normal ads, use a fresh browser session with that preference off and without an ad blocker. Do not click your own ads.

## Adsterra: explicit, separate permission
The existing banner/native keys and supplied script URLs remain configured. The current cookie request replaces the previous in-page Adsterra block. It offers Accept cookies, Reject optional and Cookie settings. Accepting optional cookies includes Adsterra permission; Google consent stays separate. On game pages the request is kept in flow above the arena so it never covers controls. No Adsterra script, iframe, social script or sponsored link is activated before permission. Basic play always works without consent.

The privacy settings dialog explains Adsterra's purposes and links to its policy. It has equal-style Allow/Refuse controls and a current-status summary. The choice is stored in gameverse-cookie-consent-v2 for at most 180 days. It is not included in portable save codes. Withdrawing Adsterra permission removes its rendered units and blocks future requests. A Google choice does not change Adsterra permission, and allowing Adsterra does not set Google consent.

This site-specific Adsterra control is not advertised as a certified IAB CMP. Review the vendor's requirements, partner disclosures and your legal obligations. If Adsterra requires a particular vendor-aware CMP or signal in a region, use that supported integration; do not spoof TCF strings or turn the gate off.

Native units are kept below content/game controls. An empty native script gets a one-time fallback to the configured chain instead of being treated as a filled ad indefinitely. Filled units are not automatically refreshed for extra impressions. Popunders remain blocked and Social Bar stays disabled.

## What cannot be guaranteed by a ZIP
A published privacy message does not prove AdSense Sites status is Ready. Google can withhold ads for review, policy restrictions, ad-serving limits, lack of inventory, traffic quality, blocking or timing. Verify Sites → game-verse.live → Ready, Ads → Auto ads ON, and any account Policy center notices. The archive preserves the valid ads.txt seller record.

Direct server-side probes of the supplied Adsterra endpoints returned empty or HTTP 403 responses from this testing environment; that does not establish how they respond to a real visitor. The existing keys/URLs were not replaced with guessed codes. If units remain empty after opt-in on the deployed domain, obtain the latest script src/key/container from Adsterra's Get code for this same website, and compare/update ad-providers.json. Confirm units are active, the domain is approved, your browser is not blocking the provider, and the vendor permits the format.

This release fixes the code-level initialization/consent deadlock and enables permitted requests. It does not guarantee a paid impression, approval, RPM, or real creative fill. No dashboard state was changed and no live deployment was performed here.

## Validation and diagnostics
- node tools/build-catalog.js
- node tools/check-build.js
- Browser test: serve _site locally on port 8766 and run tools/test-clean-ads.js with Playwright and CHROMIUM_PATH set.
- The mock tests initialize Google before third-party permission, exercise Google revocation, load Adsterra after its opt-in, and verify refusal/withdrawal, reload persistence, device-disable, clean redirects, search and no-JavaScript privacy access.
- In your own browser's developer console, GameVerseAds.getStatus() reports SDK loaded/failed, separate third-party permission and the device-disable state. “SDK loaded” is not a claim that an ad impression was served.

## Official references
- Standard AdSense code: https://support.google.com/adsense/answer/9274634
- Published European messages require the AdSense code on the site: https://support.google.com/adsense/answer/10960768
- Privacy & Messaging JavaScript API: https://developers.google.com/funding-choices/fc-api-docs
- Auto ads setup: https://support.google.com/adsense/answer/9261307
- AdSense site readiness: https://support.google.com/adsense/answer/12169212
- Adsterra privacy policy: https://adsterra.com/privacy-policy/

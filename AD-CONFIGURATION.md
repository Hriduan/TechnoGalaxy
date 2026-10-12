# Advertising: edit one file

All publisher IDs, placement keys, provider URLs and enable/disable switches live in **`site.config.json` → `ads`**. Do not edit generated `assets/js/site-config.js` or individual game pages.

After changing this one file, run `node tools/build-catalog.js` and deploy `_site/`, or push to `main` and let the included GitHub Pages workflow rebuild automatically. Keys are public browser identifiers—not passwords or API secrets.

## Current defaults

- `enabled: false`, `placeholders: true`: labeled placeholder spaces throughout the normal site pages and below every game; no network SDKs or live ad requests.
- Top, content and bottom slots on content pages where the layout permits. Games have a game-bottom and site-bottom slot, never an overlay on the canvas.
- Recovery/404 pages remain ad-free. Offline pages can show placeholders, but offline browsers never request live ads.
- `testMode: true` applies to Google test requests only. Other providers need their own test credentials/settings.

## AdSense

1. Set `ads.enabled: true` and `ads.providers.adsense.enabled: true`.
2. Put your approved `ca-pub-...` ID in `providers.adsense.client`.
3. Fill `providers.adsense.slots` with the separately approved display slot IDs for each placement. Leave an ID blank to keep that placement as a placeholder.
4. Connect the appropriate consent-management platform. Only its approved permission callback should call `GameVerseAds.setConsent(true)`. On withdrawal, call `GameVerseAds.setConsent(false)`; this removes displayed units. Already-downloaded scripts cannot be unloaded or undo earlier requests, so use the provider's required revocation API too.
5. Validate with test requests; switch `ads.testMode` to `false` for production only after approval and testing.

Display and H5 readiness are separate. `ads.rewardedEnabled` remains false. Enable it only with an approved Google H5 account and after validating completed-ad callbacks. Script/iframe providers do not grant rewarded revives. No automatic preroll or interstitials are added.

## Adsterra or a script-based web provider

The `adsterra` entry uses an isolated script adapter:

- Set its `enabled` to true.
- Copy the exact HTTPS script URL from your approved banner code into `scriptUrl`.
- Copy its public key into `options.key`, and copy its required format, width, height and params into `options`.
- Set matching outer `width` and `height` dimensions.
- Keep `globalName: "atOptions"` for code that uses that global. Another provider can specify its own simple global name.
- Route placements to it using `ads.placements[placementName].provider: "adsterra"`.

Provider scripts run inside sandboxed ad iframes rather than modifying the game document or sharing per-unit global options. Some providers may reject sandboxed or iframe-hosted units; this must be verified with the actual provider account. The adapter is intended for approved banner embed code, not popunders or scripts that require top-level navigation. Units that do not fit remain placeholders; previously mounted fixed-size units fall back to placeholders if the screen shrinks too far.

## Meta Ads and iframe-based providers

The `metaads` entry is an **unconfigured web-iframe integration point**, not a native Meta Audience Network SDK. An app-only SDK cannot be made into a browser ad by adding a key. If your provider supplies an approved HTTPS web embed, put its URL in `providers.metaads.url`, set the dimensions, enable it and route a placement to `metaads`. Otherwise, leave it disabled. Account eligibility and actual web support must be confirmed with the provider.

The `custom` entry works the same way. No fake Meta endpoint or invented publisher ID is included.

## Multiple providers at once / add another provider

Each placement selects its own provider. Blank `provider` means use `ads.defaultProvider`. For example:

```json
"site-top": {"enabled": true, "provider": "adsense", "label": "Top banner"},
"site-content": {"enabled": true, "provider": "adsterra", "label": "Content banner"},
"site-bottom": {"enabled": true, "provider": "custom", "label": "Bottom banner"}
```

Add a new uniquely named entry under `ads.providers` with `type: "iframe"` and a HTTPS `url`, or `type: "script"` with `scriptUrl`, `globalName` and `options`. Then select that name in a placement—all in the same file. Existing script placements can override key fields using `placements[name].keys`, or override provider fields via `placements[name].options`. A placement can override an AdSense slot using `placements[name].slot`.

Provider-specific SDKs beyond these two generic web adapters require custom implementation and testing; there is no universal API for every ad network.

## Safety / troubleshooting

- Live ads require all of: global enablement, provider enablement, valid settings, online state, consent, and the optional-ad preference not disabled.
- Initialization is lazy and asynchronous. It never delays starting or restarting a game.
- Missing/invalid settings, SDK loading failures, detected AdSense no-fill and synchronous errors preserve placeholders. Script/iframe no-fill reporting depends on the provider: an iframe load is not proof that an ad filled, and cross-origin contents cannot be inspected generically.
- Failed/no-fill units are not repeatedly requested on resize. Reload to retry; enable/revoke consent through your CMP as appropriate.
- `placeholders: false` hides unused spaces rather than making fake ads. `placements[name].enabled: false` removes that placement entirely.
- Keep Google auto ads/anchors/vignettes and provider popunders disabled on game pages. The application cannot control features separately enabled in a provider dashboard.
- Supply your real privacy notice, consent UI, seller records (`ads.txt` at the required origin location), account approvals and age/privacy settings before live deployment.

No live ad account or key was supplied. Provider routing was tested using intercepted local fixtures; account approval, revenue, live fill and real-device SDK compatibility have not been verified.

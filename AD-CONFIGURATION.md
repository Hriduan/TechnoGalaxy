> **Current release:** Read `DUAL-ADS-UPDATE.md`. Its joint v3 AdSense + Adsterra consent and placement behavior supersedes older ad/consent descriptions below.

> **Earlier-release reference:** for current routing, ad initialization and consent controls, use `CLEAN-URLS-ADS-SETUP.md`.

# GameVerse advertising configuration — screenshot codes integrated

## Current Adsterra status
300×250 banner and Native Banner use the exact supplied keys/URLs; the Native Banner adapter now supports the suffix-free `/21/<key>` URL and explicit container ID. Smartlink is a clearly labelled sponsored link that opens only on an intentional click. These three are configured ON, but provider requests/link display still require permitted consent. Social Bar has an optional single-load adapter, default OFF and excluded from player/utility pages. Popunder code is recorded only and never executed in this AdSense-compatible build: Google prohibits AdSense on sites triggering popunders. See `ADSENSE-SETUP.md`.


## What this release includes
- Publisher `ca-pub-1892650351429755` and exact root `ads.txt` record supplied by the publisher.
- Auto ads SDK support on content/catalog pages, once consent is granted. Enable Auto ads separately in AdSense; the publisher ID does not enable dashboard settings or prove approval.
- Responsive manual display slots at top/content/bottom on content pages. Player pages have a below-controls banner and native recommendations below related content. A fixed 300×250 ad is skipped if it cannot fit; it is never shrunk or clipped.
- Native Banner routing on content pages and below player content, using a single native container per key per document.
- No Auto ads SDK requests on player, privacy, offline, repair, recovery or error pages unless a configured manual Google unit is explicitly mounted on an eligible player page. Utility pages have no ad slots.
- Explicit consent gating by default, labelled placements, lazy manual slots, no forced clicks or automatically refreshed live units, and no fake impressions.
- No popunders or automatic gameplay interstitials. Social Bar is optional and OFF by default; its creative behavior is provider-controlled, so review it before enabling. Smartlink is never substituted for navigation/game controls. No revenue guarantees.

## Required public provider values
Edit `ad-providers.json`; no rebuild is required for configuration-only changes, but redeploy it.

| Provider field | Required value |
| --- | --- |
| `providers.adsense.client` | Already set: `ca-pub-1892650351429755` |
| `providers.adsense.autoAds` | `true` supports the SDK; you must also enable Auto ads in the dashboard |
| `providers.adsense.slots` | Numeric `data-ad-slot` values from real AdSense display units; not publisher/account IDs |
| `providers.adsterra.key` | Already set from screenshot: `63567bb02f6a56d6d28c012dd5596f1d` |
| `providers.adsterra.scriptUrl` | Already set: exact `https://bauval.org/22/…` screenshot URL, not the old template |
| `providers.adsterraNative.scriptUrl` / `containerId` | Already set: exact `https://bauval.org/21/…` URL and matching `container-aaf1199c3a069d7595f05dfd818697ec` |

Adsterra screenshot reference: website 6119553 (Approved); Popunder_1 31706966; NativeBanner_1 31706967; SocialBar_1 31706968; Smartlink_1 31706969; 300x250_1 31706970 (shown Active). These numeric IDs are dashboard references only. They cannot be converted into executable script keys, URLs or Google ad slots. The subsequent Get code screenshots supplied the actual public integration values now used in this release. Do not share passwords, login cookies or API secrets.

Unconfigured values containing `REPLACE` are safely ignored. Only configured eligible providers participate in routing. Native Banner is preferred for the content/native positions; responsive Google/manual ads and configured display providers are fallbacks. Routing order is not a guarantee of highest earnings.

## Privacy / CMP prerequisite
`requireConsent: true` in the runtime and static settings blocks all provider requests until an external, properly configured consent-management integration grants permission. No CMP has been installed or verified from the supplied files. A Google publisher ID and consent text alone are not sufficient.

Connect the appropriate CMP callback to `window.GameVerseAds.setConsent(true)` only when that CMP permits the selected providers. On withdrawal, call `setConsent(false)`. If the callback occurs before the adapter loads, wait for the adapter and then pass the authoritative current decision. Do not hard-code approval or equate a device preference with consent. Google Auto ads is document-level: already loaded third-party code cannot be fully unloaded; after withdrawal or disabling it, apply the CMP's revocation handling and reload to clear the document. Manual placements are removed by the adapter. Regional/vendor-specific choices may require a more granular integration than this all-provider gate.

A Google Privacy & messaging configuration alone does not release this website's external gate. Wire a suitable independently initialized CMP. Keep the gate on unless a reviewed integration handles all necessary consent requirements before provider requests.

## Auto ads dashboard safeguards
In AdSense, review game-verse.live, enable Auto ads, use the preview and excluded areas/pages. Prefer modest in-page density; disable anchor, vignette and other overlay formats if they interfere with visitors. Exclude gameplay and utility URLs in the dashboard as an additional safeguard. Code here does not control every server-side Auto ads setting. Review manual and Auto ads together to avoid overcrowding.

## Deployment and verification
See `PUBLISH-CHECKLIST.md`. Run the build, unit regressions and mocked browser release tests. Browser mocks validate integration/layout, not real account approval, inventory, impressions, fill rate or revenue. Real delivery still depends on account/site approval, actual codes, consent, dashboard settings, connectivity, inventory and ad blockers.

## Optional formats and withdrawal
Set `providers.adsterraSocial.enabled: true` only after reviewing its actual overlay behavior and policy/consent requirements. It never loads on player/utility pages and is loaded at most once per document. A loaded third-party script may retain event handlers or creatives; after disabling or withdrawing consent, reload the page and use the CMP’s revocation handling. Manual slots and the sponsored link are removed immediately by the adapter. Popunder stays blocked even if its JSON enabled flag is changed.

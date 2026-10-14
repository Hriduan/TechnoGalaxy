> **Current status:** owner-supplied AdSense publisher ID and `ads.txt` seller record are configured; approved AdSense ad units and real CMP setup are still missing, so AdSense is disabled. Adsterra banner configuration is retained behind consent; native is paused. See `ADSENSE-AUTHORIZATION.md` and `ADSTERRA-SUPPLIED-TAGS.md`.

# First-visit consent and display ads

## Included behavior
A responsive, native-dialog panel appears without a valid saved decision. It has a highlighted Accept button, equally usable Reject button, Manage choices, separate unchecked AdSense/Adsterra selections, privacy/terms links, keyboard support and no reading paywall. Escape rejects optional advertising. The footer and privacy notice reopen settings. A versioned local-storage record lasts at most 180 days; invalid, expired or changed vendor configuration causes a new decision. Detected GPC/DNT signals keep optional ads blocked.

The local record is a first-party preference, not a certified consent platform, universal legal proof or an IAB TCF consent string. It does not replace the appropriate purpose/vendor information or required certified CMP. No fake `__tcfapi`, fabricated TC string or invented Adsterra vendor ID is included in production code.

The AdSense publisher ID is configured but its adapter is disabled pending real ad units and CMP setup. The Adsterra banner is configured but blocked by the unconfigured CMP gate. Clicking Accept saves a choice; it cannot create missing units, invent authorization or earn revenue from a placeholder.

## Certified-CMP gate is mandatory in this implementation
Before any live ad initialization, the loader requires:
1. A current local opt-in for the named provider, without a conflicting browser privacy signal.
2. An enabled, valid owner-configured ad unit for that placement.
3. A real CMP callback via `window.__tcfapi`, with loaded status and a completed/loaded choice event.
4. The CMP ID matching `ads.cmpApprovedId`, with `ads.cmpCertificationVerified=true` only after the operator verifies current Google certification. These flags are operator verification, not automatic certification checks.
5. The real CMP determines `gdprApplies=false`, OR if true, a real TC string, the configured vendor's consent and consent for purposes 1, 3, 4 and 7. Unknown applicability is blocked, not guessed from IP/browser language. The provider still must obey its complete CMP/purpose configuration. This strict gate may block situations in which another lawful integration could serve ads; it never bypasses consent for extra inventory.

Google requires a certified CMP integrated with TCF for personalized ads in the EEA, UK and Switzerland: https://support.google.com/adsense/answer/13554116?hl=en . The supplied local panel is not certified. This project conservatively applies its CMP gate globally to avoid pretending it knows a visitor's location. Install a currently certified CMP/Google Privacy & messaging message following the actual provider instructions. No CMP bootstrap script or vendor authorization is fabricated or installed here. `googlefc.showRevocationMessage`, if supplied by a real installed Google consent message, can reopen it; an owner-supplied `TG_OPEN_CERTIFIED_CMP` hook may open another installed CMP. Neither hook grants consent itself.

## Configure AdSense only after account/provider approval
In `src/config.json` → `ads.adsense`, set `enabled=true`, your actual `ca-pub-...` client ID and a `slots` map of placement name → approved unit ID. An optional `default` unit can cover appropriate placements; use provider-approved unit reuse/configuration. IDs are public ad configuration, not AI credentials. The supplied publisher ID is `ca-pub-1892650351429755`; real display-unit IDs are still needed. Google vendor ID 755 is a vendor identification, not a publisher account ID or a certificate.

Supported fixed creative envelopes are 728×90 or 320×100 banners, and 300×250 or 250×250 rectangles, only where the container fits. Narrow banner containers that cannot fit a supported size do not initialize an ad. Reserve the provider-approved size and test real creatives; do not force auto-growing ad code into the fixed-height layout. The AdSense script loads at most once after allowed consent and viewport eligibility. Each selected placement initializes once; no auto-refresh or unfilled-ad waterfall is used.

## Configure Adsterra only after reviewing the actual approved banner code
Set `ads.adsterra.enabled=true`, the real CMP vendor ID from the approved consent setup (if applicable), and explicit approved display-unit definitions. The `slots` entry for a placement contains `{key, scriptUrl, width, height}`. The key must be the real 32-character unit key; `scriptUrl` must be HTTPS on an explicitly approved provider host, include that key and match exactly the approved `/<key>/invoke.js` path or the new `bicea.org/22/<key>` banner path. Default allowlisted hosts are `www.highperformanceformat.com` and `www.profitabledisplaynetwork.com`; validate the provenance of your actual snippet, do not broadly trust arbitrary ad-host URLs. A matching fixed size must fit the placement; otherwise it is left unfilled.

Use `ads.placementNetworks` to choose `adsense` or `adsterra` for each `data-ad-slot`, with `ads.defaultNetwork` as the fallback assignment. This is a placement selection, not simultaneous ad stacking, refresh or a provider-demand waterfall.

Only display banners are supported. The Adsterra adapter creates an opaque-origin sandboxed iframe with scripts and explicit user-activated top navigation allowed; it does not grant same-origin privileges, popups, automatic top navigation or parent DOM access. Some network creatives may be incompatible. The release test browser did not fetch the external mocked Adsterra script from this opaque sandbox: consent gating, safe URL/frame construction and withdrawal were verified, but **actual Adsterra delivery is unverified**. Do not remove the sandbox or enable popunders/social bars as a workaround. Before activation, test your real approved snippet with the provider; if it needs broader permissions, keep Adsterra disabled until an appropriately reviewed compatible integration is available.

## Withdrawal and data
Changing a choice is as easy as acceptance. Local or real-CMP revocation stops new initialization; already loaded ad code triggers a reload when permission is withdrawn, because JavaScript cannot be reliably unloaded. This cannot retract information already sent or clear other domains' cookies. Explain provider retention, rights and controls in actual disclosures. The local panel is not an analytics opt-in and does not authorize unnamed future vendors.

## Remaining launch work
- Supply actual publisher/unit IDs and an installed verified certified CMP.
- Identify all actual partners, vendor IDs, purposes, privacy links and retention arrangements; verify Adsterra consent integration rather than guessing its vendor ID.
- Publish operator identity and a working privacy contact; current contact guidance is not a submission endpoint.
- Obtain applicable provider approvals and review regional/age-related requirements. This code is not legal advice or universal compliance certification.
- Test actual filled, unfilled, denied, withdrawn, expired, blocked and slow-network states, including sandbox compatibility and narrow mobile sizes. Recheck CLS/LCP/INP, accessible controls, reading completion and network requests. More ads do not guarantee higher earnings or unchanged retention.

No live ad account, paid model, tracking request, real CMP approval or real ad impression was used in release tests.

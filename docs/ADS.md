> **Current multiple-ad update:** Owner-supplied responsive display unit `7642305346` is now configured alongside Auto ads. See [placement plan and upload guide](MULTIPLE-ADS-SETUP.md). Earlier references below to an empty manual-unit map or Auto-ads-only setup are historical. Consent and provider-fill limitations still apply.

> **Advertising update:** See [current delivery guide](AD-DELIVERY-FIX.md). It supersedes older claims below about disabled AdSense, manual-unit requirements, a global CMP-ID gate or an Adsterra sandbox wrapper. Publishing/private-runner instructions are unchanged.

> **Superseded activation guide:** Read `FREE-ONLY-SETUP.md` and `CONSENT-AND-ADS.md` for the current free-only publisher and mandatory consent/CMP-gated ads. Earlier content below is historical where it conflicts.

# Mint Prism — advertising reservations and activation

## Current state: no live advertising
Every generated HTML page includes at least one clearly labeled reservation. These are placeholders only: no provider script, ad request, cookie, impression or revenue. No slot IDs were supplied. `src/config.json` controls whether reservations render. Do not describe this ZIP as monetized or provider-approved.

## Bounded inventory, not unlimited density
- Long articles: six desktop reservations — after the cover, after complete sections 4 and 8, a non-sticky sidebar, after the reading/source area, and the page closing position following the related-reading/follow sections. Mobile hides the sidebar: five. Only two are inside the main reading body, separated by four complete sections.
- Home: after the featured story, after six visible collection cards, and closing. A second collection reservation becomes relevant only if at least 18 stories are visible.
- Archives: an in-feed full-width row after six cards when more follow; closing reservation. Smaller collections have just the closing position.
- Updates: after the RSS panel, collection breaks after cards 6 and 18 when more follow, closing reservation.
- Information/policy pages: desktop sidebar plus closing. Mobile hides the sidebar.
- Topics index, 404 and legacy redirect fallback HTML: closing reservation. Instant redirect pages are not revenue opportunities; the reader is immediately taken to the actual article.

There are no ads before the primary title or cover, inside paragraphs, inside diagrams, inside the table of contents or next to action buttons. No popups, popunders, interstitials, overlays, sticky takeovers, autoplay, automatic refresh, misleading sponsored stories or fake ad clicks. Ads are not disguised as content. Short pages intentionally have fewer placements.

## Sizes and layout stability
- Banner: 100px reserved creative height plus fixed labeling/padding; responsive width inside the content container.
- Main-body rectangle: 250px reserved creative height; a responsive provider creative must fit within the available width. Do not insert fixed 728px creatives on mobile.
- Desktop sidebar: 250px reserved creative height, hidden at widths up to 860px. It is not sticky.
- Full-width in-feed rows never split an article card. Filtered/empty collections hide reservations whose minimum visible-story count is unmet.

`data-ad-slot` identifies a placement and `data-ad-mount` is its creative container. IntersectionObserver marks slots within 200px as `data-ad-ready="true"`. This is an eligibility marker only, NOT an ad request, network event or consent. Filled creatives must retain the reserved geometry; do not expand it over reading content. Do not duplicate initialization or refresh on scrolling. Empty-slot handling must avoid unexpected layout shifts.

The footer's **Hide ad placeholders** control stores only `tg-ads-hidden` on this device. This hides reservations; it is NOT a consent record. The interface and disclosures must be revised if actual provider behavior is different.

## Before activating a network
1. Obtain approved provider code and individual slot IDs. Verify ownership and provenance; never expose API keys or unrelated credentials.
2. Confirm allowed responsive sizes, publisher policies, content eligibility and density rules. This project does not certify legal or ad-network compliance.
3. Update privacy disclosures and implement required consent/withdrawal controls before relevant scripts or requests. Where applicable, use a suitable CMP, including Google-certified requirements when relevant. Consent must not be inferred from scrolling, a ready marker, hiding placeholders or continued use.
4. Load one approved script lazily after applicable consent. Only initialize eligible visible placements, once. Avoid loading desktop sidebar inventory on mobile. No provider code is included in this ZIP.
5. Test real filled, unfilled, blocked, slow-network and consent-denied states on mobile and desktop. Measure CLS, LCP, INP, viewability, reading completion, return visits, engagement and revenue. The supplied browser tests validate reservations, not unknown future creatives.
6. Reduce placements if engagement or performance degrades. More ads do not guarantee more revenue; no design guarantees unchanged retention. Compare settings with real, privacy-respecting measurements rather than manufacturing earnings projections.

Prefer sustainable, reader-friendly monetization over adding arbitrary inventory. `ads.enabled=false` removes all reservations on rebuild without changing the articles.

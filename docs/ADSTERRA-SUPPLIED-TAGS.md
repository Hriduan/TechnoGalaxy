# Supplied Adsterra tags — exact status

## Configured banner (still behind consent)
The user-supplied 300×250 `atOptions` banner uses:
- Public unit key: `4ed24a8172e21a1539492270f947efd2`
- Script: `https://bicea.org/22/4ed24a8172e21a1539492270f947efd2`

Configured at `article-section-4` and `page-close`. The first eligible, sufficiently wide location initializes it; the same key is never initialized twice on one page. `page-close` has a 250-pixel creative reservation so loading does not expand a short banner slot. A 300-pixel banner is **skipped**, never cropped/scaled, if the available content width is less than 300 pixels. A skipped narrow placement can become eligible after a viewport resize, still with at most one initialization per page. Existing other reservations are not automatically filled by repeating this key. No autoplay, popup, sticky layer or auto-refresh is added.

`ads.adsterra.enabled=true` means the adapter is configured, **not** that live ads are already authorized/working. The real certified-CMP gate remains unconfigured (`cmpApprovedId=null`, `cmpCertificationVerified=false`, vendor ID not invented). Accept alone cannot bypass that gate. To serve ads, install/configure a real suitable consent provider, confirm the actual provider/vendor/purpose integration and perform compatible real delivery QA. The local panel is not a CMP certificate. In regions requiring a registered vendor consent, do not invent a numeric vendor ID or fabricate TCF data; if the provider is not supported by the current consent adapter, keep it blocked and arrange an appropriate reviewed integration.

## Native container tag — prepared, paused
- Key: `2eda836bfd3e92d1bec1f8b77bffb565`
- Script: `https://bicea.org/21/2eda836bfd3e92d1bec1f8b77bffb565`
- Required container: `container-2eda836bfd3e92d1bec1f8b77bffb565`

The adapter supports this exact `/21/<key>` path, async script and container inside its sandbox. The unit is stored under `ads.adsterra.slots.article-after-reading`, **enabled=false**. The provisional 300×250 envelope has not been verified against its real layout; do not activate it unless Adsterra confirms the native layout fits without clipping or hidden content and sandbox delivery works. You may need a different placement/envelope from the provider; changing code does not establish approval. Native tags are once per page. Native code may depend on parent styles/access and fail inside this sandbox; no compatibility is claimed.

## Supplied but NOT executed
- Direct link: `https://arwf.org/4/241f8a0c75984eef5f9f04d162d4dfc8`
- Unidentified script: `https://bicea.org/14/ed309056cfdf028a08eab7f6783a593f`

Their purpose/behavior could not be verified. They have not been attached to navigation, article links, ordinary clicks or page loads. Do not assume a path number proves whether a tag is a popunder, social bar or other format. Ask Adsterra to identify the exact formats and whether they introduce popups, overlays or redirects. This preserves the prior reader-first/no-unexpected-navigation requirement.

## What was and was not tested
Static retrieval of the three bicea scripts returned HTTP 200 with **empty bodies** in the preparation environment. No scripts/creatives were executed by that inspection; it cannot prove a tag's behavior, approval or live delivery. Local browser tests intercept external requests and inspect fixed-size frame construction, consent gating, one-use enforcement, native container markup, narrow-screen behavior and withdrawal. Neither those fixtures nor the empty responses prove live ads or earnings.

The opaque iframe permits scripts and explicit user-activated navigation only. It does not permit same-origin privileges, popups, automatic top navigation or parent-page DOM access. Never remove those protections solely to make unverified code run. Test approved real creatives in a controlled, provider-compliant environment; do not click your own ads or manufacture impressions.

Official format documentation:
https://help-publishers.adsterra.com/en/articles/5210780-adding-ads-to-a-static-html-site

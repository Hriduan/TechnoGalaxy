> **Latest stability release:** see [AD-STABILITY-FIX.md](AD-STABILITY-FIX.md) for the storage-event flicker fix, retained ads and expanded placement behavior.

# Combined advertising consent and expanded placements

This is the current release guide. Earlier ad/cookie reports in this repository describe previous versions and may contain superseded behavior.

## What changed
- The existing **Accept cookies** button now explicitly permits advertising cookies/device data for **Google AdSense and Adsterra together**, for delivery, personalization where permitted, measurement and fraud prevention.
- Reject optional blocks both providers. No vendor advertising script is loaded before a valid combined choice.
- Cookie settings includes both providers' explanations, privacy links, the combined current choice and Google's additional privacy control.
- A new scoped v3 browser record lasts up to 180 days. Existing Adsterra-only choices are not silently expanded; visitors are asked again.
- Withdrawal removes controlled ad units and reloads if a page-level advertising SDK has started. Cookies already set by vendors are not deleted by this code.
- The privacy policy now matches the combined choice.

## More placements, not unlimited ad density
- New in-content placements at section boundaries and after complete card groups in long libraries, with added four-card opportunities rounded to whole rows and all older eight-card boundaries retained.
- Shared code covers home, library, genres, about, support, game detail and gameplay routes, including legacy HTML redirects and clean URLs.
- Controlled slot budgets: at most **8 desktop / 6 mobile** on content pages, **4** below gameplay; short pages get fewer.
- About 320px desktop / 600px mobile of content separates eligible placements. Filled units are not refreshed or moved on resize.
- Slots load near the viewport, reserve space while loading, collapse when unavailable, and skip fixed-width units that do not fit.
- The existing game banner is moved outside the arena layout. Additional candidates remain below gameplay and away from touch controls.
- Support quick-repair tools appear before the first ad. Privacy, offline, repair, recovery and error pages remain ad-free. Social overlays stay disabled and popunders remain blocked.
- Filtering a library recreates only the relevant row breaks and cleans up detached units.

## Required publisher configuration
1. Deploy the complete archive or use the included GitHub Pages workflow. The generated root files are ready for static hosting.
2. Verify your AdSense site approval and publish Google's consent message. A site popup is **not** a Google-certified CMP and never fabricates TCF/vendor consent. Google may present a further message after the site's combined Accept.
3. In **AdSense → Ads → By site**, review Auto ads: keep ad load low, disable anchor/vignette/other overlays, exclude gameplay, privacy and recovery/utility URLs, and remove placements near navigation/play buttons. **The local slot budget does not control Google's dashboard-managed Auto ads.** For fully predictable density, turn Auto ads off in the dashboard and use manual units.
4. To serve Google ads in the explicitly positioned slots, enter your real numeric AdSense unit IDs in `ad-providers.json` under `providers.adsense.slots`. There is a new `site-inline` placement. Existing placeholders are deliberately not replaced with invented IDs. Adsterra remains the fallback where configured.
5. Confirm the supplied Adsterra banner/native scripts are current and approved for multiple placements. Prefer distinct approved banner units if required by the provider; native containers are still limited to one per key per document.
6. Test real serving on the deployed domain without an ad blocker, including regional CMP behavior. The included QA mocks vendor responses; it does not verify revenue, approval, fill rates or provider-controlled creative behavior. Never click your own ads.

## Verification
- `node tools/build-catalog.js && node tools/check-build.js`
- Serve `_site` locally, then run `node tools/test-combined-consent.js` and `node tools/test-cookie-banner.js`.
- Combined tests cover no requests before choice, persistent rejection, old-record re-prompt, acceptance, Google settings, withdrawal, responsive budgets, filtering, narrow-screen collapse, expiry and playable refused-consent games.

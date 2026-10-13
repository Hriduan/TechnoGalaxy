# Joint AdSense + Adsterra release

This file supersedes the advertising/consent behavior described in earlier release notes. The ZIP contains a directly deployable website plus the editable sources and build/test tools.

## Implemented

- The existing **Accept cookies** button now grants the site's advertising permission for **Google AdSense and Adsterra together**. Both providers are blocked before this choice. **Reject optional** blocks both. Privacy settings offer the same joint accept/reject choice, plus Google's additional controls.
- Consent is version 3 (`gameverse-cookie-consent-v3`), with both provider names, a timestamp and a 180-day lifetime. Previous Adsterra-only v1/v2 permission is not silently broadened: existing visitors receive the revised request. Consent stays device-local and is not part of a save-code export.
- Withdrawing active permission reloads a clean document so already-loaded vendor scripts cannot continue making background requests. This does not erase cookies already set by vendors; browser controls remain necessary for that.
- Google's supplied async tag uses publisher `ca-pub-1892650351429755` and `crossorigin="anonymous"`. It is loaded once, after joint acceptance, on substantive content routes. It can then initialize Google's published privacy message. The custom popup never invents Google-certified CMP/TCF consent or overrides Google's regional/purpose/vendor choices.
- Adsterra's supplied 300×250 key, options and `https://bauval.org/22/63567bb02f6a56d6d28c012dd5596f1d` are wired into isolated slot frames. The native script and exact `container-aaf1199c3a069d7595f05dfd818697ec` are wired into a single native placement per document, with banner fallback elsewhere.
- The supplied Smartlink remains an explicitly labeled **Sponsored offers** link after consent, opened only when a visitor chooses it. It is not a script URL and is never used as a hidden redirect, game button or unsolicited request.
- More placements are added between substantial sections, once per 12 game cards (maximum two library breaks), and after related-game content. Gameplay ads stay below/outside game controls. Privacy, offline, recovery, repair and error pages intentionally remain ad-free.
- Slots mount dynamically near the viewport and use the deployed JSON configuration; configuration polling does not replace filled ads or manufacture impressions. Each provider is attempted once per slot, with configured fallback paths. Live creatives are not automatically refreshed.
- Stable, reserved slot heights prevent ad fill/no-fill/fallback from shifting game tiles. Native creative growth stays in a bounded, scrollable viewport. Rejected or device-disabled ads collapse instead of leaving empty regions. Consent changes may intentionally show/hide reserved space once; this is not a repeated refresh/flicker loop.
- Game cards are reconciled by game ID. Sorting/stat/favorite updates reuse existing cards and artwork instead of recreating the entire grid, eliminating that source of thumbnail flicker.
- An immutable asset release, clean page routes and service-worker precache have been rebuilt. Old cached JS is not reused for the new release.

## Supplied formats intentionally not activated

1. **Popunder:** `https://abscloud.org/1/d1fae77857540926d2126515b6fcb4c8` is recorded exactly but remains non-executable. Google prohibits AdSense on sites containing or triggering popunders. Enabling it would undermine the combined-provider requirement.
2. **Social Bar:** `https://bauval.org/14/7faebf83f3f75abe09c3329c4fbb102e` is configured but disabled. Its third-party overlay behavior has not been verified and may interrupt visitors. The optional adapter excludes gameplay even if enabled after a publisher review.

## Publisher actions before live serving

1. Upload the ZIP contents at the website root, retaining the directory structure. For the existing GitHub workflow, commit the contents and let it build/publish `_site/`.
2. Verify that the site is approved/Ready in AdSense, that the domain and `ads.txt` match the account, and that Auto ads are enabled. Code does not grant account/site approval.
3. Configure and publish Google's required certified consent message, with appropriate regional and vendor/purpose choices. In jurisdictions where the custom joint popup alone is insufficient, maintain a compliant CMP setup; this release is not a certification or legal-compliance guarantee.
4. In AdSense Auto ads settings, use conservative **in-page** formats/ad load; disable anchor, vignette, side-rail or other overlay formats to preserve the intended nonintrusive experience. Exclude all `/games/*/play/`, `/play/` and utility/error/privacy routes in the dashboard too. The loader does not initialize Auto ads on those routes.
5. No manual AdSense numeric slot IDs were supplied. Auto ads uses the supplied client tag and account settings. Reserved manual placements currently use the supplied Adsterra banner/native codes. To serve manual AdSense units there, paste actual dashboard unit IDs into `providers.adsense.slots` in `ad-providers.json`; do not invent IDs.
6. Verify current Adsterra snippets against Get code in the publisher dashboard and confirm that each unit may be reused at the configured placement density. Reduce/disable JSON placements if the provider's current rules require it. Serving, inventory, approval, blockers, geo restrictions and third-party rendering are not controllable by this site.
7. Check a deployed incognito visit with and without acceptance, plus phone/desktop layouts. Never click your own live ads. Validate real fill and vendor behavior separately: release QA uses mocked scripts, not live paid creatives.

## Local verification

Run from the repository root with Node and Playwright installed:

```
node tools/build-catalog.js
node tools/check-build.js
python -m http.server 8766 --directory _site
# In another terminal:
CHROMIUM_PATH=/path/to/chromium TEST_BASE_URL=http://127.0.0.1:8766 node tools/test-dual-ads.js
CHROMIUM_PATH=/path/to/chromium TEST_BASE_URL=http://127.0.0.1:8766 node tools/test-ui.js
```

`DUAL-ADS-QA.json` records the new mocked-browser results. Older test files and reports document previous releases; assertions requiring separate Google/Adsterra consent or universally hidden unconsented slots are historical and no longer describe this release.

## References

- Google ad placement policies: https://support.google.com/adsense/answer/1346295
- Google certified CMP requirements: https://support.google.com/adsense/answer/13554116

No code can promise that third-party creatives will never animate/flicker, that Auto ads will fill every manual box, or that more slots increase revenue. The site's own repeated re-render/refresh and layout-shift mechanisms are addressed and tested.

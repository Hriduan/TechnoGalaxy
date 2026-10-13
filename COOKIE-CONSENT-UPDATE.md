> **Earlier release:** advertising consent behavior below is superseded by [ADSENSE-AND-COOKIE-UPDATE.md](ADSENSE-AND-COOKIE-UPDATE.md).

# Cookie-consent request update

## Deploy
Extract the complete ZIP and push/upload its contents to the existing website/repository root. Replace the matching files, including regenerated assets and sw.js. Keep hidden .github and .nojekyll files. Wait for deployment to finish, then test a private/incognito visit.

## New visitor request
The previous standalone in-page “Optional Adsterra ads” block is removed. A cookie request now provides:
- Accept cookies: allows optional advertising cookies, including permission for Adsterra and its partners.
- Reject optional: refuses optional Adsterra advertising cookies and keeps its requests blocked.
- Cookie settings: opens the cookie/privacy preferences dialog without granting consent.

The request explains optional advertising cookies and the separate Google choice. The linked privacy policy explains browser-local game storage. It links to the privacy policy. On content pages it is a bottom banner, with extra page-bottom space so the last page controls remain reachable. On game pages it is in flow above the arena instead of covering the canvas or touch controls. Rejecting cookies does not block play. When offline, no new banner is requested and no ads run.

This request is not a substitute for Google's certified consent-management message. Google remains responsible for its separate published consent message and regional ad choices. Accepting this site's optional cookies does not set or forge Google/TCF consent.

## Remembering and withdrawing choices
The new record is gameverse-cookie-consent-v2 in browser storage, valid for up to 180 days. The older Adsterra-only v1 record is not used to authorize this new request. Returning visitors who have not made a v2 choice are asked again; on choosing, the old v1 record is removed. No scores, favorites or saved games are cleared.

Visitors can reopen Cookie and privacy settings through the existing Privacy and cookie settings footer/Player settings link, then accept or reject optional cookies. Adsterra units are removed on withdrawal and future requests blocked. Closing preferences without making a choice does not grant permission. Device-level optional-ad disabling still overrides cookie acceptance.

## Preserved
Clean URLs and compatibility redirects, all 16 games, Google initialization, existing advertising keys, privacy policy/contact, and offline playback remain in the full archive. No new analytics or advertising vendors were added.

## Review
Review the wording against actual vendor requirements and applicable law before publishing. The cookie banner is a site-specific Adsterra permission UI, not a claim of certified IAB CMP status. The pre-existing account approval/live creative-fill limits still apply; this UI change does not guarantee an ad impression.

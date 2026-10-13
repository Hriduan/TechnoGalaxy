# Ad/tile flicker fix and expanded placements

## Fixed without removing configured ads
A same-origin advertising iframe can update its own storage counters. The previous unfiltered `storage` listener rebuilt every game card, destroying the inserted ad and causing it to reload. The recorded disappear/reappear behavior was reproduced with this mechanism: requests rose from 4 to 13 in a short test and both tile and slot identities changed.

The fix:
- Only relevant GameVerse storage keys trigger game UI updates. Vendor counters no longer rebuild tiles.
- When game IDs and ordering are unchanged, score/favorite updates preserve the actual card and ad nodes.
- Placement calculations read geometry without temporarily hiding/unhiding slots.
- Selected placements stay selected for the document; toolbar-height changes do not recompute the plan.
- Existing loaded/loading frames are not swapped for another provider just because a resize event occurs.
- Reapplying unchanged configuration does not reset pending/no-fill units.

Existing AdSense/Adsterra provider identifiers and placement types are preserved. Ads remain subject to consent, availability, and the existing non-intrusive safeguards. Genuine filter/search changes can change page content; an unavailable creative is not artificially reloaded to generate impressions.

## Additional opportunities
- More full-row ad positions throughout long home/library grids, while retaining the previous row boundaries.
- Content-page budgets increased to at most 8 desktop / 6 mobile controlled slots. Spacing still filters short or adjacent opportunities.
- Below-game budgets increased to at most 4. The game's own published tips provide another content area and ad opportunity beneath the arena.
- Existing hidden gameplay ad positions now account for their safety margin when measured.
- More existing section-level opportunities can serve where spacing permits; short pages still get fewer.
- No ads cover the canvas, touch controls or navigation. Support tools precede ads. Privacy, offline, repair, recovery and error pages retain their ad-free safeguards.

## Verification and deployment
- 52 dedicated ad-stability checks: home/library at 390, 980 and 1440px; real iframe storage events, unrelated storage events, favorites, scores, config refreshes and height-only resize.
- In the stability scenarios, existing frames/cards stayed attached, requests did not repeat and measured tile/ad movement was 0px.
- 72 cookie checks, 46 combined-consent checks and 43 blank/blocked/delayed-creative checks passed.
- Generated routes were audited on desktop and mobile; core gameplay tests passed. Vendor responses were mocked, not clicked.

Deploy the full ZIP contents (or publish through the included GitHub Pages workflow). The live website is not changed by creating this archive. The generated release hash/service worker version updates automatically; existing players are not forcibly interrupted during a run. After deployment, reload the affected browser tab to obtain the new build. Use the site's Repair loading tool only if a stale cached build persists; keep saved progress.

Real AdSense numeric manual unit IDs, site approval, certified regional consent, live fill rates and dashboard Auto ads remain publisher-managed. The local controlled-slot budget cannot cap Google Auto ads or guarantee provider creatives. Do not turn on popunders or unreviewed gameplay overlays.

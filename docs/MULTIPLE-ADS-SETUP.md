> **Current ad coverage release:** See [AD-COVERAGE-UPDATE.md](AD-COVERAGE-UPDATE.md). It supersedes older native-disabled, fixed-count and no-fallback descriptions below.

# Multiple responsive ads — TechnoGalaxy01

## Current supplied unit

- Publisher: `ca-pub-1892650351429755`
- Display unit: **TechnoGalaxy01**, `7642305346`
- Element attributes: `class="adsbygoogle"`, `style="display:block"`, `data-ad-format="auto"`, `data-full-width-responsive="true"`.

The same supplied responsive display unit is used in separate elements at explicit placements. Google reporting for this unit aggregates those placements; provide different approved unit IDs later if you need placement-specific unit reporting. No IDs were invented. The Google library is shared once per page, rather than downloaded for every placement. Each eligible manual element receives its own single `adsbygoogle.push({})`.

## Placement plan

| Page | Manual Google placements | Adsterra display |
| --- | --- | --- |
| Long-form article | After cover, after section 8, after reading, page end: **4** | After section 4: **1** |
| Home, initial six-story view | After six story cards and page end: **2** | After featured story: **1** |
| Journal archive with 12 cards | After six cards and page end: **2** | None |
| Category archive with 4–6 cards | After three cards and page end: **2** | None |
| Latest updates with 25 cards | After 6, 12 and 18 cards, plus page end: **4** | After RSS introduction: **1** |
| Topic overview | Page end: **1** | After category cards: **1** |
| Short information/policy pages | Conservative page-end placement only | None |
| Error, contact-status and redirect pages | No ad requests | No ad requests |

Placements are eligible opportunities, not guaranteed filled ads. Future articles inherit the same layout automatically. Articles with fewer sections may have fewer placements; no extra section or filler is added to create ad inventory. Only two insertions occur inside article prose, after complete sections 4 and 8. No ad is inserted inside paragraphs, figures, source links, navigation or consent buttons. No manual sticky overlay, popunder or automatic refresh is introduced.

Longer card lists reserve additional breaks; filtering hides list placements when insufficient stories remain visible. The Adsterra tag still initializes at most once per key per page. Increasing Google elements does not defeat that separate provider guard.

## Responsive sizing and consent

Manual Google units are created only after local Google permission, a genuine eligible CMP result and near-view eligibility. Their measured parent has an explicit width, natural height and no clipping: the responsive creative may be taller than the reserved minimum. We do not squeeze the supplied `auto` unit into the old fixed 300×250 or 100px banner envelope. Real creative dimensions may still cause layout movement; a zero-CLS guarantee is not possible.

Reject Optional, browser privacy signals and withdrawal behavior remain in force. The library starts paused after local permission; a genuine CMP result is still required before manual and automatic ad requests resume. Code never creates consent strings or a CMP identity. Changing the configuration scope asks existing visitors again. Manual units also work if `adsense.autoAds` is later disabled in site configuration; consent checks are unchanged.

The site distinguishes `requested`, `filled` and `unfilled` states. A push is not proof of an impression. Google-reported `data-ad-status` updates the latter states. An unfilled unit is not repeatedly pushed, replaced through a provider waterfall or automatically refreshed by this site. Google itself controls responsive orientation behavior and Auto ads.

## Upload and verify

1. Merge `TechnoGalaxy/` contents into your repository root, including `.github/`. Preserve `.git`, private configuration, newer articles/drafts and the populated `automation/state/free-usage.json`. Review the diff and push normally.
2. Confirm deployment completes and `/build.json` matches the revision in this ZIP's `dist/build.json`.
3. In a clean browser without an ad blocker, allow the providers you want and complete any Google consent message. Scroll through an article; units initialize near their placements, not all at the initial viewport.
4. If comfortable using the console, `TG_PRIVACY.status()` lists requested display placements and their current states without exposing consent strings. Pending CMP permission or unfilled inventory does not mean the unit ID is wrong.
5. Keep Auto ads load/overlays conservative in the AdSense dashboard. Review traffic, viewability, reader engagement and layout shift. Manual placements plus high Auto ads density can become excessive. Do not click your own ads or create artificial traffic to test them.
6. No new AI secrets or GitHub variables are required for this change. Existing provider approval, Google consent publication, private Actions safeguards and Adsterra serving availability remain account responsibilities. The earlier empty Adsterra-script observation was not re-tested by this release's browser fixtures.

## Limits and sources

Google prohibits screens with more ads/paid promotional material than publisher content. More slots do not guarantee greater earnings or a filled creative in every slot. Short utility pages deliberately do not receive the article's ad density.

- https://support.google.com/adsense/answer/9183362?hl=en — responsive sizing, explicit parent width and avoiding fixed-height containers.
- https://support.google.com/adsense/answer/9183460?hl=en-GB — `auto` and full-width parameters.
- https://support.google.com/adsense/answer/10502938?hl=en — Google Publisher Policies, including ad/content balance.

See `AD-DELIVERY-FIX.md` for the underlying consent/provider-delivery repair. This guide supersedes its older Auto-ads-only/no-manual-unit description. Tests use intercepted provider scripts, never real ad impressions; they do not establish serving approval, actual CMP behavior, legal compliance or earnings.

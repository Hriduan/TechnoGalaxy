# AdSense dashboard setup for GameVerse

Privacy-policy update: see PRIVACY-UPDATE.md for deployment, the screenshot warning, new privacy-settings links, and remaining CMP setup.

## 1. Verify the website, not just the publisher ID
Sign in to the AdSense account for publisher `pub-1892650351429755`. Open **Sites**, add/select **game-verse.live**, complete ownership verification, and submit the site for review if requested. Wait for the site to be **Ready**. Adsterra's Approved/Active statuses do not approve the site for AdSense.

The ZIP includes the publisher account meta tag and this root ads.txt record:
`google.com, pub-1892650351429755, DIRECT, f08c47fec0942fa0`

After deployment, check `https://game-verse.live/ads.txt` serves it as plain text. Use the verification method offered in your AdSense dashboard; do not confuse this seller record with a display-unit slot number.

## 2. Enable Auto ads
1. Open **Ads** (or **Ads → By site**, depending on your account UI).
2. Click the edit/pencil icon next to **game-verse.live**.
3. Under **Ad settings**, turn **Auto ads** ON.
4. Review **In-page formats** and start with a modest ad load. There are already configured Adsterra placements; don't maximize both networks' density blindly.
5. Review **Overlay formats**. For this gameplay-focused site, leave anchor/vignette/side-rail overlays off initially and review them only if they do not interfere with visitors.
6. Use **Excluded areas** for navigation and controls. Use **Page exclusions** for all generated `/games/<slug>/play/` routes, `/play.html`, `/privacy.html`, `/offline.html`, `/recover.html`, `/repair.html`, `/404.html` and any equivalent host error pages. The runtime also excludes these from automatic loading, but dashboard exclusions provide another safeguard.
7. Click **Apply to site → Apply now → Save**.

The ZIP dynamically loads Google's publisher SDK on eligible content pages only after the site's privacy gate grants permission. Do not paste a duplicate always-on SDK into every page; that would bypass the site's request gate and could enable Auto ads on player pages.

## 3. Configure privacy messages / a certified CMP
1. Open **Privacy & messaging → European regulations**.
2. Choose **Create**, or **Manage → Create message**.
3. Select **game-verse.live**, choose the site's languages, review the consent/refusal choices, and enter `https://game-verse.live/privacy.html` as the privacy-policy URL.
4. Review all selected languages and **Publish** the message. Configure other applicable regional privacy messages as necessary.
5. Use a Google-certified CMP where required. A third-party CMP may be the better fit for coordinating Google and Adsterra permissions.

### Important implementation prerequisite
**Dashboard setup alone does not release this archive's privacy gate.** `requireConsent: true` intentionally blocks provider requests, including the Google ad SDK, until a CMP integration calls `GameVerseAds.setConsent` with its authoritative decision. Google's published message ordinarily needs its SDK/tag initialized; do not assume it will appear while that SDK is blocked. Initialize the chosen CMP independently before the ad adapter and connect its approved/withdrawn decisions.

No independent CMP install snippet was supplied or added in this release. The callback must cover the selected ad partners and their applicable purposes, not merely detect that Google is installed. Use `setConsent(true)` only when all enabled providers have permission; use `setConsent(false)` on withdrawal. More granular provider/vendor choices require a more granular bridge. Do not hard-code consent, infer it from geography, or turn the gate off to get ads to show.

For final consent wiring, obtain your CMP's public website installation snippet/configuration and its documented consent callback. A private login, API token or password is not needed.

## 4. Optional manual display units
Auto ads does not require manual slot numbers. To serve Google ads in this site's reserved slots, use **Ads → By ad unit → Display ads**, choose responsive sizing, create units and copy each numeric `data-ad-slot` value into `ad-providers.json`:

- `providers.adsense.slots.site-top`
- `providers.adsense.slots.site-content`
- `providers.adsense.slots.site-bottom`
- `providers.adsense.slots.game-bottom`
- Optional `providers.adsense.slots.game-side`

Redeploy the JSON. Runtime routing uses the configured manual slots; Native Banner remains the preferred provider for the content/native recommendations. The publisher ID is not a slot ID. Do not replace AdSense slots with Adsterra dashboard IDs.

## 5. Verify live delivery
After approval, deployment, permitted consent and correct dashboard settings, test fresh desktop/mobile visits without a blocker. Check SDK requests, slot fit, controls and consent-denied visits. Google says newly applied Auto ads can take up to an hour to appear; approval and inventory may take longer. Check provider reports rather than assuming a script request is a paid impression.

AdSense enables only Google's supported formats. It does not enable Adsterra formats. **Do not enable Adsterra popunders anywhere on a site using AdSense**: Google explicitly prohibits AdSense on sites that contain or trigger popunders.

## Official references
- Site verification/review: https://support.google.com/adsense/answer/12169212
- Auto ads: https://support.google.com/adsense/answer/9261307
- European regulations message: https://support.google.com/adsense/answer/10960768
- Certified CMP requirements: https://support.google.com/adsense/answer/13554116
- Display units: https://support.google.com/adsense/answer/9274025
- Popunder/placement policy: https://support.google.com/adsense/answer/1346295

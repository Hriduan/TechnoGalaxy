> **Current ad coverage release:** See [AD-COVERAGE-UPDATE.md](AD-COVERAGE-UPDATE.md). It supersedes older native-disabled, fixed-count and no-fallback descriptions below.

> **Current multiple-ad update:** Owner-supplied responsive display unit `7642305346` is now configured alongside Auto ads. See [placement plan and upload guide](MULTIPLE-ADS-SETUP.md). Earlier references below to an empty manual-unit map or Auto-ads-only setup are historical. Consent and provider-fill limitations still apply.

# Advertising delivery fix — current integration

## What changed

- AdSense is enabled for publisher `ca-pub-1892650351429755`, with **Auto ads** enabled in site configuration. Manual slot IDs are not required for Auto ads. No slot IDs have been invented.
- The supplied Google library is prepared in every generated page head. After the reader explicitly allows Google locally, it loads **with `pauseAdRequests=1` already set**. This breaks the old circular dependency: Google's published Privacy & messaging UI can initialize before the site waits for its result.
- Requests resume only after a real TCF callback reports a loaded CMP, completed event and actual applicability. In GDPR regions this additionally requires Google's vendor 755 and Purpose 1 consent. Without Purposes 3 and 4, requests are marked non-personalized. No CMP result, uncertain applicability or rejection keeps requests paused. Google independently applies its own policies and remaining purpose/legal-basis checks.
- The site's first panel is **not a Google-certified CMP**. Google serves the owner's published consent message through the AdSense integration. No CMP ID, consent string or region is fabricated. Google may show a second panel.
- Adsterra uses its separately named, explicit local permission. It no longer waits for a missing Google TCF vendor ID. This separate consent approach is not a claim of legal sufficiency in every region: the operator must confirm applicable disclosure, consent-record and provider requirements.
- The original supplied 300×250 display tag runs in the page after permission and near-view detection, not inside our own wrapper iframe. Adsterra creates its own advertisement iframe if its script supplies one. The banner key initializes at most once per page. Duplicate reservations and unconfigured placements are hidden.
- Native, Social Bar, Smartlink and popunders remain inactive. No automatic refresh, artificial clicks or fill-testing traffic is introduced. Accepting is never a condition of reading.
- Consent version changed to `ad-delivery-v2`; existing visitors are asked again because provider-loading behavior changed. Reject Optional blocks both networks. GPC/DNT override acceptance. Withdrawal reloads to remove previously loaded provider code; it cannot undo data already sent.

## What was observed on the deployed site

Read-only retrieval during preparation showed release `11c6ef131a4e`, AdSense disabled, no configured manual slots, and a global CMP configuration gate that could not complete. Root ads.txt was already correct. One direct retrieval of the supplied Adsterra banner URL returned HTTP 200 with an **empty JavaScript body**. These observations are not account access, ad delivery or revenue verification.

## Deploy the full update

1. Merge the `TechnoGalaxy/` folder contents into your repository root, including hidden `.github/`. Preserve `.git`, private configuration, any newer articles/drafts and your populated `automation/state/free-usage.json`. Review the diff. Never overwrite usage history or force-push to apply this ZIP.
2. Push normally to your default branch and confirm the GitHub Actions deployment succeeds. Private repository runner safeguards and plan requirements are unchanged; see PRIVATE-REPOSITORY-SETUP.md.
3. Check `/build.json` against the version in this ZIP's `dist/build.json`. Check `/ads.txt` contains `google.com, pub-1892650351429755, DIRECT, f08c47fec0942fa0`. Old build ID means the update has not deployed.
4. Open the site in a clean browser without ad blocking. Before choosing, optional providers should not load. Reject Optional should leave them blocked. Accept loads the paused Google bootstrap and enables the separately consented near-view Adsterra banner. Complete any published Google consent message.
5. If comfortable with developer tools, run **`TG_PRIVACY.status()`** in the page console. It reports code readiness only, not fill. `awaiting-google-cmp` means Google has not supplied a usable result; `cmp-permission-not-granted` means requests remain paused; `auto-ads-ready` means the code has resumed requests, not that an impression was served. No consent strings or identifiers are printed.
6. For a published Google GDPR message preview, use `https://technogalaxy.tech/?fc=alwaysshow&fctype=gdpr`. This is Google's message-preview parameter, not a production consent bypass. Check Privacy & messaging targets this domain and is published. Auto ads must be applied to the site; site/account approval and policy status still matter. Changes can take time and fill is not guaranteed.
7. In Adsterra, confirm this exact domain and banner zone are active. If the tag still returns no creative/empty JavaScript, obtain a fresh **300×250 display tag** or ask support about the empty response. Update the corresponding banner entries in `src/config.json` and rebuild. Do not substitute Smartlink or Social Bar scripts into banner slots. Do not repeatedly fetch ads or click your own ads as a test.
8. In AdSense **By site → Edit**, review ad load, excluded pages/areas and overlay formats. Turn off anchors/vignettes/side rails if you do not want overlays. Auto ads placement is provider-controlled: this code cannot promise zero visitor impact or enforce those account-side settings.

## Remaining manual responsibilities

No new AI API keys or ad secrets are needed for this fix. Existing Gemini/Groq/Cloudflare Actions secrets and the private-runner/free-plan attestations remain unchanged. Provider approvals, published Google consent messaging, actual free quota, legal publisher identity/contact details and Adsterra serving status are owner/account responsibilities. The site is static; local choices are stored for up to 180 days, not a server-side consent audit trail. Finalize privacy/contact details and seek region-specific advice where needed.

The ZIP is a tested code update, not a guarantee of impressions, earnings, worldwide compliance, successful real-key generation or permanent error-free operation. No authenticated dashboard setting was changed and no live repository deployment was performed.

## Sources

- https://support.google.com/adsense/answer/9042142?hl=en — pause requests and non-personalized requests.
- https://developers.google.com/funding-choices/fc-api-docs — published messages, queues and TCF callbacks.
- https://support.google.com/adsense/answer/9261307?hl=en — Auto ads setup.
- https://support.google.com/adsense/answer/10960768?hl=en — publish a European message for a site.
- https://support.google.com/adsense/answer/9305577?hl=en-GB — Auto ads controls.
- https://adsterra.com/publishers-terms-managed/ — display tags and iframe restrictions.

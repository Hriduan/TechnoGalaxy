> **Earlier-release reference:** for current routing, ad initialization and consent controls, use `CLEAN-URLS-ADS-SETUP.md`.

# Privacy policy update — 13 October 2026

## Deploy this complete archive
Extract the ZIP and upload/push its contents at your existing website/repository root, replacing the corresponding files. The ZIP has no enclosing folder: index.html, privacy.html, assets/, games/, .github/, source pages and build tools are all at the root. Preserve the hidden .github/, .nojekyll and .gitignore entries when pushing. Do not upload the ZIP itself as the website. The existing GitHub Pages workflow regenerates the same policy from site/privacy.html.

After deployment, the privacy URL is:
https://game-verse.live/privacy.html

Open it on the live domain in a private/incognito window and verify that it shows “Privacy Policy” and the 13 October 2026 date. Existing visitors may need a reload while the service worker adopts the new build. The new immutable asset revision and rebuilt service worker prevent the old cached scripts from being reused with the new pages.

## Resolve the warning in the supplied AdSense screenshot
1. AdSense → Privacy & messaging → European regulations → open your GameVerse message.
2. Click Fix or the pencil beside game-verse.live in Your sites.
3. Set the site's Privacy policy URL to https://game-verse.live/privacy.html after that URL is live and publicly accessible.
4. Save the site details, review the message and all languages, then Publish (saving a draft alone does not publish it).
5. Review the Do not consent/refusal choices and other regional requirements. Choose settings appropriate for your visitors and legal obligations.

These are account actions: this ZIP does not change your AdSense dashboard, publish the message, deploy the website, or guarantee approval or legal compliance.

## Consent integration is still a separate prerequisite
The archive already has requireConsent: true. It intentionally blocks all optional ad-provider requests until a correctly installed CMP authorizes them. This update preserves that protection and all existing publisher IDs, Adsterra keys and routing settings.

The new Privacy and cookie settings links use Google's official googlefc.showRevocationMessage API after CONSENT_API_READY. If the API is absent, footer links go to the policy's privacy-choice section and the policy button gives a truthful unavailable message. The helper does NOT install a CMP, create a consent banner, interpret TCF strings, or grant consent.

No verified public CMP installation snippet/callback was supplied. As documented in ADSENSE-SETUP.md, publishing an AdSense message alone does not release this site's request gate. The CMP must be initialized independently of the gated ad SDK, then integrated with its documented consent decisions. Because both Google and Adsterra are configured, do not treat a Google-only consent decision as permission for Adsterra. A vendor-aware integration or a compatible certified CMP must cover all enabled providers before using GameVerseAds.setConsent(true). Withdrawal must also revoke permission. Do not disable requireConsent or hard-code true to make ads appear.

To finish consent integration, obtain the chosen CMP's public site-installation code/configuration and consent callback documentation. No password or private API key is needed. Test allow, refuse, vendor-specific choices and withdrawal on the deployed domain.

## What changed
- Expanded site/privacy.html into a 12-section policy covering operator identity, data and purposes, local progress, save codes, cookies/cache, Google and Adsterra, choices, sharing/transfers, retention/security, regional rights, children, external links and contact.
- Used the provided account email rdxsiam697@gmail.com as the draft public privacy contact. Confirm it is the address you want to publish; if not, replace it in site/privacy.html and rebuild. No address, company registration or specific unverified retention period was invented.
- Updated site-wide footer and Player settings links and added assets/js/privacy-settings.js.
- Updated privacy SEO title/description, generated root pages, immutable asset release and service worker.
- Kept all 16 games, gameplay code and advertising configuration intact.
- Added tools/test-privacy.js for local regression checks.

Review the policy against your actual hosting, advertising configuration and legal obligations before publication. If the services you use differ from the archive, update the disclosures accordingly.

## Validation
Run from the repository root:
node tools/build-catalog.js
node tools/check-build.js

Browser tests (run a local server serving _site on port 8765 first):
CHROMIUM_PATH=/path/to/chromium node tools/test-privacy.js
CHROMIUM_PATH=/path/to/chromium node tools/test-ui.js

The policy was visually inspected at 1440px desktop and 390px mobile, and the privacy test also checks 320px and 768px widths. Mocked Google API tests exercise revocation without contacting ad networks or producing real impressions.

## Official Google references
- Required privacy policy content: https://support.google.com/adsense/answer/1348695
- Create/publish European regulations messages: https://support.google.com/adsense/answer/10960768
- Consent revocation: https://support.google.com/adsense/answer/10959060
- Privacy & Messaging JavaScript API: https://developers.google.com/funding-choices/fc-api-docs

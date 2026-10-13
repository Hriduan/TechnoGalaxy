> **Current consent and placement checklist:** read [ADSENSE-AND-COOKIE-UPDATE.md](ADSENSE-AND-COOKIE-UPDATE.md) first. Its v3 combined consent behavior supersedes earlier separate-provider instructions.

> **Earlier-release reference:** for current routing, ad initialization and consent controls, use `CLEAN-URLS-ADS-SETUP.md`.

# Publish checklist — advertising update

## Status: website files can deploy; full live monetization still needs publisher setup
The latest Get code screenshots have now been integrated for Adsterra banner, native and sponsored Smartlink. Numeric AdSense display-unit slots are still missing. The AdSense ads.txt record was already present and has been preserved exactly. The updated runtime can support Google Auto ads with the known publisher ID without inventing manual slots.

## Complete before expecting live ads
1. Adsterra banner/native/Smartlink codes are already configured. Social Bar is optional/off. Popunder is recorded but blocked to protect AdSense eligibility. Review `AD-CONFIGURATION.md`.
2. Follow `ADSENSE-SETUP.md` to enable AdSense Auto ads for game-verse.live in the dashboard after approval. Review/exclude gameplay and utility URLs, use modest in-page density, and disable intrusive overlay formats. Optional manual units need their actual `data-ad-slot` numbers; the ads.txt seller record is not an ad-unit snippet.
3. Install/configure an appropriate CMP and connect its permission/withdrawal decisions to `GameVerseAds.setConsent`. **Advertising remains blocked by default until this is done.** Do not disable the gate just to make empty ad slots appear.
4. If Adsterra supplies additional seller records, add their exact approved ads.txt lines. No Adsterra seller record can be derived from the dashboard screenshot.

## GitHub deployment
- Extract this ZIP. It has repository contents at archive root, including `.github`, `.nojekyll`, sources, generated pages and assets; no enclosing project folder.
- Replace the matching files in your repository root, keeping your repository's unrelated files. Include hidden files. Commit and push to `main`.
- Existing workflow builds `_site` and deploys GitHub Pages. Set repository Settings → Pages → Source to GitHub Actions if needed; ensure DNS/custom domain points to the repository. `CNAME` remains game-verse.live.
- The archive also contains generated HTML/assets for direct static hosting. Source pages live in `site/`; edit those, then rebuild with `node tools/build-catalog.js`.
- In GitHub's web UI, ensure hidden `.github` workflow files are uploaded; a local Git commit is the most reliable route.

## Live acceptance checks
- Verify `https://game-verse.live/ads.txt` serves plain text with `google.com, pub-1892650351429755, DIRECT, f08c47fec0942fa0`.
- Verify `ad-providers.json` is deployed and `build.json` revision matches the ZIP.
- Test on phone and desktop after legitimate consent. Check that real network requests use the correct public codes and that creatives fit their slots. Test no-fill, offline, ad-blocked and consent-denied visits too.
- Verify controls/fullscreen stay ad-free. Native recommendations are below related content, and the player banner is separated from gameplay by at least 150px.
- Confirm delivered ads/impressions in provider dashboards. Local mocked tests do not prove revenue or real ad visibility.

No file can guarantee all formats on all visits or maximum earnings. Approval, inventory, consent and blockers can legitimately prevent delivery. Intrusive formats were intentionally not activated.

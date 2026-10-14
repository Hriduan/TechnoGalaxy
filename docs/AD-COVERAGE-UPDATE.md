# Ad coverage update — current deployment guide

This guide supersedes older AD-DELIVERY-FIX and MULTIPLE-ADS-SETUP placement counts and their statements that native ads are disabled or that no cross-provider fallback exists.

## What changed

- Every generated ad slot now has the existing responsive AdSense unit `7642305346` available through a default mapping, including article and information sidebars. No publisher or unit IDs were invented.
- The supplied Adsterra 300×250 banner and native tag are enabled. Each supplied key runs at most once per page. Repeated positions can use Google instead of being permanently hidden by the old duplicate-slot rule.
- Native ads use the supplied original container and script with natural height. Banner tags use the original atOptions and script in the document, without wrapper iframes or CSS scaling.
- Adsterra-primary positions can use Google when Adsterra is not permitted or its page-scoped unit has been used. Google positions can use an unused supplied Adsterra unit if Google has not yet been requested, its script fails, or Google explicitly reports unfilled. Only permitted providers are candidates.
- A pending Google request is NEVER replaced by a timed fallback. Each network is attempted at most once in a slot. No automatic refresh, forced navigation, simulated clicks or repeated impressions.
- Empty/unavailable/rejected slots collapse rather than displaying permanent placeholder copy. If Adsterra's script loads but supplies no creative or reliable no-fill callback, a label may remain; the code does not falsely report that as an impression.
- Google consent uses TCF API version 2. Genuine CMP data, separate provider choices, browser privacy signals, withdrawal and route exclusions remain in place. The updated configuration asks returning visitors to choose again.
- Smartlink and Social Bar codes are retained disabled in configuration: they are navigation/overlay formats, not display-slot fillers. The loader intentionally does not execute them.

## Upload to GitHub

1. Extract the ZIP. Copy the CONTENTS of TechnoGalaxy into the repository root, not a nested TechnoGalaxy folder. Include hidden .github files and .nojekyll.
2. Merge/review existing files. Preserve newer articles, automation quota state, your .git directory, private .env files and GitHub secrets. Do not overwrite unrelated newer work.
3. Commit and push normally. Existing GitHub Actions rebuilds and publishes dist; the ZIP also contains synchronized root-level public files for branch-based static hosting.
4. Compare the live /build.json revision with dist/build.json in this package after deployment. If using manual static hosting, deploy dist's contents.
5. Test in a normal browser without an ad blocker. Accept the desired providers, complete Google's real message when shown, and scroll through the page. Do NOT click your own ads or manufacture traffic.

## Required account-side checks

- AdSense site approval, the existing publisher/unit status, ads.txt authorization and a published Google Privacy & messaging / certified CMP setup must be valid. This update deliberately does not guess visitors' region or bypass a missing CMP. If Google permission never arrives, Google remains paused; available Adsterra units may serve instead.
- Confirm both Adsterra keys are active and authorized for technogalaxy.tech. This package has one banner key and one native key. For many simultaneously unique Adsterra placements, request additional provider-approved placement codes and map them in src/config.json; do not clone the same native container or remove the single-use protection.
- Ad blockers, consent rejection, provider no-fill, regional availability and provider outages may still prevent ads. Guaranteed fill is not technically possible.
- Review Google/Adsterra policies, regional consent requirements and ad-to-content density before deployment. Keep Auto ads conservative, particularly on short information/policy pages. A local consent panel alone is not a guarantee of legal compliance.

## Verify locally

`npm run build` then `npm run check`.

For browser fixtures, install/use Playwright and Chromium, serve dist at http://127.0.0.1:8087, then run `CHROMIUM_PATH=/path/to/chromium node automation/test-ad-coverage.cjs`. All HTTPS provider requests are intercepted. No real ads are requested or clicked. The report is docs/AD-COVERAGE-QA.json. Tests prove code paths only, not real provider fill, revenue, approval, CMP publication or policy compliance.

Diagnostic console command: `TG_PRIVACY.status()`.

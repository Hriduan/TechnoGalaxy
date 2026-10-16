> **Uploading the complete release from a phone? Start with `MOBILE-START-HERE.md`.** It uses the included `MOBILE-FULL-UPDATE.py` helper and preserves your existing database settings and GitHub articles. The older backend-only update instructions below are not the full-site upload procedure.

> **Admin 404 / existing Cloudflare setup:** use [ROUTING-FIX-START-HERE.md](ROUTING-FIX-START-HERE.md). The 2.1.0 private gate requires the owner-generated invitation; the bare URL is intentionally hidden.

> **Current master + scheduling update:** Start with [ADMIN-START-HERE.md](ADMIN-START-HERE.md). Includes all-post master access, own-post contributor editing/removal, both-role scheduling and redesigned social buttons beneath the footer slogan. Cloudflare setup/upgrade is required; static upload alone cannot activate the desk. The legacy automatic generator is retained but paused. This guide supersedes older automation and admin-permission descriptions below.

> **Current ad coverage release:** See [docs/AD-COVERAGE-UPDATE.md](docs/AD-COVERAGE-UPDATE.md). It supersedes older native-disabled, fixed-count and no-fallback descriptions below.

<p align="center">
  <img src="src/client/mark.svg" alt="TechnoGalaxy Prism mark" width="76" height="76">
</p>
<h1 align="center">TechnoGalaxy</h1>
<p align="center"><strong>A clearer view of what’s next.</strong><br>Independent context. Visible evidence. Made for curious minds.</p>
<p align="center">
  <a href="https://technogalaxy.tech">Visit the journal ↗</a> ·
  <a href="START-HERE.md">Setup guide</a> ·
  <a href="docs/PRIVATE-REPOSITORY-SETUP.md">Private &amp; public publishing</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/visuals/current-home-dark.png">
  <img src="docs/visuals/current-home-light.png" alt="TechnoGalaxy homepage with the Prism identity, an editorial headline and a probability-calibration cover">
</picture>

## The journal

TechnoGalaxy is a source-linked technology publication covering **AI, electrical & electronic engineering, computing, security, the web and connected devices**. This project includes 25 distinct long-form explainers, their media, a static website, and a separately isolated publishing pipeline.

The site uses **Mint Prism** light mode and **Midnight Lagoon** dark mode: pale mint backgrounds, deep blue-green reading surfaces, emerald accents, warm copper details and a geometric Prism identity with a restrained click response. Theme-aware diagrams, complete cover artwork and responsive type keep the same editorial character across desktop and mobile.

| Design token | Mint Prism | Midnight Lagoon |
| --- | --- | --- |
| Background | `#edf8f2` | `#0b171b` |
| Surface | `#f8fdf9` | `#112329` |
| Text | `#1b2420` | `#eaf5f3` |
| Accent | `#17634b` | `#91e1c2` |

### Built for reading

- Source references, takeaways, FAQs, related stories and visible corrections guidance.
- At least **1,500 main-body words** per article; source lists, menus and captions do not inflate the minimum.
- Search, device-local reading lists, RSS, sharing, reading progress and mobile navigation.
- Attractive article-specific covers and informative diagrams with light/dark variants where supplied; concept illustrations are not documentary evidence.
- Keyboard access, visible focus, reduced-motion support and usable layouts without optional advertising.
- A first-visit privacy panel with **Accept**, **Reject Optional** and **Preferences**, plus withdrawal controls in the footer.

## Private or public: the same editorial pipeline

Both repository types use the same evidence, originality, word-count, image-review and daily-cap checks. Private/internal repositories require an explicit runner-cost confirmation; visibility no longer creates an unconditional publishing ban.

**Generation and Pages deployment are separate jobs.** The generator can validate and commit a new article even if the subsequent hosting deployment fails. That does not make a new article live: successful hosting deployment is still required.

> **Private does not mean unlimited free Actions.** Private runs may consume the repository owner's shared included minutes/storage. Check actual usage and account-side overage blocking before setting `TG_ACTIONS_FREE_ONLY_CONFIRMED=true`. This variable is an owner attestation—not a spending cap or billing check. The existing `TG_FREE_VERIFIED_AT` verification date also applies and expires after 30 days. See [private-repository setup](docs/PRIVATE-REPOSITORY-SETUP.md).

GitHub Pages for a private source repository requires a supported GitHub plan (for example Pro or Team). A custom domain does not change that eligibility. The website may remain public even when its source is private. Keep the current Pages custom-domain setting `technogalaxy.tech` and deploy only `dist/`.

## Quick start

### 1. Merge safely

Copy the contents of this project's `TechnoGalaxy/` folder into your repository root, including `.github/`. Preserve `.git/`, private environment files, newer article/draft bundles and your **existing populated `automation/state/free-usage.json`**. Do not reset quota counters. Review the diff and use your normal Git authentication; do not force-push or use the historical `update` helper.

### 2. Configure GitHub Actions

**Settings → Secrets and variables → Actions → Secrets**

| Secret | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Required text/vision route; mandatory image review needs Gemini |
| `GROQ_API_KEY` | Optional text fallback |
| `CLOUDFLARE_API_TOKEN` | Optional Workers AI image route |
| `CLOUDFLARE_ACCOUNT_ID` | The 32-character Cloudflare account identifier |

Never put key values in this README, public variables, article files or client-side JavaScript.

**Repository variables**

| Variable | Value / meaning |
| --- | --- |
| `TG_FREE_ONLY_CONFIRMED` | `true` only after verifying genuinely nonbillable AI accounts |
| `TG_FREE_VERIFIED_AT` | Actual UTC verification date, `YYYY-MM-DD`; renew only after rechecking, at most 30 days old |
| `GEMINI_FREE_PLAN` | `true` for your verified free Gemini project |
| `GROQ_FREE_PLAN` | `true` only if configured and verified |
| `CLOUDFLARE_FREE_PLAN` | `true` only if configured and verified |
| `AUTO_PUBLISH_ENABLED` | `true` enables generation; `false` disables it entirely |
| `TG_ACTIONS_FREE_ONLY_CONFIRMED` | **Private/internal only:** `true` after checking Actions capacity and overage controls |
| `TG_PAGES_DEPLOY_ENABLED` | Optional; `false` skips Pages deployment/artifact upload but keeps generation and commits. Default: enabled |

Provider flags do not turn paid accounts into free accounts. No paid fallback, automatic top-up, paid search or key-rotation workaround is included.

### 3. Diagnose, then generate

1. Push to `main`. For GitHub Pages, select **Settings → Pages → Source → GitHub Actions** and retain your custom domain.
2. Open **Actions → Build and publish TechnoGalaxy → Run workflow**. Select **diagnose**, leave **generate** unchecked. The test consumes bounded free quota and publishes no article.
3. Inspect the Summary and the one-day **free-provider-diagnostic** artifact. Required Gemini text/vision checks must pass; inspect optional Groq/Cloudflare results too.
4. Run again with **generate checked, diagnose unchecked**. Verify the status, content commit, deployment and new live article. A green build or `skipped:` result is not proof of publication.

To stage content for human review, set `automation.mode` to `review` in `src/config.json` while keeping `AUTO_PUBLISH_ENABLED=true`. Switch the mode to `auto` only when ready for automatic promotion. If both manual inputs are selected, diagnosis wins and generation is not attempted.

## How future articles are produced

`Allowlisted sources → evidence ledger → new story angle → draft → line edit → originality & factual review → four relevant reviewed visuals → add-only promotion → commit → separate deployment`

- Eligible free Gemini/Groq routes share persistent per-provider quota reservations. A provider's exhausted limit is not bypassed by model/key rotation.
- Cloudflare's approved free image routes can fall back to original local claim-linked graphics; every visual still needs mandatory vision review.
- Existing articles can inspire unanswered questions, never reposts, recycled sections or a renamed duplicate.
- Natural professional prose is required; invented experiences, unsupported claims, fake sources and filler are rejected.
- Images must be precisely relevant, informative and nonliving; no invented measurements or misleading technical schematics.
- Three scheduled attempts: **08:17, 16:17 and 23:17 Asia/Dhaka**. Maximum **three articles per local day**. One daily article is a goal, not a guarantee: source, quota or quality failure causes a safe skip.
- The isolated generator gets read-only source and writable output, **not** the Git write token. Trusted promotion checks output before any commit.

## Advertising: multiple responsive placements, permission first

Your supplied **TechnoGalaxy01** responsive display unit **`7642305346`** is now wired alongside Google Auto ads for publisher `ca-pub-1892650351429755`. Articles have **four manual Google positions plus one separately consented Adsterra banner**; the home page and archives have spaced story-list placements. Short utility pages are kept conservative, and error/contact-status/redirect pages make no ad requests.

The Google script is shared once per page, while each near-view manual element receives one initialization. Responsive units use `display:block`, `data-ad-format="auto"` and `data-full-width-responsive="true"`, with measurable width and unrestricted natural height. They are not forced into a fixed banner size. Real creative dimensions can still affect layout.

The bootstrap starts paused after local Google permission. Genuine CMP permission is required before requests resume; no consent callback means no Google ad requests. Adsterra retains separate explicit local permission and at most one original display-tag initialization per key per page. Native, Social Bar and Smartlink stay inactive. No site-driven refresh or provider waterfall is added.

**More placements are not a guarantee of more filled ads or earnings.** Review Auto ads density/overlays in the AdSense dashboard and keep publisher content dominant. See [multiple-ad placement/setup guide](docs/MULTIPLE-ADS-SETUP.md), [underlying delivery fix](docs/AD-DELIVERY-FIX.md), and `TG_PRIVACY.status()` diagnostics. AI keys do not activate ads. The custom local panel is not a certified CMP or a worldwide compliance guarantee.

## Develop locally

Node **20+** builds the public site with no npm runtime dependencies:

```bash
npm run build
npm run check
npm run serve
```

Preview at `http://127.0.0.1:8080/`. Python **3.12+** and `automation/requirements.txt` support generation and unit tests. C++17 is used for the workflow's additional public-artifact check.

```bash
python -m pip install -r automation/requirements.txt
python -m unittest discover -s automation -p 'test_*.py'
# Legacy renderer tests write their own output; restore the current renderer afterward.
npm run build
npm run check
```

## Project map

```text
blogposts/<slug>/        Article JSON, original media and derivatives
src/                    Owner-maintained design, config, policies and client code
automation/             Build, diagnostics, quota routing, validation and publishing
automation/state/       Persistent quota counters — preserve when updating
.github/workflows/      Generation/commit job + separate Pages deployment job
drafts/                 Complete review bundles, excluded from the public artifact
dist/                   Generated public website only
docs/                   Current setup, tests, visual previews and historical notes
```

**Current guides:** [Start here](START-HERE.md) · [Private/public setup](docs/PRIVATE-REPOSITORY-SETUP.md) · [Diagnostics](docs/ACTIVATION-AND-DIAGNOSTICS.md) · [Free AI safeguards](docs/FREE-ONLY-SETUP.md) · [Deployment](DEPLOYMENT.md)

Local tests reduce risk; they do not prove live key validity, provider accuracy, available quota, hosting entitlement, earnings or permanent error-free operation. No live repository deployment or real-key generation was performed while preparing this release. Older release reports are historical where they conflict with this README.

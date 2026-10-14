> **Current release: Generator v3 + custom domain.** Site files are prepared for `https://technogalaxy.tech`. Read `docs/CUSTOM-DOMAIN-SETUP.md` and `docs/MANUAL-ACTIVATION-CHECKLIST.md`. DNS, account secrets, Pages settings and live advertising remain manual.

# Current release: Free-Only & Consent

Read **docs/FREE-CONSENT-RELEASE.md**, **docs/FREE-ONLY-SETUP.md** and **docs/CONSENT-AND-ADS.md** first. Paid APIs are removed from the active publisher; free-account verification, quotas and secrets are still required. The consent UI and ad adapters are integrated, but real ad IDs, certified CMP setup and live-provider QA remain outstanding. All older paid-API, disabled-consent or placeholder-only guides below are historical where they conflict.

# Mint Prism — current release

See **START-HERE.md**, **docs/MINT-PRISM-RELEASE.md** and **docs/ADS.md** for the current identity, mint palette, refreshed covers, theme-aware diagrams and placeholder-only ad inventory. Prior release guides are historical where they describe visual counts or disabled ads.

# Current release: Natural Editorial 25

Read **START-HERE.md** for the current 25-article release, natural-voice revisions, generator safeguards and GitHub upload steps. Older release material below is historical.

---

# Current release: Orbital Editorial

Read **START-HERE.md** for current deployment steps, 20-article inventory, imagery, dates and future EEE/AI coverage. Earlier material below describes prior releases and may contain superseded counts and visual details.

---

> **Active release: Perspective Expanded.** The site contains 15 source-linked articles, 60 topic-specific generated editorial illustrations, a new aperture identity and header click animation. Start with `START-HERE.md` and `docs/EXPANDED-RELEASE.md`. Older counts, diagrams and design descriptions below are historical.

# TechnoGalaxy

### Signal. Not noise.

A source-linked technology journal for readers who want **useful context, clear explanations and visible evidence**. A graphite-and-ice-blue editorial identity, responsive dark/light reading modes, long-form guides and a separately isolated AI publishing pipeline.

**Repository:** https://github.com/Hriduan/TechnoGalaxy  
**Configured website:** https://hriduan.github.io/TechnoGalaxy/

> This archive is a ready-to-build project, not an already activated publishing account. GitHub Pages, repository permissions, provider model access and API secrets still need the owner's setup. No API key is included.

![TechnoGalaxy desktop homepage in dark mode](docs/visuals/home-desktop.png)

## A publication, not a collection of disconnected templates

- **Ten original source-linked guides** across AI, computing, security, connected devices and the web.
- **Every guide has at least 1,500 main-body words and four article images.** The launch edition ranges from 1,521 to 1,824 body words per guide. Menus, source lists and FAQs do not count toward the minimum.
- A shared visual language with category accents, individual illustrations, takeaways, practical examples, source references, FAQs and related reading.
- Reader retention through clarity, useful navigation and honest limits—not filler, exaggerated urgency or repetitive keywords.
- Local search (`Ctrl/⌘ K`), device-local bookmarks, sharing, reading progress, collapsible outlines, back-to-top and RSS.
- Native smooth scrolling and subtle optional entry motion, with reduced-motion support; no scroll hijacking.
- Static SEO output: descriptive titles, canonical/OG metadata, Article schema, sitemap, RSS and clean routes. No promise of search rankings or invented search-volume data.
- More reserved ad placements: **six per article guide**, and at least two on each other canonical page. **Placeholders only**; no AdSense/Adsterra scripts are loaded.

### Responsive reading

<table>
<tr>
<td valign="top" width="34%"><img src="docs/visuals/home-mobile.png" alt="TechnoGalaxy mobile homepage" width="300" /></td>
<td valign="top" width="66%"><img src="docs/visuals/article-desktop.png" alt="Long-form article with source references and an explanatory diagram" width="760" /><p>Diagrams adapt into vertically stacked, readable mobile layouts instead of shrinking desktop labels into tiny text. Covers are clearly labeled AI concept artwork; diagrams explain mechanisms and are not documentary evidence.</p></td>
</tr>
</table>

## One folder per article

Authoring content is grouped under one main-directory parent: **blogposts/**. Each article owns its text, metadata, cover, inline images, alt text and captions. No article source JSON is scattered across a separate posts database folder, and no generated article media is written into shared source assets.

```text
TechnoGalaxy/
├── blogposts/                       All published article source bundles
│   └── <slug>/
│       ├── article.json             Text, metadata, sources, image placements
│       └── images/                  All media and derivatives for this article
├── drafts/                          Complete review-mode bundles; never served
├── src/                             Owner-maintained shared source
│   ├── assets/                      CSS, reader JS and identity icons
│   ├── templates/layout.html        Shared page shell
│   ├── pages.json                   About, editorial, privacy and contact copy
│   ├── config.json                  Site, category and publishing settings
│   └── feeds.json                   Allowed publishers/feed configuration
├── automation/                      Trusted build, publish, review and checks
├── .github/workflows/publish.yml     Scheduled generation and Pages deployment
├── docs/                            Guides, release results and README visuals
├── dist/                            Generated public artifact; ignored by Git
│   └── blogposts/<slug>/            Rendered index.html + that article's images
├── update                           Owner-run checked Bash update helper
├── update.ps1                       Windows wrapper
├── DEPLOYMENT.md
└── README.md
```

**Source bundle → public bundle:** the build renders `blogposts/<slug>/article.json` into `dist/blogposts/<slug>/index.html` and copies only its media. Authoring JSON is intentionally **not** deployed. `dist/` also contains shared reader assets and rendered archive/topic/information pages. It is an output artifact, not another authoring system.

Launch bundles use `hero.webp`, `thumbnail.webp`, three explanatory SVGs and three mobile SVG variants. New automated bundles use four separately generated concept WebPs plus a thumbnail. The thumbnail/mobile variants are derivatives; the article still displays four illustrations.

Incoming first-release `posts/<slug>/` links redirect to `blogposts/<slug>/`. Search, canonical URLs, RSS and sitemap use the new routes.

## Security boundary: read-only readers, isolated generation

![The shared-source, article-bundle and public-deployment boundaries](docs/visuals/publishing-boundary.svg)

The public website receives **static reader files only**. It has no publishing key, upload endpoint, repository credential or source-write interface. Source templates, automation programs, drafts and article-authoring JSON are excluded from the Pages artifact.

The generator runs in Actions with the repository mounted **read-only** and a separate writable output folder. It cannot modify that mounted source. It necessarily reads its code to execute; this is not a claim that a program can run without reading source or that publicly committed GitHub files are secret. Authorized owners/maintainers can still change source normally.

A trusted promotion step validates paths, media, complete bundles and article requirements. The scheduled commit permits **new article/draft files only**, not source modifications, deletions or overwrites. The generator does not receive a GitHub write token. The later trusted commit step does; GitHub tokens are not natively folder-scoped. See [the exact limits and threat boundary](docs/SECURITY.md).

## Start the website

1. Extract into your **Hriduan/TechnoGalaxy repository clone**, preserving hidden files. For an existing first-release installation, read [the migration guide](docs/MIGRATION.md) first and preserve any additional articles/custom assets.
2. Set **GitHub Settings → Pages → Source → GitHub Actions**. The workflow publishes **dist/** only; do not serve the authoring repository root as branch-based Pages.
3. Install dependencies locally if using the update helper, review the diff, then commit/push to `main`. The static site works without AI credentials.
4. When ready for paid generation, add **OPENAI_API_KEY** to **Settings → Secrets and variables → Actions → Secrets**. Optional **OPENAI_IMAGE_API_KEY** can use a separate image account.
5. Confirm model access. Defaults: writing/review **gpt-4.1**, images **gpt-image-1**. Repository variables **TEXT_MODEL**, **REVIEW_MODEL**, **IMAGE_MODEL** override them. Models must support the request formats used by the publisher.
6. Run **Actions → Build and publish TechnoGalaxy → Run workflow**, selecting **generate**, for a controlled integration test. Inspect the resulting evidence, article and four images before leaving unattended operation enabled.

See [full deployment instructions](DEPLOYMENT.md). The ZIP does not enable Pages, configure your account, bypass branch protection or perform a Git push for you.

## Three daily publishing attempts

Cron: **`17 2,10,17 * * *` UTC**. With **Asia/Dhaka**, the windows are **08:17, 16:17 and 23:17**. Each attempts one article, with a maximum of three auto-published articles per local day. GitHub schedules are best-effort and may be delayed, missed or disabled.

The pipeline researches permitted recent sources, extracts corroborated claims, writes an original draft, performs a separate skeptical review, creates four images, validates the bundle, builds the site and deploys. A missing key, weak evidence, short/repetitive writing, unsupported claim, failed review or missing image causes a **skip**, not a fabricated fallback.

At least twelve distinct corroborated claims are required for automated writing. The target is 1,600–2,200 words with ten useful sections. The hard body minimum is 1,500 words. If evidence cannot support that depth, it must not be padded merely to fill a schedule.

**Automated checks cannot guarantee truth.** The launch guides explain documented mechanisms and clearly mark suggested exercises; they are not invented breaking news, product tests or benchmark reports. Human review is recommended for stronger oversight.

### Review, pause and cost controls

- Pause: repository variable **AUTO_PUBLISH_ENABLED=false**, or `automation.enabled=false` in `src/config.json`.
- Review mode: `automation.mode="review"`; accepted bundles go to `drafts/` and are not built.
- Owner approval: `python automation/approve.py <slug> --reviewed-by "Your name" --confirm-reviewed` only after actually reviewing the draft and original sources.
- Costs: one accepted attempt uses extraction, writing and review text calls plus **four image calls**. Three accepted daily attempts can mean twelve image calls. Failed attempts can still incur charges for completed calls. Review provider pricing, quotas and budget limits; no fixed price is claimed.

Read [automation details](docs/AUTOMATION.md) before adding a live key.

## Git-only owner updates (v3)

Run from the extracted project folder, beside `README.md`, `src/` and `automation/`:

```bash
bash update
```

The first line must say **TechnoGalaxy Simple Updater v3 (Git-only)**. If it still says “Clone … first”, you are running an old file. Extract this ZIP into a fresh folder rather than mixing old and new downloads. In Termux only Git is required (`pkg install git` if missing); the updater requires no Python, pip, chmod, separate checkout or paid API.

Like the GameVerse helper, it initializes Git in the current project folder, connects the intended repository, stages release files, commits a `vX.Y.Z` version and pushes. Unlike the old GameVerse helper, it fetches and retains existing history, does not force-push, never replaces existing tags and does not configure plaintext credential storage. It pushes main and the new tag atomically. Existing remote files absent from the ZIP are retained in the commit; this is an overlay, not a deletion sync. They may appear as unstaged deletions locally until restored from Git; do not blindly run `git add --all`.

Nested clones, dist/, caches, real environment files and unknown local files are not uploaded. Recognizable secrets stop the upload, but no scanner can guarantee that every secret is detected. Existing staged work, another origin or divergent history cause a stop rather than an overwrite. If upload fails after committing, rerunning pushes the pending commit/version tag.

Git author identity is requested if missing. Authentication uses Git's normal prompts and existing configuration. GitHub HTTPS typically requires a personal access token, not an account password; never put a token in this script or chat. Workflow updates require an account/token allowed to update workflow files. Repository protection policies may require an approved pull-request path.

**The phone performs the Git upload only.** Python dependencies, tests, secret scanning, build and validation run in GitHub Actions. “Upload complete” does not mean the workflow or deployment passed. Keep Pages source set to GitHub Actions and check the workflow result.

This v3 helper does not stage automatic file removals, including legacy migration removals. Preserve extra content and follow `docs/MIGRATION.md`; review and commit intentional deletions separately before running the updater. It no longer uses a cached home-directory checkout. Any prior saved checkout or backups are left untouched.

Windows with Git Bash: `./update.ps1 -Message "Update TechnoGalaxy"`.

## Local development and preview

Python **3.12+**:

```bash
python -m pip install -r automation/requirements.txt
python -m unittest discover -s automation -p 'test_*.py'
python automation/build.py
python automation/check_build.py
python automation/scan_secrets.py
python -m http.server 8780 --directory dist
```

Open **http://localhost:8780/**. The ZIP includes a built dist/ for preview, but any source/article change needs a rebuild. Do not edit only a rendered page and expect the next build to retain that change.

Optional browser tests use Node/Playwright and a local server. Docker is required for the isolated publishing path in Actions, not for the ordinary static build.

## Privacy and advertising

The privacy page explains local-storage keys, sharing/search behavior, hosting logs, external correction links, AI-provider processing, retention and reset controls. Reader search, bookmarks and scroll progress are not sent to an AI provider by this release. Public correction issues may expose what you submit; never post private keys or sensitive personal information there.

The supplied site has no reader accounts, newsletter backend or analytics endpoint. Advertisement boxes do not make network requests. Before adding real AdSense/Adsterra snippets, update privacy disclosures and implement the required consent/provider controls. Hiding a placeholder is **not** an advertising-consent record. See [advertising guidance](docs/ADS.md).

## Release validation and honest limits

Local release results include **22 Python tests** and **657 browser checks across 23 canonical routes** at 320, 390, 768 and 1440px. The generated artifact also contains legacy redirect pages and root 404 output. Checks cover local links/SEO metadata, four-image article structure, word gates, source immutability during builds, mocked isolated generation, reader controls, theme persistence and no external reader requests.

[QA details](docs/QA.md) · [Browser results](docs/QA-RESULTS.json) · [Article inventory](docs/ARTICLE-INVENTORY.json)

**Not tested live:** owner-configured publishing APIs, Docker runtime isolation, Git push, account permissions, source-feed availability during unattended use and GitHub Pages deployment. Docker is unavailable on the release-building computer. These require the owner's first manual Actions integration test. No amount of local QA guarantees factual accuracy, security, ad-policy approval, legal compliance, audience retention or search traffic.

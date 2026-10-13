# TechnoGalaxy

**Signal. Not noise.** A new technology journal with a premium dark editorial UI, optional light reading theme, five source-linked launch explainers, category-specific artwork, article source references, search, saved articles, RSS and static SEO output.

Target repository: **https://github.com/Hriduan/TechnoGalaxy**
Default website URL: **https://hriduan.github.io/TechnoGalaxy/**

## Start here

1. Extract this archive into your **TechnoGalaxy repository clone**, preserving hidden files such as `.github/` and `.nojekyll`. Or upload the complete contents to the repository using your preferred Git client.
2. In GitHub **Settings → Pages**, set the source to **GitHub Actions**.
3. Allow the workflow the repository/Pages permissions it needs. If branch protection disallows bot commits, use your normal approved review workflow rather than bypassing protection.
4. In **Settings → Secrets and variables → Actions**, add `OPENAI_API_KEY`. Optionally add `OPENAI_IMAGE_API_KEY` if images use a different OpenAI account.
5. Confirm your account can use the configured models. Defaults are `gpt-4.1` for writing/review and `gpt-image-2.5-flare` for images. Model availability changes: repository variables `TEXT_MODEL`, `REVIEW_MODEL` and `IMAGE_MODEL` override those defaults. Text models must support the Chat Completions JSON-object request used in `tools/publish.py`; image models must support the Image API options in that file.
6. Commit/push to `main`. The workflow builds and deploys the static site; ordinary pushes **do not generate a paid article**.
7. Use **Actions → Build, research and publish TechnoGalaxy → Run workflow**, selecting **generate**, for your first controlled live test. API charges apply. Inspect its summary and the resulting article before leaving unattended auto-publication active.

**The ZIP does not contain an API key, configure your GitHub account, enable Pages, or activate a live publishing account.** The static launch site works before API setup. Scheduled generation stays inactive when its API secret is absent.

## Three daily publishing windows

Cron: `17 2,10,17 * * *` (UTC).

With the default **Asia/Dhaka** timezone, that is **08:17, 16:17 and 23:17** daily. One run attempts one article, with a hard maximum of three automatically published articles per local day. Quality checks can skip publication. GitHub schedules may be delayed or dropped and are not an exact-time delivery guarantee; public-repository schedules can be disabled after prolonged inactivity.

Pause generation with repository variable `AUTO_PUBLISH_ENABLED=false`, or set `automation.enabled=false`. Set `automation.mode="review"` in `site.config.json` for human approval instead of automatic publication.

## What is genuinely automated

Configured publisher feeds → permitted, allowlisted source fetches → recent-topic selection → corroborated claim extraction → exact evidence-quote checks → original article drafting → separate critical-review call → concept-image generation → article/schema validation → source commit → static HTML, archive, sitemap, RSS and Pages deployment.

The workflow skips when evidence, API access, model output, image generation or structural/review checks fail. It never invents a fallback article to meet the schedule. See **docs/AUTOMATION.md** for limits, costs and how to review drafts.

**Automated verification cannot guarantee truth.** Two publisher names do not prove independent original reporting, and a model reviewer can be wrong. Use human-review mode for stronger editorial oversight. The five launch posts are evergreen explainers linked to primary documentation, not fabricated current news or hands-on reviews.

## Design and reader features

- Original graphite/ice-blue publication identity; not copied GameVerse styling.
- Generated cinematic concept artwork, clearly labeled as AI illustrations.
- Shared layouts with category accent, article image, source list, takeaways, FAQ and related stories varying by post.
- Responsive navigation, keyboard search (`Ctrl/⌘ K`), local bookmarks, dark/light theme, sharing and reading progress.
- Static, crawler-readable article content; canonical/OG metadata, Article/NewsArticle schema, sitemap, RSS, pagination and clean routes.
- Stable, reserved **ad placeholders only**. No AdSense/Adsterra network requests, consent pretending or revenue claims. Readers can hide placeholders.
- No fabricated newsletter signups, view counts, popularity rankings or search-volume claims. The follow button uses a real RSS feed.

## Safe updates

In your repository clone:

```bash
chmod +x update
./update "Update TechnoGalaxy"
```

Windows with Git Bash available:

```powershell
./update.ps1 -Message "Update TechnoGalaxy"
```

The helper validates the target repository and branch, scans for recognizable secrets, rebuilds/checks the website and makes a normal push. **It never force-pushes or configures plaintext credential storage.** Authenticate with your existing secure Git/SSH/credential-manager setup. Never put keys in project files.

If remote `main` has changes you do not have, the helper stops. Integrate them safely, resolving any conflicts, then retry. It refuses to initialize an unrelated fresh repository over existing remote history.

## Local development

Requires Python 3.12+; the build and checks use the listed dependencies.

```bash
python -m pip install -r tools/requirements.txt
python tools/build.py
python tools/check_build.py
python -m unittest discover -s tools -p 'test_*.py'
python -m http.server 8780 --directory _site
```

Open `http://localhost:8780/`. Use a local web server, not `file://`, for normal site testing.

Optional Playwright browser QA: `node tools/test-browser.js` with `TEST_BASE_URL` and `CHROMIUM_PATH` pointing to your local server/browser. Install Playwright in your development environment if absent; it is not required by the production Pages workflow.

## Folder structure

```text
.github/workflows/publish.yml   Build, scheduled generation and Pages deployment
assets/css, assets/js          Shared UI; no secret/API publishing logic
assets/media, assets/icons     Optimized editorial artwork and identity
content/posts/                 Published structured article sources
content/drafts/                Human-review drafts; not built into the public website
data/sources.json              Allowlisted feed/publisher configuration
templates/layout.html          One shared page shell
site/pages.json                About, editorial, privacy and contact source copy
tools/                         Build, publish, review, scan and test utilities
docs/                          Setup, editorial and future-ad guidance
posts/, topics/, articles/     Generated deployable clean pages
_site/                         Clean deployment artifact, generated locally/CI
update, update.ps1             Safe helpers for Hriduan/TechnoGalaxy
```

Generated root pages are included for direct upload, while GitHub Actions deploys `_site/`. Edit structured sources/templates/styles and rebuild; do not hand-edit only a generated page.

See **DEPLOYMENT.md**, **docs/AUTOMATION.md**, **docs/ADS.md** and **docs/QA.md**.

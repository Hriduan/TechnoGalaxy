<p align="center"><img src="src/assets/icons/mark.svg" width="80" height="80" alt="TechnoGalaxy TG monogram"></p>
<h1 align="center">TechnoGalaxy</h1>
<p align="center"><strong>A clearer view of what’s next.</strong><br>Original reporting for students, builders and curious minds.<br>Visible evidence. Zero clickbait.</p>
<p align="center"><code>Editorial system v2.2</code> · <code>Static journal + restricted Worker</code> · <code>Source-linked</code></p>
<p align="center"><a href="https://technogalaxy.tech/">Website</a> · <a href="https://technogalaxy.tech/articles/">Journal</a> · <a href="https://technogalaxy.tech/students/">For students</a> · <a href="https://technogalaxy.tech/author/hriduan-omor-siam/">Author</a></p>

![TechnoGalaxy homepage showing the current mint design and an existing student AI-tools article](docs/visuals/v22-home.png)

> **Current source standard: v2.2.** Screenshots below are local renders of this repository, not claims of successful production deployment. Public examples use existing article assets; the private-desk screenshot is an isolated test session with no live credentials or writes. Do not rerun setup on an existing installation.

## Contents

- [What TechnoGalaxy is](#what-technogalaxy-is)
- [The journal and topics](#the-journal-and-topics)
- [For students](#for-students)
- [The editorial desk](#the-editorial-desk)
- [Publication without date tricks](#publication-without-date-tricks)
- [The author system](#the-author-system)
- [Discover and News readiness](#discover-and-news-readiness)
- [The reading experience](#the-reading-experience)
- [Architecture and repository map](#architecture-and-repository-map)
- [Validate and deploy safely](#validate-and-deploy-safely)
- [Public links and community](#public-links-and-community)

## What TechnoGalaxy is

TechnoGalaxy is an independent technology journal founded by **Hriduan Omor Siam**, based in **Dhaka, Bangladesh**. It connects artificial intelligence, computing, electrical and electronic engineering, and student-focused technology guidance with evidence readers can inspect.

The site combines a public static publication with an invitation-protected editorial service. Readers need no editorial account. The existing Mint Prism / Midnight Lagoon design, public article addresses and reading template are retained.

![Current TechnoGalaxy homepage in its existing dark reading theme](docs/visuals/v22-home-dark.png)

## The journal and topics

Read the [journal](https://technogalaxy.tech/articles/) for source-linked explanations, reported updates and practical context. The journal’s compact [topic section](https://technogalaxy.tech/articles/#topics) connects AI, computing, security, connected devices, the web and EEE. Search, local bookmarks, pagination and RSS help readers return to useful work.

![The current journal: compact topic channels, reading-list controls and existing article covers](docs/visuals/v22-journal.png)

### From the existing archive

These are real covers from checked-in article bundles, not stock or placeholder images. Image captions in each article explain their provenance; illustrative artwork is not documentary evidence. These examples are not independently re-fact-checked by this code update.

<table><tr>
<td width="33%"><a href="https://technogalaxy.tech/blogposts/free-ai-tools-every-student-should-actually-use/"><img src="blogposts/admin-free-ai-tools-every-student-should-actually-use-70e59f30/images/cover.jpg" alt="Existing TechnoGalaxy cover artwork for Free AI tools every student should actually use"></a><br><strong>Free AI tools every student should actually use</strong></td>
<td width="33%"><a href="https://technogalaxy.tech/blogposts/free-developer-tools-every-student-should-claim-before-graduating/"><img src="blogposts/admin-free-developer-tools-every-student-should-claim-before-4b0b7187/images/cover.jpg" alt="Existing TechnoGalaxy cover artwork for Free developer tools every student should claim before graduating"></a><br><strong>Free developer tools every student should claim before graduating</strong></td>
<td width="33%"><a href="https://technogalaxy.tech/blogposts/metas-muse-spark-open-a-frontier-model-you-can-download-and-the-catch/"><img src="blogposts/admin-meta-s-muse-spark-open-a-frontier-model-you-can-downloa-b31ed161/images/cover.jpg" alt="Existing TechnoGalaxy cover artwork for Meta's Muse Spark Open: a frontier model you can download — and the catch"></a><br><strong>Meta's Muse Spark Open: a frontier model you can download — and the catch</strong></td>
</tr></table>

The retired `/topics/` hub has a **server-side HTTP 301** to `/articles/#topics` through the Cloudflare Worker. Individual `/topics/<category>/` archives keep their existing addresses and are not intercepted by that redirect. The static hub document remains a fallback for hosts that do not run the Worker; GitHub Pages alone cannot emit this Worker redirect.

## For students

The [student benefits directory](https://technogalaxy.tech/students/) helps readers examine editor-maintained tools and opportunities before visiting a provider. Published offers come from the existing narrowly scoped offers API, separate from static article publication.

![Student directory with eligibility guidance, search and refresh; the local test database has no published offers](docs/visuals/v22-students.png)

- Search the published directory; open **Details & how to claim** for full conditions.
- Review eligibility, eligible regions, deadlines, checked date, official claim links and source/terms links.
- Check cost, renewal, cancellation and identity-verification requirements with the provider.
- TechnoGalaxy does not accept student credentials, enroll readers or redeem offers for them.
- Expired, unpublished and deleted offers do not belong in the public feed. Availability is never guaranteed by a screenshot or old article.

## The editorial desk

The private desk at `/muser_faw/` requires the owner’s existing invitation plus an authorized account. It is not a public sign-up system. Secrets stay in the Worker; draft records, revisions, schedules and account controls use the existing D1 database.

![TechnoGalaxy private editorial desk in an isolated local owner test session](docs/visuals/v22-admin.png)

### Shared library, permissions and previews

- Admins can load the **shared original 25-article library**; their role and account permissions still govern other content. The owner can also load other supported website articles.
- Imported stories retain their source bundles, existing addresses, images, source references, captions and FAQ.
- Per-article author and organisation fields default to **Hriduan Omor Siam** / **TechnoGalaxy**. Both are editable; explicitly clearing them is saved without changing the global profile or other articles. A blank public author name continues to use the profile fallback so the existing Person attribution remains intact.
- The preview shows unsaved content using the public article template and offers mobile/desktop and light/dark views. Live ads, site chrome and third-party fills are not a promise of exact preview behavior.
- Existing ownership, role permissions, review policy, CSRF, revision checks, accuracy/rights checkbox and protected publication boundaries remain in force.

### Published articles say Update

![Existing article publication controls showing Update, the unchanged rights checkbox and Schedule post](docs/visuals/v22-admin-update.png)

A new unpublished story uses **Publish now**; an already-published story uses **Update**, including its confirmation. When review is required, the existing approval gate is still applied—the label never bypasses it. **Schedule post** and the existing UTC scheduling flow are unchanged.

## Publication without date tricks

```mermaid
flowchart LR
    A[Write or edit] --> B[Save private draft]
    B --> C{Publication action}
    C --> D[Publish now: new story]
    C --> E[Update: existing story]
    C --> F[Schedule post: existing UTC flow]
    F --> G[Worker checks due revision]
    D --> H[Existing rights / role / approval checks]
    E --> H
    G --> H
    H --> I[Atomic GitHub commit: article and news index]
    I --> J[Existing validation and Pages build]
    J --> K[Public journal and archive]
```

**A source commit is not a completed deployment.** Public article changes appear after the existing GitHub Pages workflow succeeds. Scheduled publication also needs the existing running Worker cron.

| Field / behavior | v2.2 contract |
| --- | --- |
| `datePublished` | Original publication instant; never replaced by an edit |
| `dateModified` | Last successful public update; private draft saves do not pretend to be public modifications |
| Public byline | Published date; also Last modified when the modification instant is later |
| Admin article list | Original publish date alongside the last known public modification date |
| Article ordering | Publication date, not modification time |
| Existing URL | Editing does not re-slug or move a published article |
| First publication | Publication and modification timestamps start equal |

![Existing article showing separate Published and Last modified dates beside its linked Person author](docs/visuals/v22-article.png)

## The author system

[Hriduan Omor Siam’s author page](https://technogalaxy.tech/author/hriduan-omor-siam/) combines a global profile with a newest-first archive of matching published articles. The existing rounded gradient frame and TG monogram fallback remain; an owner-uploaded authorized picture can replace the logo.

![Author page with the existing gradient TG frame, founder role, biography, ventures and evidence-led mission](docs/visuals/v22-author.png)

The page identifies his role at TechnoGalaxy and his GameVerse venture, location, four coverage tags, mission and digital portfolio. Its Person JSON-LD carries `name`, `jobTitle`, `worksFor`, `url`, `sameAs`, optional uploaded `image`, and only the listed `knowsAbout` topics:

- Artificial intelligence
- Computing
- Electrical and electronic engineering
- Student-focused technology guidance

The [digital portfolio](https://hriduan.github.io/E-Portfolio_JS/index.html) provides context for chip design, RTL verification and practical electronics interests. No employer, qualification or credential is invented here.

Owner-only global Author settings remain separate from per-article attribution. Saving the global profile updates its source in GitHub; public changes follow the existing successful site build.

## Discover and News readiness

These are correctness and eligibility signals, **not guarantees of indexing, Discover placement, Google News acceptance, clicks or rankings**.

| Signal | Implementation |
| --- | --- |
| Large previews | Existing article robots directive: `max-image-preview:large, max-snippet:-1, max-video-preview:-1` |
| Article identity | Existing `NewsArticle` with Person author, absolute images and timezone-aware original/modified dates |
| Breadcrumbs | Separate `BreadcrumbList`: Home → Journal → Article; existing NewsArticle block retained |
| Canonicals | One self-reference on canonical content pages; retained redirects point to their destinations |
| Unique metadata | Pagination and redirect templates distinguish their titles/descriptions; exhaustive artifact audit |
| Main sitemap | All published articles, author and main sections; no draft or retired topic-hub entry |
| Rolling News sitemap | `/news-sitemap.xml`, publication name TechnoGalaxy, language en, only original publication times within the last 48 hours |
| Discovery links | Both existing Sitemap lines remain in robots.txt |

### Why the News endpoint changed

The old handler fetched the public index from back inside its own Cloudflare zone and converted **every fetch/parse failure into HTTP 503**. The public index can be reachable in a normal client while that Worker subrequest fails. Without production Worker logs, the exact underlying edge exception cannot be determined from that generic response.

The updated Worker reads `assets/news-index.json` through the existing authenticated GitHub connection instead. Publication/update/removal commits maintain that allow-listed manifest in the **same non-force Git transaction** as the article operation. Each sitemap GET recalculates the 48-hour window; no browser needs to stay open and no old static XML is served as a fresh window.

- Healthy response: HTTP 200 XML, `X-TG-News: rolling-48h-v2`, `X-TG-News-Catalog: repository`.
- No recent stories: healthy HTTP 200 with a valid empty `urlset`.
- Repository outage, invalid catalog or missing token: HTTP 200 valid empty XML with **`X-TG-News-Catalog: degraded-empty`** and a diagnostic log marker. This deliberately favors the requested no-503 contract; it is not proof that no recent articles exist. The live checker treats degradation as failure requiring operator attention.
- Upstream/edge platform outages cannot be made impossible by application code. The handler itself no longer returns 404/503 for the canonical GET.
- Manual source-only publication outside the normal desk must also rebuild/synchronize the index before claiming the News catalog is current.

Submit both sitemap URLs in [Search Console](https://search.google.com/search-console) **after** the live checker confirms a healthy response. Never alter publication dates to manufacture freshness or promise a CTR improvement from technical changes.

## The reading experience

<table><tr><td width="50%"><img src="docs/visuals/v22-home-mobile.png" alt="The current TechnoGalaxy homepage on a 390-pixel mobile viewport in dark theme"></td><td width="50%"><img src="docs/visuals/v22-article-mobile.png" alt="A current article on mobile, with source-linked author attribution, both dates and reading controls"></td></tr></table>

The article cover remains eager and high-priority, with a matching preload. Intrinsic image dimensions reserve space; existing ad reservations and provider/consent gates remain. Templates use deferred, content-versioned scripts and the existing responsive design. These safeguards are not a measured field Core Web Vitals score: real mobile performance and ad-fill shifts must still be checked after deployment.

**Privacy controls remain available.** Optional advertising permissions, independent provider choices, regional/CMP requirements, withdrawal, GPC/DNT behavior and existing ad IDs are not changed by this update. The custom panel is not a replacement for a certified CMP or legal review.

## Architecture and repository map

```mermaid
flowchart TB
    S[Checked-in article bundles] --> B[Static generator]
    P[Global author profile] --> B
    B --> G[GitHub Pages: public journal]
    W[Restricted Cloudflare Worker] --> D[(Existing D1: drafts and schedules)]
    W --> R[GitHub: source commits and News manifest]
    R --> B
    N[Public News sitemap request] --> W
    O[Student directory] --> A[Existing public offers API]
```

```text
src/author.json                    Global public author profile
src/config.json                    Categories and existing ad configuration
src/pages.json                     Informational-page source
src/client/                        Design, consent, reading UI, student directory
blogposts/<bundle>/article.json     Published source; original dates and source media
assets/news-index.json             Public publication manifest maintained with desk commits
cloudflare-admin/src/               Restricted editor, publication, author and News handlers
cloudflare-admin/migrations/        Existing D1 migrations + additive public modification field
automation/build.mjs                Existing static publication generator
automation/seo-check.mjs            Exhaustive artifact metadata/schema/sitemap audit
automation/verify-v22.py            Read-only live checks; never publishes
.github/workflows/publish.yml       Existing build-and-Pages publication workflow
docs/visuals/                      Real screenshots and existing documentation assets
dist/                              Generated public artifact; not private source
```

The legacy AI generator remains present but paused. This update does not restart it, change AI providers, reset accounts, rotate invitations or create a new database.

## Validate and deploy safely

Use **Node 24** and the checked-in dependency lockfiles.

```bash
npm ci --prefix cloudflare-admin --ignore-scripts --no-audit --no-fund
npm test --prefix cloudflare-admin
npm run deploy --prefix cloudflare-admin -- --dry-run
node automation/build.mjs
node automation/check.mjs
npm run test:discover
npm run test:seo
node automation/stage-public.mjs --check-only
```

Run builds in a disposable QA copy when preparing a source-only commit: the generator synchronizes public files into the checkout as well as `dist/`. Do not use `git add .` for a targeted update.

For an existing deployment:

1. Review and merge only the intended source changes through the existing GitHub workflow; wait for a green Pages deployment.
2. Back up the **existing** Cloudflare D1 database before applying pending migrations. Confirm only the intended additive migration is pending; do not reset or recreate storage.
3. Apply `0007_public_modification.sql` via the existing Wrangler D1 migrations mechanism, then deploy the existing Worker. The deployment guard checks that its new column exists.
4. Keep existing secrets, account settings, invitations, database binding, one-minute cron and private routes.
5. Run the read-only live check:

```bash
python3 automation/verify-v22.py --output /tmp/technogalaxy-v22-live.json
```

Also sign in normally and verify new/Update labels, the unchanged rights/approval/scheduling gates, persistently editable/clearable per-article attribution and a genuine normal article update. Never publish dummy articles to create verification evidence. GitHub README rendering, Search Console and field performance require authenticated/operator checks.

## Public links and community

| Destination | URL |
| --- | --- |
| Website | https://technogalaxy.tech/ |
| Journal / topic section | https://technogalaxy.tech/articles/ · https://technogalaxy.tech/articles/#topics |
| Latest | https://technogalaxy.tech/updates/ |
| Author | https://technogalaxy.tech/author/hriduan-omor-siam/ |
| Student directory | https://technogalaxy.tech/students/ |
| Main sitemap | https://technogalaxy.tech/sitemap.xml |
| News sitemap | https://technogalaxy.tech/news-sitemap.xml |
| Robots | https://technogalaxy.tech/robots.txt |
| Portfolio | https://hriduan.github.io/E-Portfolio_JS/index.html |
| Facebook | https://www.facebook.com/profile.php?id=61595187130938 |
| Instagram | https://www.instagram.com/thetechnogalaxy |
| Substack | https://technogalaxy.substack.com/ |

**Read critically. Follow the evidence. Keep building.**

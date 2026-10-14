> **Superseded activation guide:** Read `FREE-ONLY-SETUP.md` and `CONSENT-AND-ADS.md` for the current free-only publisher and mandatory consent/CMP-gated ads. Earlier content below is historical where it conflicts.

# Publishing automation

## Schedule and activation

The workflow attempts one article at each of `17 2,10,17 * * *` (UTC): **08:17, 16:17, 23:17 in Asia/Dhaka**. It enforces a maximum of three automatically published posts per local day. Schedules are best-effort: GitHub may delay, skip or disable them, and editorial rejection may produce no post.

API access is inactive without `OPENAI_API_KEY` in Actions secrets. An ordinary push builds/deploys but does not request a paid article. A manual workflow run with `generate` selected does.

Disable attempts with `AUTO_PUBLISH_ENABLED=false` (repository variable) or `automation.enabled=false` in **src/config.json**. Change the UTC cron in **.github/workflows/publish.yml** and the displayed schedule together if changing the time windows.

## Article contract

Every published article must have:

- **At least 1,500 words in main section paragraphs alone.** Headings, menus, source lists, captions, FAQs and takeaways do not help meet the minimum. Automated target: 1,600–2,200 words; upper validation limit: 3,000 automated body words / 5,000 general build words.
- A cover and **three inline images** with nonempty alt text and captions. Thumbnails and mobile image variants are derivatives, not extra article illustrations.
- Useful structure, takeaways, source references and relevant keywords—never repeated paragraphs to reach length.
- A headline that matches the evidence; no unsupported rumors, invented tests, benchmark numbers or search popularity.

The extractor requires at least twelve distinct corroborated claims from the available allowed sources. Each claim must have exact evidence quotes from the configured minimum of named publisher domains. Exact matches are structural checks, not semantic proof; a separate critical-review call checks the full draft and same-story relationship. Two publisher names can still reflect the same original reporting. Human review is stronger.

Reader retention means direct answers, logical progression, explanatory examples, useful visuals, navigation and honest limits. It does **not** mean keyword stuffing, suspense that hides the answer, fabricated engagement or a promise of search rankings. If evidence cannot support a substantive 1,500-word article, the workflow must skip—not pad.

## Pipeline and bundle creation

Allowed publisher feeds → permitted recent source fetches → corroborated claim ledger → structured original draft → skeptical review call → **four separate concept-image requests** → staged bundle validation → add-only promotion → static build and link/SEO checks → content-only commit → Pages deployment.

A new slug automatically creates:

```text
blogposts/<slug>/
├── article.json
└── images/
    ├── hero.webp
    ├── context.webp
    ├── mechanism.webp
    ├── perspective.webp
    └── thumbnail.webp
```

Generation writes this structure first under isolated `/output/blogposts/`. Only a fully complete accepted bundle is promoted. The deployed equivalent is **dist/blogposts/<slug>/** with rendered `index.html` and images; authoring JSON is intentionally excluded. Shared templates are not copied into each source bundle or modified by the generator.

Image failures reject the whole attempt. The publishing code removes its incomplete staging folder and never publishes a partially illustrated post. Generated images are concepts, not photographic evidence. Launch articles use an AI concept cover plus three original explanatory diagrams, with readable mobile SVG variants.

## Provider compatibility and costs

Default text/review model: `gpt-4.1`. Default image model: `gpt-image-1`. Account/model availability is not assumed. Override using repository variables `TEXT_MODEL`, `REVIEW_MODEL`, `IMAGE_MODEL`; ensure text models support Chat Completions JSON-object output and image models support the Image API request options in `automation/publish.py`.

One successful attempt uses extraction, writing and review text calls plus **four** image calls. At three successful attempts per day this can be twelve image calls daily. Failed attempts may still incur charges for completed API calls. No fixed cost is claimed; review current provider pricing, quotas, budget limits and model access. The job may take longer than the original single-image release.

## Human-review mode

Set `automation.mode="review"`. Complete bundles are saved to **drafts/<slug>/**, not built or served. After actually reading the article and original sources:

```bash
python automation/approve.py <slug> --reviewed-by "Your name" --confirm-reviewed
python automation/build.py
python automation/check_build.py
./update "Approve reviewed article"
```

Review approval is an owner action and can move a draft; it is not part of the add-only scheduled generation path. Never flag a post human-reviewed merely because a model reviewed it.

## Checks and failure behavior

Missing key, insufficient/restricted sources, duplicate topic, poor evidence, unsupported draft, short body, repetitive text, failed review, missing illustration, unsafe path and invalid bundle all prevent publication. Ordinary content checks are not guarantees of truth. Feed reachability and robots rules may change; inspect skipped status rather than weakening validation simply to fill a schedule.

The public site cannot trigger generation. A local run writes outside the source repository, defaulting to a sibling **technogalaxy-output/** folder. With a key, a local generation run incurs charges; use no-key tests or mocked unit tests first. See **SECURITY.md** and **QA.md** for enforcement and untested live boundaries.

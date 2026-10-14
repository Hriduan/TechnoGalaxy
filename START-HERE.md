> **Current release: Generator v3 + custom domain.** Site files are prepared for `https://technogalaxy.tech`. Read `docs/CUSTOM-DOMAIN-SETUP.md` and `docs/MANUAL-ACTIVATION-CHECKLIST.md`. DNS, account secrets, Pages settings and live advertising remain manual.

# Current release: Free-Only & Consent

Read **docs/FREE-CONSENT-RELEASE.md**, **docs/FREE-ONLY-SETUP.md** and **docs/CONSENT-AND-ADS.md** first. Paid APIs are removed from the active publisher; free-account verification, quotas and secrets are still required. The consent UI and ad adapters are integrated, but real ad IDs, certified CMP setup and live-provider QA remain outstanding. All older paid-API, disabled-consent or placeholder-only guides below are historical where they conflict.

# Current release: Mint Prism

New emerald Prism identity and click animation, pale mint light mode, 25 new cover treatments, 20 paired light/dark diagrams, and reader-first ad reservations across every generated HTML page. Ads are placeholders only; there are no live ad requests or earnings. Start with `docs/MINT-PRISM-RELEASE.md` and `docs/ADS.md`. The previous Natural Editorial release notes below describe preserved content/publishing features; the new visual counts and ad status supersede older design notes.

# TechnoGalaxy — Natural Editorial 25

Complete source project and rebuilt static website. This archive contains **25 distinct articles**, all with at least **1,500 words in their main section paragraphs**. No live repository push or deployment was performed.

## This release

- Five additional source-linked explainers: buck-converter current ripple; op-amp negative feedback; DDR5 on-die ECC; Content Security Policy; probability calibration.
- The previous 20 articles received a professional line edit across **416 paragraphs**, including rewritten openings and targeted changes to formulaic phrasing. Technical qualifications, evidence links and AI-assistance disclosures remain. This is an editorial revision, not a claim that a human reporter wrote or tested the material.
- The five new articles include **20 original explanatory diagrams** with source context and clearly labeled simplified or hypothetical relationships. The previous 80 relevant editorial illustrations are retained. Each of the 25 articles has a cover and three inline images, with an optimized thumbnail. SVG diagram sources are included for future editing. Article figures have full-size diagram links, and archive cards preserve the complete diagrams without cropping their labels.
- All 25 publication dates are redistributed over **2–14 October 2026** in **Asia/Dhaka**: two per day on 2–13 October and one on 14 October. Lists, search and RSS are newest-first. These are adjusted archive dates, not claims of original reporting times. Original timestamps remain in article metadata.
- The Orbital Circuit icon, matching animation and existing site design are retained.

## Upload to your existing repository

1. Extract the ZIP.
2. Copy the **contents inside `TechnoGalaxy/`** into your repository root, including `.github/`, `.gitignore`, `.nojekyll` and `.env.example`. Avoid creating a second nested `TechnoGalaxy/` directory.
3. Preserve your existing `.git/` and private environment files. Review the diff.
4. Run from the repository root:

```bash
npm run build
npm run check
git add --all
git commit -m "Add five explainers and upgrade editorial generation"
git push origin main
```

The inherited `update` script is **not recommended**: it force-pushes and configures plaintext credential storage. Use your normal Git authentication instead. Never commit API keys.

Use **GitHub Actions** as the Pages deployment source. The workflow deploys **`dist/` only**, not the source repository. The configured URL remains `https://hriduan.github.io/TechnoGalaxy`.

## Local preview and validation

The production build needs Node 20 or later and has no npm runtime dependencies:

```bash
npm run build
npm run check
npm run serve
```

Open `http://127.0.0.1:8080/`. Install `automation/requirements.txt` for Python publishing and unit tests. Browser regression tests in `automation/test-orbital.cjs` additionally require Playwright and a Chromium executable; set `CHROMIUM_PATH` and optionally `TEST_BASE_URL` and `QA_SCREENSHOT_DIR`. These optional test tools are not website runtime dependencies.

## Future generator: explicit checks, not just a longer prompt

The versioned contract is `src/editorial-policy.json`. Configuration is in `src/config.json`; prompts and deterministic gates are in `automation/publish.py` and `automation/editorial_policy.py`.

1. **Research:** consult archive briefs and choose an unanswered central question or a materially new evidenced development. EEE and AI remain preferred when sources support them. Existing posts can inspire gaps, never reposts.
2. **Evidence:** reported updates require at least two named publisher domains supporting each extracted factual claim. Quotes must occur in fetched permitted source text. Shared vocabulary is not supporting evidence; vendor assertions stay attributed.
3. **Writing:** target 1,700–2,200 substantive body words. **Under 1,500 is rejected**; headings, FAQs, captions, takeaways and navigation do not count. No padding or repeated sections. The upper body limit for generated posts remains 3,000.
4. **Editing:** a separate line-edit call improves natural professional prose while preserving claims, numbers, conditions and attribution. A maximum of two editorial revisions is allowed. No fake anecdotes, interviews, personal testing or human-authorship claims.
5. **Originality:** normalize titles and slugs, compare bodies across the entire archive, check seven-word overlap and paragraph recycling, then conduct a separate semantic review against all archive briefs and the closest full articles. A new title, date or set of synonyms does not create a new story. Short technical terms and necessary background may recur; substantial recycled prose or the same central question without new substance may not.
6. **Final factual review:** a separate call checks the whole edited draft against the original evidence and claim ledger. Unknown IDs or unsupported claims fail closed.
7. **Images:** require four different claim-linked subjects with an explicit explanatory purpose. No people, humanoids, faces, hands, animals, plants or other living creatures. No generic unrelated tech art, invented chart values, incorrect schematics or pseudo-labels. Every image gets an independent vision review; unavailable or uncertain review means no publication. Alt text describes what the reviewer sees. Concept art remains labeled, not evidence.
8. **Promotion:** add-only bundles cannot overwrite posts. The trusted promotion step repeats archive originality and daily-cap checks before copying any output. A failed image leaves no partially published article.

These checks reduce risk; they cannot mathematically prove originality, truth or visual accuracy. Human editorial review remains valuable, especially for technical diagrams or high-stakes topics. The system does not autonomously rewrite its own policies. Further upgrades should be versioned and regression-tested.

## Cadence and API access

The target is **at least one and at most three posts per Asia/Dhaka day**. Three scheduled attempts remain: 08:17, 16:17 and 23:17. The hard cap counts **all posts**, including manually added articles, and is enforced again during promotion. Setting a larger configuration value cannot raise the hard maximum above three.

**The minimum is a goal, not a guarantee.** Evidence quality, originality and review take priority. Missing credentials, insufficient material, repeated topics, short drafts, failed reviews and unavailable services cause a skip rather than filler or misinformation. Dates on automatically generated future posts are actual generation timestamps, not invented backdates.

Configure GitHub Secrets `OPENAI_API_KEY` and optionally `OPENAI_IMAGE_API_KEY`; the selected review model must support image input. API charges apply. Extra editing, novelty and four vision-review calls increase cost and may increase the number of skipped runs. No paid generation or scheduled API run was activated as part of preparing this archive. The existing `AUTO_PUBLISH_ENABLED` repository variable can control generation.

## Current records

- `docs/ARTICLE-INVENTORY.json`: 25 titles, dates and body counts.
- `docs/VOICE-REVISION-AUDIT.json`: prior 20 article revision records.
- `docs/EDITORIAL-IMAGE-MANIFEST.json`: 100 image roles, descriptions and hashes.
- `docs/PUBLICATION-SCHEDULE.json`: adjusted date ledger.
- `docs/NATURAL-EDITORIAL-QA.json`: current validation results.
- `docs/ORIGINALITY-AUDIT.json`: measured archive screening for the new articles.
- `docs/NATURAL-EDITORIAL-RELEASE.md`: current release notes.

Earlier Orbital and Perspective release reports are historical and may contain superseded counts, dates and validation totals. This guide takes precedence. Source code in a public GitHub repository is not private merely because the deployed site hides authoring links.

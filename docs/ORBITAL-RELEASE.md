# TechnoGalaxy — Orbital Editorial Release

A complete, GitHub-ready source project with a rebuilt static site. No live repository push or deployment was performed.

## What changed

- **20 unique articles**: the original 15 text bodies, FAQs and source lists are preserved, plus five new source-linked explainers (each over 1,500 body words).
- New EEE stories: transformer efficiency, ADC sampling/aliasing, and solar MPPT.
- New AI stories: evaluating RAG and predictive maintenance using sensor data.
- **80 replacement editorial images**: one standalone landscape cover and three related inline compositions per article; covers also have optimized thumbnails. Images depict equipment, circuitry, infrastructure, documents and other nonliving subjects, without humans, animals or plants. AI-generated artwork is labeled and is not evidence, an exact circuit diagram or a product photograph.
- The **Orbital Circuit** identity combines a G monogram, a circuit hexagon and a copper data orbit. Header, footer, SVG favicon, PNG fallback and touch icon match. Clicking the header brand animates the orbit and returns home; reduced-motion and modified-click behavior is retained.
- All 20 archive entries are re-dated over **5–14 October 2026**, with **two posts each day**, using **Asia/Dhaka**. Archives, latest updates, the home feed, search index and RSS are newest-first. Original timestamps are retained in private article metadata for traceability. These are editorially adjusted archive dates, not claims of original reporting dates.
- A dedicated EEE topic page and search/filter support are added. Future automation prefers EEE and AI when corroborated material is available; IEEE Spectrum and EE Times feeds join the existing sources.
- The publisher's three-post daily cap now counts **all** posts published on the local calendar day, not only automated posts.
- Asset-aware release fingerprints refresh changed images and icons without stale cached bundles.

## Push to your existing GitHub repository

1. Extract the ZIP.
2. Copy the **contents inside `TechnoGalaxy/`** into your existing repository's root (do not create a nested `TechnoGalaxy/TechnoGalaxy/` folder). Include `.github/`, `.gitignore`, `.nojekyll` and `.env.example`.
3. Preserve your existing `.git/` directory and any private local environment file. Review your diff.
4. From the repository root, run:

```bash
npm run build
npm run check
git add --all
git commit -m "Refresh editorial imagery, orbital identity and EEE/AI coverage"
git push origin main
```

These commands assume the existing repository and remote are already configured. Authenticate using your normal Git tooling. No credentials belong in source files.

The inherited `update` script is preserved but is **not the recommended upload method**: it force-pushes and configures plaintext credential storage. Review it before choosing to run it.

## GitHub Pages

Use **GitHub Actions** as the Pages source. The included workflow builds and deploys **only `dist/`**. Source content, configuration and authoring tools must not be publicly served as the website. The existing site URL remains `https://hriduan.github.io/TechnoGalaxy`; change `src/config.json` if deploying elsewhere.

## Local preview

Node 20 or later is sufficient for the dependency-free static build:

```bash
npm run build
npm run check
npm run serve
```

Open `http://127.0.0.1:8080/`. The preview serves `dist/` only. Python publishing/validation requirements remain in `automation/requirements.txt`.

## Future articles and cadence

The scheduled workflow retains three daily attempts (08:17, 16:17 and 23:17 Asia/Dhaka). Set GitHub Secrets `OPENAI_API_KEY` and, optionally, `OPENAI_IMAGE_API_KEY` for generation; API charges apply. Existing source, originality, review and image requirements remain in force. EEE/AI preferences and the nonliving-subject image policy live in `src/config.json` and are passed into generation prompts.

The existing archive meets the requested 1–3 posts per day exactly. Future publishing has a hard maximum of three per local day and a target minimum of one, but **cannot guarantee a post every day**: insufficient evidence, unavailable services, missing keys or failed review cause a skip rather than fabricated or duplicate material. No future API generation or paid scheduled run was activated during this preparation. Review generated imagery before publication when strict visual compliance is essential; prompt constraints alone cannot guarantee future outputs.

## Source files

- Article data and artwork: `blogposts/<slug>/article.json` and `images/`.
- Active website generator: `automation/build.mjs`.
- Active reader styles, JavaScript and icon: `src/client/`.
- Publishing and feed configuration: `src/config.json`, `src/feeds.json`.
- Canonical public deployment: `dist/`; the root copy is synchronized for convenience.
- Current inventory, image provenance and date ledger: `docs/ARTICLE-INVENTORY.json`, `docs/EDITORIAL-IMAGE-MANIFEST.json`, `docs/PUBLICATION-SCHEDULE.json`.
- Current validation: `docs/ORBITAL-QA.json`.

Earlier release guides, screenshots and QA records are historical. The current release documents above take precedence. Making source links invisible does not make a public GitHub repository private. Repository visibility and hosting permissions have not been changed.

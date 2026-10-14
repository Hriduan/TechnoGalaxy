# TechnoGalaxy Perspective — expanded editorial release

The root homepage is `index.html`. This release replaces Studio with a warm ivory / forest-green editorial design and a separate deep-green dark theme. The journal now contains 15 distinct articles. The original ten article bodies, FAQs and source lists are retained; all 15 articles have refreshed topic-specific editorial artwork.

## Upload the project

Extract this ZIP into a **fresh folder**, enter `TechnoGalaxy`, then run:

```bash
bash update
```

The GameVerse-matched updater is unchanged. It force-pushes main and tags and enables plaintext credential storage. Review those risks before using it. Git authentication and author identity are required. No live push was performed during preparation.

For GitHub Pages, use **GitHub Actions** as the Pages source. The included workflow builds and deploys **only `dist/`**. Never serve the full project folder publicly: it contains your source and owner tooling.

## Phone preview

```bash
pkg install nodejs
npm run serve
```

Open `http://127.0.0.1:8080/` in the browser on the same phone. The preview serves only `dist/`; source-file requests return 404 and write methods return 405. Do not preview inside a ZIP viewer.

## New in this release

- Five source-linked explainers: Wi-Fi 7, NVMe/M.2 SSD compatibility, OAuth PKCE, AVIF and AI model quantization.
- 60 topic-specific AI-generated editorial images: one cover and three inline illustrations per article. These are clearly labeled, not documentary photographs or performance evidence. Obsolete diagrams were removed.
- A modern aperture/star icon in the header, footer, favicon and touch icon.
- A short icon rotation and wordmark response when the header identity is activated; normal home navigation follows. Reduced-motion users get immediate navigation without animation. Modified clicks are unchanged.
- Latest Updates remains the visitor destination; RSS remains a secondary subscription option.

## Visitor changes

- The latest-updates page is the normal RSS destination, with a copyable feed address.
- The XML RSS feed remains valid and has an optional browser stylesheet. Browser XSLT support varies; the HTML updates page is the durable visitor experience.
- Owner-repository and GitHub issue-tracker links are removed.
- Footer reset controls and ad placeholders are removed. Reader actions are search, topic navigation, reading list, appearance and sharing.
- Un-saving a bookmark affects only this device; it cannot delete a story.
- Feedback is an honest local-only checklist. No public editorial email or submission backend is configured.

## Important privacy boundary

Removing repository links does **not** hide or restrict a public GitHub repository. Visitors can still discover a public repository independently, and the GitHub Pages address reveals the hosting account. To make the source inaccessible, make it private and select a hosting/deployment configuration that supports private-source publishing. This release does not change repository visibility, permissions or your hosting provider.

## Editing and verification

```bash
npm run build
npm run check
```

Active source: `src/client/` and `automation/build.mjs`. C++ remains available for independent validation (`npm run native:build`, then `npm run native:check`). The separate AI publishing workflow is retained.

Read `docs/EXPANDED-RELEASE.md`, `docs/EXPANDED-QA.json` and `docs/EDITORIAL-IMAGE-MANIFEST.json` for this release. Earlier guides and QA files are historical, not the current visitor experience.

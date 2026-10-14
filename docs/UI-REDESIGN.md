# TechnoGalaxy Studio — complete light and dark UI redesign

This is the active UI release. The article text, images, JSON source bundles, sources, FAQs, captions and policy-page source remain unchanged. The redesign affects layout, styling, asset delivery and reader controls.

## Design changes

- A compact, sticky header with a new vector identity, active navigation and 44px controls.
- A focused introduction, an image-backed featured story and a curated editor's rail.
- Consistent card geometry, spacing, typography, category labels and metadata.
- A balanced six-story homepage grid; category and saved filters can reveal the other original stories. The full journal always contains all ten launch articles.
- Dedicated light and dark surface, border, text, accent and control colors. System appearance is respected unless a reader selects a theme. Theme icons reflect the next available appearance.
- Reworked mobile navigation, search dialog, article reading, table of contents, FAQ, sources, policy pages, topic cards and footer.
- Ad placeholders appear below the content instead of occupying the top of every page. No live ad services are activated.

## Styling-delivery upgrade

The screenshot supplied with this request showed compressed navigation and missing layout styling. The live website inspected during the rebuild returned the previous release's matching CSS, so the screenshot alone does not prove a particular server or browser-cache failure.

To remove that failure mode from this release, every rendered page embeds the **complete active design system** in `style#tg-design`. It does not fetch a separate stylesheet or remote fonts to render correctly. Reader JavaScript and public search data use versioned filenames such as `app.<release>.js`, matched to the generated page. Compatibility `app.js`, `public-data.js` and `styles.css` copies remain for local tools, but the page does not rely on a cached stylesheet URL.

Never substitute the older `src/assets/css/styles.css` for the active design. Active UI source is in `src/client/`; the Node renderer is `automation/build.mjs`. The legacy source assets remain intact for compatibility.

## Upload

Extract into a fresh folder. From the main `TechnoGalaxy` directory:

```bash
bash update
```

The GameVerse-matched updater is byte-for-byte unchanged. It includes force-pushing the main branch and tags and enabling plaintext credential storage; review those risks before uploading. No GitHub push was performed while preparing this archive.

Set repository Settings → Pages → Source to **GitHub Actions**. Wait for the included deployment workflow to complete before checking the site, then refresh the page. The workflow builds the active JavaScript renderer and uploads only the public `dist/` artifact. `build.json` and the `data-design-release` attribute on the embedded style block identify the deployed release.

## Phone preview

Do not judge the website inside a ZIP viewer. Enter the extracted project in Termux:

```bash
pkg install nodejs
npm run serve
```

Open `http://127.0.0.1:8080/` in the browser on that same device. Ready-built pages are included. Stop the preview with Ctrl+C.

## Edit and validate

```bash
npm run build
npm run check
```

Optional C++ tools:

```bash
pkg install clang
npm run native:build
npm run native:check
```

The primary website and build use JavaScript; C++ provides independent validation and an optional local server. The isolated Python AI publisher and its original schedule are retained separately. Provider authentication, a real Termux installation, a live GitHub deployment and paid AI publishing are not proven by local UI tests.

## Content verification

`docs/CONTENT-PRESERVATION.json` records hashes for 98 original source-content files. `docs/UI-REDESIGN-QA.json` records this design release's local checks. Earlier README and QA reports are retained as historical documents; use this guide for the Studio interface.

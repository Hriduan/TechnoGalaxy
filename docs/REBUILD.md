# Rebuilt TechnoGalaxy: JavaScript + C++

The active website has been rebuilt with dependency-free JavaScript, semantic HTML and responsive CSS. Every original article JSON, image, section, source, FAQ, date, takeaway and policy-page source is retained unchanged. The older authoring files and documentation remain for reference; where their build instructions differ, use this guide.

## Layout

- `index.html`: working homepage in the main project directory.
- `assets/`: browser CSS, JavaScript, search data and original visual assets.
- `articles/`, `topics/`, `about/`, `editorial/`, `privacy/`, `contact/`: public pages.
- `blogposts/<slug>/article.json` and `images/`: unchanged original authoring bundles.
- `blogposts/<slug>/index.html`: rendered full article, alongside its original bundle.
- `posts/<slug>/`: old article links redirect to the current route.
- `src/client/`: new reader UI source.
- `automation/build.mjs`: Node.js renderer and root/dist synchronization.
- `automation/check.mjs`: content and local-link checks.
- `automation/native/site.cpp`: C++17 validator and local-only HTTP server.
- `dist/`: **only public files**; this is what GitHub Pages deploys. Authoring JSON, drafts and automation files are excluded.

## Termux: upload

The `update` script is unchanged from the GameVerse-matched version. Run it in the project directory:

```bash
bash update
```

The existing GameVerse behavior includes force-pushing the main branch and tags and enabling Git's plaintext credential helper. This can overwrite remote changes and store credentials unencrypted. GitHub authentication, Git author identity, network access and repository permissions still apply. No ZIP can bypass those requirements.

## Termux: build and preview without Python

```bash
pkg install nodejs clang
npm run build
npm run check
npm run native:build
npm run native:check
npm run native:serve
```

Open `http://127.0.0.1:8080/` on the **same device**. Stop the server with Ctrl+C. If you prefer JavaScript serving, run `npm run serve` instead. Do not run both on the same port. No npm dependencies are required; Node.js 20+ is supported. C++17 compilation needs a compiler; the ZIP does not contain a platform-specific executable.

The supplied root homepage also supports direct opening as a file where the browser permits local scripts and directory links. HTTP preview is more reliable on Android, especially when a file manager uses a content URI instead of a normal filesystem URL. Use the local server rather than judging the website through a ZIP viewer.

## GitHub Pages

In repository Settings → Pages, choose **GitHub Actions** as the deployment source. The included workflow builds with Node.js, validates with JavaScript and C++, and uploads only `dist/`. Check the Actions run for deployment success. The project prefix `/TechnoGalaxy/` is preserved through relative asset and navigation paths.

## Interactive controls

Search, keyboard shortcuts, bookmarks, category filters, saved-only filtering, dark/light mode, mobile navigation, ad-placeholder preferences, reset preferences, article outlines, FAQ expansion, sharing and back-to-top are implemented anew. Content never starts transparent or depends on an animation/observer to become visible. Dialogs are closed by default; closing search removes the modal backdrop. Blocked local storage falls back to in-memory preferences.

Ads remain **placeholders only**; no live advertising SDK is introduced. No reader accounts, invented contact endpoints, remote fonts or analytics are added.

## Existing article generation

The original isolated Python publisher, source validation, Docker isolation and three-run schedule are retained for compatibility, not rewritten or removed. Python is not needed for the active website build, browser interface, local JavaScript preview or C++ tools. The scheduled AI publisher still needs its existing provider credentials and Python container. It is separate from visitors' browsers.

The trusted workflow validates add-only source bundles before building, then stages only verified generated public files. Generated root pages stay synchronized after publication. The generator never receives Git credentials. The old `automation/build.py` remains solely for legacy publisher validation and tests; use `node automation/build.mjs` to build this release.

## Verification boundary

Content preservation is checked against the supplied archive using SHA-256 hashes. JavaScript validates all article paragraphs, headings, FAQs, captions, source URLs and policy bodies. C++ independently checks the public artifact's local paths. Local browser checks cover desktop/mobile layouts and the main interactive flows. These checks do not prove a real Termux installation, GitHub push, live Pages deployment or paid AI generation has succeeded.

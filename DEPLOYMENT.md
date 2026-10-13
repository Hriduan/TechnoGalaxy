> **October 2026 ad update:** Read `PUBLISH-CHECKLIST.md` and `AD-CONFIGURATION.md` first. Full live advertising is not yet activated: exact Adsterra banner/native/Smartlink codes are now configured, but a connected CMP is still missing; the consent gate remains on. Read ADSENSE-SETUP.md for dashboard steps. See `AD-RELEASE-QA.json` for current mocked ad/layout checks. Older test notes below describe earlier releases.

# One ZIP. Complete upload. Automatic deployment.

## This release’s archive structure

`GameVerse-All-In-One.zip` has **no enclosing folder**. Extract it and upload all contents to your GitHub repository root, including the hidden `.github/` directory and `.nojekyll` file. `index.html`, `assets/`, `games/`, `site.config.json`, authored pages in `site/`, templates, tools and documentation are included. Do not upload only HTML or omit the release assets.

Only one archive is delivered. There is no separate source ZIP and no `_site/` directory inside it. The build can recreate `_site/` locally or in GitHub Actions, and refreshes the generated deployable root files too.

## Option A / automatic source and configuration updates

Choose **Settings → Pages → Source → GitHub Actions**. Push to `main`, or run the included **Build and publish GameVerse** workflow. It generates and publishes the complete public `_site/` output, without developer files. Later commits to authored pages, source assets, game data or `site.config.json` rebuild automatically.

## Option B / upload-ready branch hosting

Choose **Settings → Pages → Deploy from a branch → your branch → / (root)**. The archive’s root is already built; the initial upload can deploy without a local build. This method also publishes development files from that branch root. The project contains no required private credentials; never store passwords/API secrets in public browser configuration.

For later edits, rebuild locally and commit the resulting generated root files, or use Option A. GitHub Pages still has its own commit/deployment processing delay. “Automatic” does not mean zero-delay realtime publication.

## Refresh an old deployment on your phone

After the Pages deployment completes, open `repair.html` at your actual website root. Choose **Refresh game files** while online. It checks the build, unregisters only this app’s exact service-worker scope, deletes only its file caches and keeps saved scores/favorites. It continues without ad requests for the browser session.

If repair says the build is missing, confirm the deployment completed and that the complete archive was uploaded to the configured branch/folder. Closing old game tabs also lets a waiting worker activate. Do not clear all browser storage before exporting a save code.

## Verify

1. `build.json` at the site root should show a revision and the discovered game count.
2. The footer build label should match the first eight revision characters.
3. The library should show all artwork/icons; favorites, search, sort and genre links should work.
4. Start each game and test touch/keyboard, pause/resume, fullscreen, sound and repeat on your device.
5. Open, close and reopen settings; export a save code before migrating devices.

The provided tests use local root/repository/nested subpaths. The live repository was not modified or inspected. If a live game still fails, `window.GameVerseLoadDiagnostics` includes the root, build and error information.

## Editing

Edit `site/` for authored page HTML, `templates/` for per-game pages, and `assets/js/` / `assets/css/` for behavior/design. Edit public ad keys/approved URLs in `ad-providers.json`; JSON-only changes require publication but no application rebuild. Use `site.config.json` for site identity and your real production URL. See `AD-CONFIGURATION.md` for consent requirements. Run `node tools/build-catalog.js` or push through Actions. Root HTML and `assets/releases/<revision>/` are generated and must not be hand-edited.

To recreate this delivery format, run `node tools/package-site.js /path/to/GameVerse-All-In-One.zip`.

# TechnoGalaxy — Mint Prism release

## What's new
- A faceted emerald/mint Prism G identity, copper sparkle, matching SVG/PNG/apple-touch icons, and a short 420ms prism-alignment click response. Reduced-motion preferences bypass animation and retain normal navigation.
- Refreshing pale mint light background, tinted near-white surfaces and coordinated borders; dark reading mode retained.
- Twenty-five redesigned, exactly relevant graphic article covers and optimized 800×450 thumbnails. Prior nonliving AI-assisted photo-concept art remains labeled; five original vector concepts accompany the newer technical explainers. Covers are not clickbait, documentary evidence or measured results.
- Twenty source-linked explanatory diagrams with separate high-contrast light/dark SVG and WebP versions. The five earlier lead diagrams remain in their articles, so a new cover does not remove the technical explanation. Full-size links follow the selected theme.
- Responsive, reserved ad inventory on every generated HTML page with strict spacing and no takeover formats. Six slots per desktop guide/five on mobile, only two within the reading body. Other pages use fewer appropriate placements. Read `docs/ADS.md` before any provider integration.
- Future image prompts/review instructions explicitly prioritize relevant thumbnail-scale composition, professional contrast and accurate illustrative relationships over sensationalism. Exact diagrams should be source-grounded code drawings, not hallucinated image-model schematics.

## Unchanged
All 25 article titles, paragraph text, source references, dates and minimum 1,500-word requirement are preserved. Existing originality, corroboration, professional-voice and daily maximum-three publishing safeguards remain. This release makes no claim of human authorship, guaranteed accuracy, click-through improvement, ad revenue or unchanged retention.

## Ad status
The slots are labeled placeholders; they make no advertising requests and cannot earn money. Provider approval, slot IDs, an appropriate consent implementation and real-creative QA are still required. Never add scripts blindly to every page. Visitor searches, bookmarks and reading preferences remain local.

## Use and deploy
Extract the ZIP. Read `START-HERE.md`. Copy the contents of `TechnoGalaxy/` into the repository root, including `.github/`, `.gitignore` and `.env.example`; do not accidentally nest the project. Never upload a real `.env` file. Use normal Git operations, not historical force-push shortcuts. `npm run build && npm run check` needs Node 20+. `npm run serve` previews locally. Deploy only `dist/`; source configuration and publisher credentials must not be public.

## Editable visual sources
Each article's `images/cover.svg` is editable. Diagram SVGs include the light and `-dark` forms. WebPs and thumbnails are already rendered. Optional `automation/render_visual_assets.py --chromium /path/to/chromium` rerenders artwork with Pillow and Python Playwright; these are optional authoring dependencies, not runtime requirements. Update image hashes after editing source artwork. Production build is dependency-free.

See `docs/MINT-VISUAL-AUDIT.json`, `docs/EDITORIAL-IMAGE-MANIFEST.json`, `docs/MINT-REGRESSION-QA.json` and `docs/MINT-AD-THEME-QA.json` for release checks. Automated/browser results concern this release and its placeholders, not unknown ad-network creatives or paid future generation.

# Release QA

The local test suite checks article length/media structure, media path confinement, duplicate paragraphs, staged content allowlists, symlink/unknown-file rejection, build immutability, mocked four-image generation and existing claim/source/review gates. Static checks cover local links, metadata, JSON-LD, image dimensions, RSS/sitemap and exclusion of authoring material from public output.

```bash
python -m unittest discover -s automation -p 'test_*.py'
python automation/build.py
python automation/check_build.py
python automation/scan_secrets.py
python automation/publish.py  # no key: no API call
```

Optional browser QA requires Node and Playwright in your local development environment:

```bash
TEST_BASE_URL=http://127.0.0.1:8780 CHROMIUM_PATH=/path/to/chromium node automation/test-browser.js
```

The suite tests all canonical routes at 320, 390, 768 and 1440px, verifies no external reader requests, and exercises search, bookmarks, menus, FAQs, outline navigation, progress, themes, ad hiding, preference reset and an incoming legacy-route redirect. Every article has one cover and three inline images. Desktop diagrams have separate readable mobile variants.

See **QA-RESULTS.json** and **ARTICLE-INVENTORY.json** for local measurements. Screenshots and visual inspections are separate from structural checks. No live API charges or GitHub deployment is claimed. Docker is unavailable in this computer, so the configured container/mount boundary needs the owner's Actions test. Mocked model outputs prove the program's paths and failure behavior, not factual quality of a future AI article.

Additional ad scripts, accounts, custom domains, new models or source feeds require new integration checks. Automated review is not a truth guarantee, and this privacy policy is not a legal-compliance certification.

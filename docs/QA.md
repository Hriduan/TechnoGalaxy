# Release QA

Release checks cover static output, local links and images, canonical/OG metadata, JSON-LD, RSS/sitemap, secret scanning, source/evidence gates, missing-key behavior, responsive UI and local reader interactions. Browser QA uses no real AI key and incurs no API charges.

The ZIP includes a functional publishing pipeline, but live text/image generation and GitHub deployment cannot be tested without the owner's configured API account, model access, repository credentials and Pages settings. Automated review is not a guarantee of factual correctness. Runtime source feeds can be blocked or unavailable and should be checked before unattended use.

Run:

```bash
python tools/build.py
python tools/check_build.py
python tools/scan_secrets.py
python -m unittest discover -s tools -p 'test_*.py'
python tools/publish.py  # no key: skips without any API call
```

Optional browser tests with a local server and Playwright installed:

```bash
TEST_BASE_URL=http://127.0.0.1:8780 CHROMIUM_PATH=/path/to/chromium node tools/test-browser.js
```

See `docs/QA-RESULTS.json` for the final local release results. Visual inspections are separate from mechanical tests.

# Current release QA

See `MULTIPLE-ADS-RELEASE-QA.json` and `MULTIPLE-ADS-QA.json` for this release. The original `AD-DELIVERY-RELEASE-QA.json` describes the preceding release. `AD-DELIVERY-ALL-QA.json` is also rerun on the current code. Earlier AdSense, consent and Adsterra QA files describe previous releases; in particular their global CMP-ID gates, disabled AdSense and sandbox-wrapper claims are historical, not the current implementation.

Reproduce unit and build checks:

```sh
python -m unittest discover -s automation -p 'test_*.py'
npm run build
npm run check
node automation/stage-public.mjs --check-only
python automation/scan_secrets.py
```

The Python legacy-renderer tests write generated output; always rebuild afterward as shown. The optional browser suites require Playwright and a Chromium executable, and a running `npm run serve` on localhost:8080. Set `CHROMIUM_PATH` to that executable, then run `node automation/test-multiple-ads.cjs`, `node automation/test-ad-delivery.cjs`, `node automation/test-mint.cjs` and `node automation/test-orbital.cjs`. Screenshots go to ignored qa-previews by default. All provider HTTPS requests are intercepted; no live ad scripts, clicks or impressions are exercised. Fixture CMP responses are tests only and are not installed on the website.

247 multiple-unit checks, 390 ad/consent checks, 518 ad/theme layout checks and 632 route/feature checks passed (1,787 browser assertions), with 121 Python unit tests. Code readiness is distinct from live consent, provider fill, hosting deployment and legal compliance. See AD-DELIVERY-FIX.md for account-side checks and recorded live observations.

Current placement/setup guide: MULTIPLE-ADS-SETUP.md. SDK fixtures test separate elements using the same supplied unit, a shared script, rejection, unfilled inventory, manual-only mode and flexible heights above the reserved minimum. No live ads are clicked or fetched.

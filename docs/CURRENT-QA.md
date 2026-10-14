# Current release QA

See `AD-DELIVERY-RELEASE-QA.json` and `AD-DELIVERY-ALL-QA.json` for this release. Earlier AdSense, consent and Adsterra QA files describe previous releases; in particular their global CMP-ID gates, disabled AdSense and sandbox-wrapper claims are historical, not the current implementation.

Reproduce unit and build checks:

```sh
python -m unittest discover -s automation -p 'test_*.py'
npm run build
npm run check
node automation/stage-public.mjs --check-only
python automation/scan_secrets.py
```

The Python legacy-renderer tests write generated output; always rebuild afterward as shown. The optional browser suites require Playwright and a Chromium executable, and a running `npm run serve` on localhost:8080. Set `CHROMIUM_PATH` to that executable, then run `node automation/test-ad-delivery.cjs`, `node automation/test-mint.cjs` and `node automation/test-orbital.cjs`. Screenshots go to ignored qa-previews by default. All provider HTTPS requests are intercepted; no live ad scripts, clicks or impressions are exercised. Fixture CMP responses are tests only and are not installed on the website.

390 ad/consent checks, 518 ad/theme layout checks and 632 route/feature checks passed, with 113 Python unit tests. Code readiness is distinct from live consent, provider fill, hosting deployment and legal compliance. See AD-DELIVERY-FIX.md for account-side checks and recorded live observations.

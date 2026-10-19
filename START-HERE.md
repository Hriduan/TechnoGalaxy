> **Student offers repair:** Follow [docs/STUDENT-OFFERS-REPAIR.md](docs/STUDENT-OFFERS-REPAIR.md) for offers navigation, feed/storage checks, safe deployment and cleanup. The obsolete force-push `update` helper has been removed. Existing articles, ads, accounts and database binding are preserved.

> **Admin 404 / existing Cloudflare setup:** use [ROUTING-FIX-START-HERE.md](ROUTING-FIX-START-HERE.md). The 2.1.0 private gate requires the owner-generated invitation; the bare URL is intentionally hidden.

> **Current master + scheduling update:** Start with [ADMIN-START-HERE.md](ADMIN-START-HERE.md). Includes all-post master access, own-post contributor editing/removal, both-role scheduling and redesigned social buttons beneath the footer slogan. Cloudflare setup/upgrade is required; static upload alone cannot activate the desk. The legacy automatic generator is retained but paused. This guide supersedes older automation and admin-permission descriptions below.

> **Current ad coverage release:** See [docs/AD-COVERAGE-UPDATE.md](docs/AD-COVERAGE-UPDATE.md). It supersedes older native-disabled, fixed-count and no-fallback descriptions below.

> **Current multiple-ad update:** Owner-supplied responsive display unit `7642305346` is now configured alongside Auto ads. See [placement plan and upload guide](docs/MULTIPLE-ADS-SETUP.md). Earlier references below to an empty manual-unit map or Auto-ads-only setup are historical. Consent and provider-fill limitations still apply.

> **Advertising update:** See [current delivery guide](docs/AD-DELIVERY-FIX.md). It supersedes older claims below about disabled AdSense, manual-unit requirements, a global CMP-ID gate or an Adsterra sandbox wrapper. Publishing/private-runner instructions are unchanged.

# TechnoGalaxy — start here

**Current release: Auto Ads Delivery Fix / Mint Prism + Midnight Lagoon.**

Read [README.md](README.md) for the current site and setup. Then use [private/public setup](docs/PRIVATE-REPOSITORY-SETUP.md) and [activation diagnostics](docs/ACTIVATION-AND-DIAGNOSTICS.md).

AdSense seller authorization is now included: see [ads.txt setup](docs/ADSENSE-AUTHORIZATION.md). Auto ads is enabled without manual slot IDs. The actual published Google consent message must initialize and report permission before paused requests resume.

Every generated page also includes the supplied AdSense header snippet in an inert consent-controlled template; see [header integration](docs/ADSENSE-HEADER.md). It loads paused after local Google permission; it does not bypass the real Google consent flow.

## What changed

- The same guarded generator now supports private, internal and public repositories.
- Private/internal runs require `TG_ACTIONS_FREE_ONLY_CONFIRMED=true` after checking actual included Actions usage and account-side overage blocking. The existing actual `TG_FREE_VERIFIED_AT` date also applies; renew only after rechecking.
- Generation/commit and Pages deployment are separate jobs. Pages failure does not undo committed articles. Pages from private source requires an eligible GitHub plan.
- Optional `TG_PAGES_DEPLOY_ENABLED=false` skips Pages work, not generation; another hosting integration must be configured separately if you use one.
- README is rewritten for the current Prism identity, mint light mode, Midnight Lagoon dark mode, 25 articles and consent-gated ads.
- API free-plan checks, persistent budgets, mandatory image review, source/novelty safeguards and article limits remain in force.

## Safe upload

Merge the contents of `TechnoGalaxy/` into your repository root, including `.github/`. Preserve `.git/`, private environment files, newer articles/drafts/media and your populated `automation/state/free-usage.json`. Never reset counters, commit secrets or force-push. Do not use the historical `update` helper.

```bash
npm run build
npm run check
```

Push with normal Git authentication. Test diagnosis first, then generation, then verify the hosting deployment. A screenshot of stored secrets or a green build alone is not proof of live automatic publication.

Google ad requests remain paused until genuine CMP permission is received. Adsterra uses separate explicit local permission. AI keys do not activate ads. No guaranteed daily output, permanent free service, perfect uptime or earnings is promised. Earlier public-only and paid OpenAI instructions are superseded.

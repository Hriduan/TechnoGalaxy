# TechnoGalaxy — start here

**Current release: Private + Public Publishing / Mint Prism + Midnight Lagoon.**

Read [README.md](README.md) for the current site and setup. Then use [private/public setup](docs/PRIVATE-REPOSITORY-SETUP.md) and [activation diagnostics](docs/ACTIVATION-AND-DIAGNOSTICS.md).

AdSense seller authorization is now included: see [ads.txt setup](docs/ADSENSE-AUTHORIZATION.md). The publisher ID is configured, but ad units and real CMP setup are still required to display ads.

Every generated page also includes the supplied AdSense header snippet in an inert consent-controlled template; see [header integration](docs/ADSENSE-HEADER.md). It does not bypass required ad-unit or real-CMP setup.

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

Ads remain blocked until genuine CMP/vendor activation is complete. AI keys do not activate ads. No guaranteed daily output, permanent free service, perfect uptime or earnings is promised. Earlier public-only and paid OpenAI instructions are superseded.

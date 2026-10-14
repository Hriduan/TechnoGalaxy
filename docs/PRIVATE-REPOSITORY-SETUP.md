# Private and public repository publishing

This release supersedes the previous public-only restriction. The same article pipeline, free AI routes, quota ledger, evidence checks, image review, 1500-word minimum and three-post maximum apply to both repository types. Repository visibility itself is not an editorial condition.

## One additional private-repository confirmation

Before enabling private/internal Actions runs, inspect your GitHub account/organization Billing & licensing usage, remaining included Actions minutes and shared artifact/storage allowances. Verify applicable overage blocking. Do not enable paid capacity, larger runners or increase spending to satisfy the daily posting goal. Account policies and other repositories' usage also matter.

GitHub documents that accounts without a valid payment method are blocked after included quota is used. With a payment method, review relevant stop-usage budgets and their documented limitations; GitHub notes that some budget controls can lag or behave differently in the first billing cycle. A budget flag in this project does not implement a hard account-wide spending cap. If you cannot verify nonbillable operation, leave private execution disabled. Zero extra spending and uninterrupted generation cannot both be guaranteed after free capacity is exhausted.

After checking, add **repository variable** `TG_ACTIONS_FREE_ONLY_CONFIRMED=true`. Reuse `TG_FREE_VERIFIED_AT` for the actual UTC date you checked both AI accounts and Actions eligibility. It must be no more than 30 days old, not in the future. Recheck before renewing it; no automatic date renewal is implemented. Existing secrets stay unchanged.

- Public repo: no private-runner confirmation needed. Existing AI free-plan and date checks still apply before inference.
- Private/internal repo without confirmation: generation job skips before runner allocation through the job condition.
- Private/internal repo with confirmation: job starts, then a stdlib-only offline policy check rejects missing/expired/future dates before dependency installation, research or inference. That short check still uses some runner time; the account's controls remain essential.
- The same policy is enforced in preflight, the diagnostic and the publisher. No secret values or provider responses are included in eligibility reports.

The flag is deliberately not defaulted to true: software cannot verify your subscription, payment method, shared remaining allowance or billing controls from an AI key. You do not need to make the repository public or share its credentials with anyone.

## Hosting is separate

The `publish` job validates, generates when requested, commits validated content/counters, builds and optionally uploads a public-site artifact. It has contents-write permission but no Pages write token or deployment environment. The isolated AI container receives neither the Git token nor account billing access.

The `deploy` job depends on successful publication/build, has only the Pages-related permissions needed, and uses the `github-pages` environment. A deployment failure does not roll back previously committed article bundles or prevent a later scheduled generation attempt. Branch protections can still block commits and must be handled through an approved repository workflow, not bypassed.

GitHub Pages from private source repositories requires an eligible GitHub plan such as Pro or Team. A custom domain does not grant eligibility. A public-facing site is not made private merely because the source repository is private. Retain Settings → Pages → GitHub Actions and the existing `technogalaxy.tech` custom domain.

If Pages is unavailable or another host already handles deployment, set optional variable `TG_PAGES_DEPLOY_ENABLED=false`. This skips the Pages artifact/upload and deployment job, but generation and source/public-output commits remain enabled. **It does not install another host or make new articles live on its own.** A separately configured host that can access the private repository must deploy the new commit. No alternative hosting account or paid plan is created by this update.

## Verification sequence

1. Merge the update, preserving `.github/`, existing quota counters and newer bundles.
2. Verify account-side controls, then add the private confirmation variable and actual verification date.
3. Push `main`; inspect the build and, if enabled/eligible, Pages deployment.
4. Run workflow with `diagnose=true`, `generate=false`. Check Summary and the one-day diagnostic artifact.
5. Then run `generate=true`, `diagnose=false`. For human review use `automation.mode=review` plus `AUTO_PUBLISH_ENABLED=true`.
6. Confirm a valid bundle and commit; confirm hosting deploys it before describing it as live.

A skipped quality/source/quota run is intentional, not proof of broken visibility support. If required credentials, quotas or sources are unavailable, publication stops rather than inventing content. Diagnostics and failed requests also consume quota; do not repeatedly retry or reset counters.

## Official references

- Actions billing and included usage: https://docs.github.com/en/billing/concepts/product-billing/github-actions
- Budgets and limitations: https://docs.github.com/en/billing/concepts/budgets-and-alerts
- Pages plan availability: https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages

References were consulted for this release; verify current account terms again before enabling. No real account billing/API credentials or live deployment were tested by the archive builder.

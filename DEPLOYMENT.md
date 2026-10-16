> **Admin 404 / existing Cloudflare setup:** use [ROUTING-FIX-START-HERE.md](ROUTING-FIX-START-HERE.md). The 2.1.0 private gate requires the owner-generated invitation; the bare URL is intentionally hidden.

> **Current master + scheduling update:** Start with [ADMIN-START-HERE.md](ADMIN-START-HERE.md). Includes all-post master access, own-post contributor editing/removal, both-role scheduling and redesigned social buttons beneath the footer slogan. Cloudflare setup/upgrade is required; static upload alone cannot activate the desk. The legacy automatic generator is retained but paused. This guide supersedes older automation and admin-permission descriptions below.

> **Current ad coverage release:** See [docs/AD-COVERAGE-UPDATE.md](docs/AD-COVERAGE-UPDATE.md). It supersedes older native-disabled, fixed-count and no-fallback descriptions below.

> **Current multiple-ad update:** Owner-supplied responsive display unit `7642305346` is now configured alongside Auto ads. See [placement plan and upload guide](docs/MULTIPLE-ADS-SETUP.md). Earlier references below to an empty manual-unit map or Auto-ads-only setup are historical. Consent and provider-fill limitations still apply.

> **Advertising update:** See [current delivery guide](docs/AD-DELIVERY-FIX.md). It supersedes older claims below about disabled AdSense, manual-unit requirements, a global CMP-ID gate or an Adsterra sandbox wrapper. Publishing/private-runner instructions are unchanged.

# Deploy TechnoGalaxy

Current domain: **https://technogalaxy.tech**. Both private and public source repositories are supported. Start with [README](README.md) and [private/public setup](docs/PRIVATE-REPOSITORY-SETUP.md); older paid-OpenAI or public-only instructions are superseded.

1. Merge this project into the repository root, including hidden `.github/` files. Preserve existing quota counters, newer bundles, `.git/` and private environment files. Never commit keys or force-push.
2. Keep the default branch `main`. Configure the four provider secrets and the verified free-plan variables described in README.
3. For private/internal repositories, verify Actions included capacity/overage controls, then set `TG_ACTIONS_FREE_ONLY_CONFIRMED=true` and the actual current `TG_FREE_VERIFIED_AT` verification date. This flag does not control billing.
4. For Pages, verify private-source plan eligibility, select Settings → Pages → Source → GitHub Actions, and retain custom domain `technogalaxy.tech` and HTTPS. The build deploys `dist/` only. Domain settings are account-side; the build does not write a `CNAME` file.
5. If Pages should not run, set `TG_PAGES_DEPLOY_ENABLED=false`. Generation still commits source and synchronized public output. You must separately configure any alternative host; no automatic fallback host is installed.
6. Push to `main`; inspect the `publish` and separate `deploy` jobs. Then run diagnosis, and finally a controlled generation attempt. Check the commit and new live route, not just the workflow color.

Branch protection, organization restrictions, environment approvals, insufficient Actions quota or unavailable Pages plans may still require owner action. A failed deployment does not revert already committed articles, but they are not live until a host deploys them.

## Local verification

```bash
npm run build
npm run check
npm run serve
```

Node 20+; Python 3.12+ for generation/tests; C++17 for the additional workflow validator. No public website runtime requires Node or Python. See README for the full test and API setup instructions.

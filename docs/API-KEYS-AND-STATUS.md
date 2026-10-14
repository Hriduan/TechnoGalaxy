# Is the generator active? Where do I get API keys?

The code has passed offline unit/build/browser tests. This is **not** proof that live provider calls or scheduled publication work on your repository. This package has no secret keys, and the preparation environment has no access to your repository's stored secret values or private account billing. Connecting technogalaxy.tech changes hosting/domain routing only; it does not create AI credentials or enable billing/plans.

If you have not already added real keys in GitHub Actions, you must do so. If you added them separately, inspect your actual workflow summary/readiness report and a reviewed generation run rather than assuming they are absent or valid.

## Official key pages
| Provider | Official URL | GitHub Actions secret | Required? |
|---|---|---|---|
| Gemini / Google AI Studio | https://aistudio.google.com/apikey | `GEMINI_API_KEY` | Yes for the current text + mandatory vision-review setup |
| GroqCloud | https://console.groq.com/keys | `GROQ_API_KEY` | Optional additional text fallback; cannot replace Gemini vision |
| Cloudflare Workers AI | https://dash.cloudflare.com/?to=/:account/ai/workers-ai | `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` | Optional image generation; reviewed local evidence graphics remain the fallback |

Google documents its key flow at https://ai.google.dev/gemini-api/docs/api-key . Use a valid Gemini API key with the applicable API restrictions; the documentation now distinguishes standard/auth keys. Never select a paid model just because an example shows it. Cloudflare: choose **Use REST API → Create a Workers AI API Token** and copy the Account ID. Its documented token template supplies Workers AI permissions; a manually created token needs Workers AI Read and Edit. Instructions: https://developers.cloudflare.com/workers-ai/get-started/rest-api/ .

## Add keys and activate safely
1. Open **Repository → Settings → Secrets and variables → Actions → Secrets → New repository secret**. Add the exact names above. API keys belong in Secrets, never public files, HTML, client JS, chat or DNS records.
2. Under **Actions → Variables**, set `GEMINI_FREE_PLAN=true` only after verifying your account/model is genuinely free/nonbillable. For optional providers, set `GROQ_FREE_PLAN=true` and/or `CLOUDFLARE_FREE_PLAN=true` only when verified.
3. Set `TG_FREE_ONLY_CONFIRMED=true` and `TG_FREE_VERIFIED_AT=YYYY-MM-DD` using the actual UTC date when you checked the free plan/quota/terms. Confirmation expires after at most 30 days. Check current quotas in your provider dashboard and lower local ceilings if needed; do not enable paid upgrades, top-ups or billing to work around exhaustion.
4. For a first reviewed generation, set `src/config.json` → `automation.mode` to `review`, then set the repository variable `AUTO_PUBLISH_ENABLED=true`. Use **Actions → Build and publish TechnoGalaxy → Run workflow → generate=true**. Inspect readiness/status, generated drafts and source/image quality. Only switch `automation.mode` to `auto` when satisfied. With mode `auto`, a successful manual generation run can publish immediately.
5. Scheduled attempts run three times per day; total daily publication is capped at three. A target of at least one is not a guarantee. Insufficient sources, credentials, quota, image review or validation can correctly result in zero posts.

`python automation/preflight.py` is an offline configuration-presence report, not an API authentication/billing/DNS test. `--strict` exits with failure when configured prerequisites are missing. The workflow runs the report with its actual secret/variable environment and puts the non-secret result in its summary. To confirm live success, check that the run reports a published/draft-saved result and that validated new bundles were committed. No “working perfectly” guarantee is made; monitor errors, corrections and plan/model changes.

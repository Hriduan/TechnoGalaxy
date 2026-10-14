# Free-only publishing — configuration and honest limits

## What is integrated
- **Text/review:** Google Gemini `gemini-3.1-flash-lite`, then eligible Groq `openai/gpt-oss-120b`, Gemini `gemini-2.5-flash`, and Groq `openai/gpt-oss-20b`. These model IDs were listed in the current official provider docs during this release. Availability may change. Groq hosts the open-weight gpt-oss models; this is NOT the paid OpenAI API.
- **Vision review:** the two listed Gemini routes. Groq text fallback cannot substitute for unavailable image review. If no free vision reviewer is available, no image/article is published automatically.
- **AI images:** direct Cloudflare Workers AI FLUX.1 schnell, then SDXL-Lightning, on a verified Workers Free account only. The router never uses AI Gateway billing credits, a Workers Paid plan, image-generation services without a documented free allocation, or a paid OpenAI image endpoint.
- **No-API-cost image fallback:** original, typeset evidence-note graphics drawn locally with Pillow from distinct supported claims. These are informative summaries, not simulated photographs, invented charts or buildable diagrams. Claim text is not silently truncated to fit. They still require the same free vision review. No generic filler image is substituted when relevance or review fails.
- **Source discovery:** existing allowlisted RSS feeds and permitted publisher pages. No paid search API, Gemini search-grounding tool, scraping proxy or fabricated URL. A failing feed/page is skipped in favor of other permitted publishers; insufficient evidence skips publication.
- **Upload/deploy:** the isolated GitHub Actions workflow creates validated add-only bundles, commits using its short-lived GitHub token and deploys `dist/` with GitHub Pages. The generator never receives the git write token. The workflow supports public/private/internal repositories on standard `ubuntu-latest` runners, without dependency caches and with one-day artifact retention. Private/internal runs require confirmed included Actions capacity and account-side overage blocking; see `PRIVATE-REPOSITORY-SETUP.md`. Generation/commit and hosting deployment are separate jobs.

## Costs: read before enabling
There is no API parameter that turns an arbitrary paid Google/Groq/Cloudflare account into a guaranteed nonbillable free account. **Use genuinely free, nonbillable plans/projects.** Do not attach Google billing, enable paid Groq capacity, activate Workers Paid, add top-ups or use paid AI Gateway credits for these credentials. A confirmation flag is an operator attestation, not technical proof of account billing status. This project cannot inspect every provider's billing account through an inference API key.

Free quotas, regional eligibility, service terms, supported models and capacity can change without notice. The account dashboard is authoritative. Never describe this release as guaranteed free forever, guaranteed to generate daily, or safe from charges on an incorrectly configured paid account.

Cloudflare currently documents 10,000 free Neurons/day, with paid overage requiring Workers Paid. Google limits are account/model dependent and not guaranteed. Groq lists per-model free request/token limits. The checked-in ceilings in `src/free-providers.json` are local safety settings, NOT a claim of actual account entitlement. Confirm each relevant account/model's real limits and reduce these settings as needed before activation. If your free capacity cannot support the full evidence, text and four-visual review pipeline, leave automatic publishing off.

GitHub documents free standard-runner usage for public repositories, but shared artifact/storage allowances and other account activity also matter. Set appropriate zero-spend/stop-usage budgets and inspect shared usage before enabling; this workflow cannot guarantee an account-wide zero bill or override GitHub terms. Private/internal runs require `TG_ACTIONS_FREE_ONLY_CONFIRMED=true` and the current actual `TG_FREE_VERIFIED_AT` date after checking included capacity and account-side overage blocking. Never use larger runners or paid overages to obtain extra capacity. This attestation is not a hard spending cap. Pages plan eligibility is separate from article generation.

## Enable only after verification
1. Copy this project's contents into the repository root, including `.github/`. Deploy only `dist/`. Never upload a real `.env` file.
2. Verify provider free-plan/nonbillable status, current model availability, regional/usage eligibility, data-use terms, actual quotas and account-wide usage. Adjust local budgets DOWN in `src/free-providers.json` before enabling if necessary.
3. In GitHub **Settings → Secrets and variables → Actions**, add secrets:
   - `GEMINI_API_KEY` — required for automated image review; must belong to a verified nonbillable project.
   - `GROQ_API_KEY` — optional eligible text fallback on Groq Free.
   - `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` — optional AI image route; least-privilege Workers AI token for your verified Workers Free account. Without these, the local claim-graphic fallback is available, subject to vision review.
4. Add repository variables only after the checks above:
   - `TG_FREE_ONLY_CONFIRMED=true`
   - `TG_FREE_VERIFIED_AT=YYYY-MM-DD` — UTC date of your verification, not a fabricated future date. It expires after 30 days. Review/renew only after checking current terms and quotas again.
   - `GEMINI_FREE_PLAN=true`
   - `GROQ_FREE_PLAN=true` only if configured and verified.
   - `CLOUDFLARE_FREE_PLAN=true` only if configured and verified.
   - `AUTO_PUBLISH_ENABLED=true`
   - `TG_ACTIONS_FREE_ONLY_CONFIRMED=true` for private/internal repositories only, after verifying Actions allowance and overage blocking.
   - Optional `TG_PAGES_DEPLOY_ENABLED=false` to skip Pages while retaining generation/commits; alternative hosting is a separate setup.
5. Run the workflow manually with **generate** selected. Inspect the summary, quota state, staged bundle, sources and deployed article. No provider key, paid request, model output or actual automatic publication was tested using real credentials during release preparation.
6. Three scheduled attempts per day remain configured. Each can publish at most one new article. The local-day hard cap is three across all posts. At least one daily is a target, not a promise: quota, service, source, novelty or review failure can result in zero.

No `OPENAI_API_KEY`, paid model name override or paid fallback is used. Old guides mentioning them are historical and superseded. Secrets are never placed in the website, browser consent configuration, article JSON or logs.

## Quota accounting and fallback rules
`automation/free_ai.py` uses fixed provider origins and explicit model allowlists. Requests are accounted by provider, not by key or model, so Gemini model fallback does not reset the shared local budget. The same applies to Groq/Cloudflare. There is no key rotation, extra-account creation or other technique for evading limits.

- A reservation is written before each HTTP attempt, including attempts that fail or time out. It is never refunded based on uncertain billing/usage reporting.
- Text reservations conservatively use UTF-8 byte counts plus maximum output allowances, not a claim of provider tokenization. This can reject requests that would fit in practice; that is intentional. Groq routes with large source/review payloads may be ineligible under the conservative free TPM limit.
- Local per-minute admission waits briefly without sending a request. A request larger than the configured minute budget is not split to evade quota; it moves to another eligible route or skips.
- Daily ceilings include requests and reserved text tokens. Cloudflare is locally limited to eight image calls and 8,192 reserved Neurons/day (1,024 reserved per attempt). These reservations are safety allowances for the fixed low-step recipes, not measured provider usage. Real provider quotas and other account usage can stop requests sooner.
- An HTTP 429, authentication/billing error or authorization rejection blocks that provider for the rest of the UTC day. The system does not try another key/model on the same exhausted provider. Other errors/invalid JSON can try the next independently eligible free route, within shared limits. No upgrade is attempted.
- Counters persist in `automation/state/free-usage.json` via a trusted counter-only commit, including skipped attempts. Only the last three UTC days are retained. There are no keys, prompts, source excerpts or visitor identifiers in this file. Invalid state fails closed rather than being reset silently.
- GitHub concurrency serializes workflow runs. Cancellation, a failed counter push, account activity outside this workflow or repository history changes can still affect local accounting. Monitor failed runs and reconcile real provider dashboards before retrying. A nonbillable provider plan is the final cost boundary; do not rely only on local JSON counters.
- Publication failures never leave a partial public bundle. At least 1,500 body words, original contribution, corroborated sources, final fact review, four distinct reviewed visuals and add-only promotion remain required. Local graphic fallback is not permission to bypass review.

## Relevant current official documentation
- Gemini free pricing/data use: https://ai.google.dev/gemini-api/docs/pricing
- Gemini account-dependent rate limits: https://ai.google.dev/gemini-api/docs/rate-limits
- Groq free rate limits: https://console.groq.com/docs/rate-limits
- Cloudflare free/paid boundary: https://developers.cloudflare.com/workers-ai/platform/pricing/
- FLUX schema: https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/
- SDXL-Lightning schema: https://developers.cloudflare.com/workers-ai/models/stable-diffusion-xl-lightning/
- GitHub Actions billing: https://docs.github.com/en/billing/concepts/product-billing/github-actions

Review these sources again before activation; documentation snapshots are not a price lock or provider endorsement.

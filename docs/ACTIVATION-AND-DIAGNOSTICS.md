# Activation and diagnostics — current release

This guide supersedes older setup instructions. The archive is prepared, not deployed. It contains 25 existing source-linked articles, the Mint Prism identity, mint light mode, Midnight Lagoon dark mode, consent controls, and free-policy-guarded publishing. No real credentials are included.

## What the screenshots prove — and do not prove

The four repository secret names are correct: `GEMINI_API_KEY`, `GROQ_API_KEY`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. Their values cannot be checked from a screenshot. Store them only in GitHub Actions secrets, never in source files, public variables, chat, or browser JavaScript.

The six variable names shown are correct: `AUTO_PUBLISH_ENABLED`, `GEMINI_FREE_PLAN`, `GROQ_FREE_PLAN`, `CLOUDFLARE_FREE_PLAN`, `TG_FREE_ONLY_CONFIRMED` (all `true` only when factually applicable), and `TG_FREE_VERIFIED_AT` (the actual date you checked your accounts). The displayed date `2026-10-14` was current during this release's checks. Verification expires after 30 days. Recheck provider eligibility and limits before renewing it; do not simply roll the date forward automatically.

These flags are owner confirmations, not a way to disable provider billing. Verify the actual accounts have free-only eligibility and no paid fallback. The generator reserves local quota and fails closed, but cannot inspect or guarantee external account billing or future provider policy.

## Critical: repository visibility and deployment settings

The workflow supports public, private and internal source repositories. Private/internal execution requires `TG_ACTIONS_FREE_ONLY_CONFIRMED=true` after checking actual included Actions capacity and account-side overage blocking, plus the existing actual `TG_FREE_VERIFIED_AT` date (at most 30 days old). See `PRIVATE-REPOSITORY-SETUP.md`. This is owner confirmation, not a billing check or spending cap. Without that confirmation private jobs skip before runner allocation; stale dates fail before dependencies/API calls.

Generation and Pages deployment are separate jobs. Private-source Pages requires an eligible GitHub plan. A failure in the deployment job does not undo generation commits. Optional `TG_PAGES_DEPLOY_ENABLED=false` skips Pages artifact/upload and deployment without disabling generation; another host must be configured separately if needed.

Use Settings → Pages → Source → GitHub Actions. The workflow deploys `dist/`, not the source tree. Repository/organization policies, branch protection and Pages/environment approval rules may still require owner action. Scheduled runs use the default branch; this workflow expects `main`.

## Upload this update safely

1. Extract the ZIP and copy the contents of `TechnoGalaxy/` into the repository root, including `.github/`. Do not nest another project folder.
2. **Preserve your existing populated `automation/state/free-usage.json`.** Never replace current reservations with the archive's empty initial ledger. Preserve any articles/drafts/media generated since your last download. Merge the update rather than deleting new content.
3. Keep your `.git/` directory and private environment files. Review the diff, do not force-push, and never commit API keys. Do not use the inherited `update` helper: it is historical and not recommended.
4. Build and check: `npm run build && npm run check`. Commit through normal Git authentication and push to `main`. For browser-based uploads, ensure the hidden `.github/workflows/publish.yml` is included.
5. Confirm the ordinary build/deploy run succeeds. A green build alone does **not** mean the AI generator ran.

The configured site URL remains `https://technogalaxy.tech`. GitHub Pages custom-domain settings are account-side for this Actions deployment; the build does not generate a `CNAME` file. Keep your existing Pages custom-domain setting. Existing DNS need not be changed when updating these files.

## Test the stored keys without publishing an article

After uploading this workflow, open Actions → **Build and publish TechnoGalaxy** → Run workflow, select `main`, leave **generate unchecked**, and check **diagnose**. This opt-in test consumes a small amount of provider quota; it is not a zero-request health check. If both inputs are selected, diagnostics wins and article generation is not run.

The diagnostic makes bounded text requests separately to Gemini and Groq, checks a simple image input with Gemini, and optionally requests one Cloudflare sample image through the approved fallback routes. Each provider is isolated so another provider cannot disguise its failure. Cloudflare's local fallback is disabled for this test; a local graphic cannot masquerade as API success. Existing daily/minute reservations and circuit breakers apply. Repeated tests can exhaust free quotas: do not keep retrying.

Read the run **Summary** and download the **free-provider-diagnostic** artifact (retained one day). It contains fixed status/error codes, not API keys, raw provider responses, prompts or private images. Required checks are `geminiText` and `geminiVision`; Groq and Cloudflare may be optional warnings. This reflects the current pipeline's required Gemini vision path. Cloudflare's account ID must be the 32-character account identifier, not a zone ID or email address.

- `passed`: all configured probes passed.
- `passed-with-optional-warnings`: required Gemini probes passed; inspect optional provider results.
- `needs-attention` / `blocked`: required checks failed or eligibility or unconfirmed runner controls blocked requests. No article was published.
- `http-401` / `http-403`: check credentials, token permissions, model access and account restrictions.
- `http-404`: check model availability/access; it does not necessarily mean a bad key.
- `http-429`, local budget codes or `provider-blocked-for-day`: stop retrying; respect provider reset and local reservations. Do not clear the ledger, rotate keys or use extra accounts to bypass quotas.
- `network-failure`: provider/network interruption; no success is claimed.
- `verification-missing-or-expired` / `invalid-account-id`: correct the factual setup before rerunning.

The report confirms only small request/response checks. It is not proof of a full 1500+ word generation, factual accuracy, image accuracy, ad delivery or future uptime. Failed diagnostics intentionally fail the run while retaining valid quota reservations and a report when available. The previous live site stays available if a run fails.

## Then test the whole publishing path

Run the workflow again with **generate checked, diagnose unchecked**. For an initial editorial review, set `automation.mode` to `review` in `src/config.json`, keep `AUTO_PUBLISH_ENABLED=true`, commit that configuration, then run generation; valid output goes to drafts. Set `automation.mode` back to `auto` only when you want validated articles automatically promoted. Setting `AUTO_PUBLISH_ENABLED=false` disables generation entirely; it does not create drafts. Verify the Summary/result, resulting commit, article files, successful Pages deployment and new live article. A `skipped:` result is not publication; `draft-saved:` is review output; `published:` still requires a successful promotion/deploy to appear live.

Three scheduled attempts remain at 08:17, 16:17 and 23:17 Asia/Dhaka, with a hard maximum of three published articles per local day. At least one daily article is a goal, not a guarantee. Quotas, source access, novelty, 1500-word minimum, evidence checks and four image reviews can cause safe skips. Do not weaken checks or fabricate material to fill a schedule. Schedules may also be delayed by GitHub.

## Advertising is a separate activation path

AI credentials do not activate ads. The supplied Adsterra 300×250 banner is wired behind consent and a real, verified CMP gate; native is prepared but paused pending layout/live QA. Social Bar and Smartlink are not activated: they can introduce overlays or unexpected destinations and conflict with the reader-first layout. The production CMP configuration is still unconfigured, so optional providers remain blocked. A custom Accept button alone is not proof of valid provider/regional consent or Google CMP compliance. See `docs/ADSTERRA-SUPPLIED-TAGS.md` and `docs/CONSENT-AND-ADS.md`. Do not invent vendor IDs, certification flags or consent strings to force delivery.

## Release validation and limits

Current test results are recorded in `PRIVATE-REPOSITORY-QA.json`; the earlier 79-test result is historical. Tests use mocked provider responses, not real credentials. JavaScript build/link checks, native validation and local browser fixtures are separately recorded in `docs/PRIVATE-REPOSITORY-QA.json`. Existing article content is preserved. No live repository push, secret validation, real AI generation or advertising delivery was performed in preparing this archive. External services, model availability, quotas and legal/account settings prevent any honest guarantee of permanent error-free operation.

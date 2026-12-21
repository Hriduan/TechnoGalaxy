# TechnoGalaxy — Student offers repair

## Scope and diagnosis
The uploaded source already includes `student_offers` storage, a Free checkbox, the public feed, and all required Worker routes. Therefore the source alone cannot establish that the live database/feed was deleted. The live symptom may involve a stale Worker, missing pending migration, wrong binding, a missing route, permissions or a partial UI startup failure. Direct live checks from the agent were blocked by Cloudflare (HTTP 403/1010), so no production repair or deployment is claimed.

Confirmed source weaknesses addressed:
- Student offers were below the article workspace with no top-level shortcut.
- A failed articles-list startup request prevented offers loading and the navigation setup from completing.
- A missing schema produced a generic service error; public loading had no timeout and did not distinguish a missing route, invalid response or unavailable storage.
- One malformed stored record could blank the whole directory/list.
- Offer save success could be obscured by a failed follow-up refresh.
- Deployment had no offers schema/route preflight or live version verification.
- The obsolete root `update` helper stored Git credentials, staged everything and force-pushed the branch/tags. It is removed, and its actionable references corrected.

The repair adds prominent **Student offers** navigation; visible readiness/retry/permission feedback; independent startup; explicit Free versus Paid student discount classification; retained drafts with unpublish; bounded network waits; safe error codes; tolerant record handling without deleting records; and guarded deployment/read-only verification. Existing card borders, colours, detail dialogs, responsive styling, advertisements, newsletter and article content remain unchanged.

Admins with **Manage own student offers** can move their offers up or down in the admin list. This persists the public display order while preserving other admins’ relative positions; the owner can reorder the whole visible list. Ordering is manual, and no offer-level popularity or click metrics are collected. Use current provider terms and verified benefits to guide editorial placement; do not describe the order as popularity-based.

No Unity or Autodesk offer is automatically published. A checked provider benefit, current eligibility/region/cost terms and source URLs must be entered by an authorized editor. Do not label a trial or paid discount as Free.

## What this does NOT do
- It does not deploy itself, recreate the database, reset users, rotate secrets or regenerate invitation links.
- It does not change your uploaded authentication gate or grant `manageOffers` to users the owner has restricted.
- It does not claim that invitations are permanent, that every network request will succeed, or that every third-party offer remains available forever.
- Your previously reported 17 offers are database-backed and their live records are not included in this ZIP. Keep the existing DB ID/binding and back it up; do not seed an empty replacement. The ordering migration is additive and preserves records; it does not delete or rewrite offer content.
- It does not apply GameVerse's news-only restrictions to TechnoGalaxy.

## URLs
- Repository: https://github.com/Hriduan/TechnoGalaxy
- Existing Codespaces: https://github.com/codespaces
- Repository Codespace: https://codespaces.new/Hriduan/TechnoGalaxy
- Workflows: https://github.com/Hriduan/TechnoGalaxy/actions
- Commits: https://github.com/Hriduan/TechnoGalaxy/commits/main/
- Pages settings: https://github.com/Hriduan/TechnoGalaxy/settings/pages
- Cloudflare: https://dash.cloudflare.com/
- Student directory: https://technogalaxy.tech/students/
- Public feed: https://technogalaxy.tech/api/student-offers
- Admin page, after satisfying your existing private access gate: https://technogalaxy.tech/muser_faw/
- Owner account permissions, with owner authentication: https://technogalaxy.tech/muser_faw/admin-control

Use the existing private invitation/access method. Do not publish it or paste credentials into chat. A clean admin URL may intentionally return 404 without its entry cookie under the uploaded authentication design.

## A. Apply the source-only repair safely
1. Open the **TechnoGalaxy** Codespace, not GameVerse.
2. Upload `TechnoGalaxy-Student-Offers-Repair.zip` to Explorer.
3. Right-click it and **Copy Path**.
4. Open a terminal anywhere inside the existing TechnoGalaxy Git repository.

Paste this first and enter the copied full ZIP path at the prompt:

```bash
read -r -p 'Paste the full repair ZIP path, then press Enter: ' TG_ZIP
```

Then:

```bash
(
  set -euo pipefail
  ROOT="$(git rev-parse --show-toplevel)"
  test -f "$TG_ZIP" || { echo 'STOP: ZIP path not found. Use Copy Path on the uploaded ZIP.'; exit 1; }
  PACKAGE_DIR="$(mktemp -d "$HOME/technogalaxy-offers-package.XXXXXX")"
  unzip -q "$TG_ZIP" -d "$PACKAGE_DIR"
  python3 "$PACKAGE_DIR/TechnoGalaxy-Student-Offers-Repair/APPLY-REPAIR.py" "$ROOT"
)
```

The installer fetches `origin/main`, validates the repository and before/after hashes, prepares a **new isolated worktree**, stages only allowlisted repair files and the single obsolete helper deletion, and leaves your original worktree/staging alone. No commits, pushes, D1 writes or deployments happen automatically. It refuses newer conflicting edits rather than overwriting them.

If it stops on source conflicts, keep the error and provide a fresh ZIP for merging; do not bypass the guards. If it reports everything already matches, no fresh worktree is created: inspect deployment instead and do not use a stale saved pointer.

After it prints PREPARED REPAIR FOLDER:

```bash
cd "$(cat "$HOME/.technogalaxy-student-offers-repair-path")"
pwd
git status --short --branch
git diff --cached --stat
```

Confirm this is the newly printed folder starting `technogalaxy-student-offers-`. Detached HEAD is expected. See the package's manifest for the exact allowlist and cleanup inventory for the one deletion.

## B. Test before production changes
Node 24 is recommended.

```bash
(
  set -euo pipefail
  npm ci --prefix cloudflare-admin --ignore-scripts --no-audit --no-fund
  npm test --prefix cloudflare-admin
  node cloudflare-admin/scripts/offers-check.mjs
  npm run build
  npm run check
  python3 automation/scan_secrets.py
  npm run deploy --prefix cloudflare-admin -- --dry-run
  git diff --cached --check
  echo 'PASS: tests and local Worker build completed.'
)
```

Stop if anything fails. Builds update generated root/dist pages and cache versions in this isolated folder; do not stage them. GitHub Pages rebuilds `dist` from source.

Inspect the actual staged change list:

```bash
git diff --cached --name-only
git --no-pager diff --cached --stat
```

**Do not run `git add .`, `git add -A`, `git reset --hard`, `git clean -fd`, the removed `./update`, or `git push --force`.** Keep unrelated generated files, posts, accounts, secrets and configuration out of this commit.

## C. Verify Cloudflare login and back up the EXISTING database

```bash
cd cloudflare-admin
npm exec -- wrangler whoami
```

If it already displays the correct account and permissions, **do not run login again**. If authentication is actually missing, use `npm exec -- wrangler login`, complete the printed Cloudflare authorization flow, then rerun `whoami`. Do not delete credentials just because Codespaces cannot launch a browser automatically.

Verify the existing `wrangler.jsonc` still targets:
- Worker: `technogalaxy-restricted-admin`
- Host: `technogalaxy.tech`
- Repository: `Hriduan/TechnoGalaxy`
- DB binding: `DB`, existing database: `technogalaxy-admin`

Do not replace the ID with GameVerse's ID. The installer does not change this configuration.

Before applying any pending migrations, export a backup outside the repository:

```bash
npm exec -- wrangler d1 export DB --remote --output "$HOME/technogalaxy-before-offers-repair-$(date -u +%Y%m%d-%H%M%S).sql"
```

This contains private database data. Keep it private, outside Git, and do not upload it in chat.

Check schema and pending migrations:

```bash
npm run offers:check -- --remote
npm exec -- wrangler d1 migrations list DB --remote
```

The schema probe is read-only and queries no row data. If schema is missing and pending migrations are listed, apply **the repository's existing pending migrations** to the same DB, after the backup succeeds:

```bash
npm exec -- wrangler d1 migrations apply DB --remote
npm run offers:check -- --remote
```

Review Wrangler's prompts and target carefully. The new additive `0009_student_offer_order.sql` migration adds ordering metadata and a revision guard while preserving existing offer content and its current display order. If migration tracking conflicts with previously manually applied SQL, stop for review. Do not DROP tables, delete migration history, run first-install setup or create another database to make the command pass.

For a non-sensitive record count, if needed:

```bash
npm exec -- wrangler d1 execute DB --remote --command "SELECT COUNT(*) AS retained_offer_records FROM student_offers;"
```

This total includes private/expired/deleted records, so it is not necessarily the number publicly displayed. If records unexpectedly are missing, stop and inspect the binding/backups rather than inserting fabricated replacements.

## D. Deploy and verify the Worker

```bash
npm run deploy
```

This command now validates TechnoGalaxy identity, all relevant routes and the existing offers schema **before uploading**, then verifies the public feed's response/release marker after upload. It never auto-runs migrations or changes credentials.

If output says the upload completed but live verification failed, the new Worker may already be deployed. Investigate the given HTTP/routing/security error; do not repeatedly deploy or recreate data. Inspect Cloudflare → Workers & Pages → **technogalaxy-restricted-admin** → Settings → Domains & Routes. Preserve all existing admin/source-blocking/contact routes and confirm these both point to the Worker:

```text
technogalaxy.tech/api/student-offers*
www.technogalaxy.tech/api/student-offers*
```

Confirm domain DNS/proxy configuration follows your established Cloudflare Worker routing. Do not disable security globally to work around 403/challenge responses, and do not change registrar/nameserver settings without verifying an actual domain activation issue.

Recheck:

```bash
npm run offers:check -- --live
```

Success reports the expected release and number of currently available published offers. A healthy feed can legitimately have zero current published offers; missing schema/route is not represented as an empty success. Partial/corrupt data is flagged for owner review.

## E. Commit and push only the repair
Return to the prepared worktree root:

```bash
cd ..
git diff --cached --name-only
git commit -m "Restore reliable student offers workflow and feed checks"
git --no-pager show --stat --oneline HEAD
git push origin HEAD:main
```

Never force-push. If rejected because main advanced, keep this folder and commit for a safe merge. Do not overwrite newer posts. If Git says everything is up-to-date, check `pwd` and `git log -1` before doing anything else.

Open https://github.com/Hriduan/TechnoGalaxy/actions and wait for the matching **Build and publish TechnoGalaxy** run's website deployment. The workflow has existing private-runner/Pages controls: if skipped because eligibility confirmation or Pages deployment is disabled, inspect those settings with the owner rather than bypassing billing safeguards.

**Both Worker deployment and Pages deployment are required.** A GitHub push alone does not deploy the Worker, and a Worker deploy alone does not update the public page's JavaScript.

## F. Verify the restored workflow
1. Refresh https://technogalaxy.tech/students/ after the Pages deployment succeeds. Try a private browser window to rule out old browser assets.
2. Open https://technogalaxy.tech/api/student-offers. Expect JSON with `service: technogalaxy-student-offers`, `release: 2026-12-offers-order-1`, and an `offers` array—not an HTML 404 or security challenge.
3. Sign in using the existing private admin method and click **Student offers** in the top private navigation. The section should show a readiness message, Refresh offers / New offer controls, and Move up / Move down controls.
4. If it reports permission denied, the owner should open Admin control → Accounts & access → muser_fawmin and decide whether to grant **Manage own student offers**. Do not silently broaden access. Non-owner editors still cannot manage other editors' offers.
5. Save a private checked test draft. It must not appear publicly.
6. For an actual offer, fill provider, exact benefit/cost/renewal terms, eligibility/verification, regions, official claim and evidence URLs, and the actual last-checked date. Choose **Free** only for genuinely no-cost benefits; choose **Paid student discount** only for a verified reduced-price benefit. Leave both unchecked for other benefits/trials whose nature is explained in the text.
7. Confirm the review checkbox; publish, or supply future start/end dates in **UTC**. Refresh the public directory: only currently available published versions appear. Draft edits do not overwrite the live version until republished.
8. Test reordering, search and Details, including provider URLs, on mobile/desktop. Existing card styling and dialog design are retained.
9. Use **Unpublish · keep draft** to withdraw an offer without deleting its draft. Remove offer retains the existing soft-deletion behaviour.
10. If a request times out, inspect Refresh offers and the public listing before retrying. A timeout does not prove a write failed.

Offers are D1-backed; publish/unpublish changes do not require a new GitHub Pages build. Publishing articles still follows the existing GitHub workflow.

## G. Cleanup and rollback
Removed only the obsolete root `update` helper; corrected its actionable references. Existing source, tests, article bundles, images, public redirects, advertising assets, docs and deployment scripts are retained unless explicitly listed in the manifest. Do not classify generated public assets or migration files as junk.

For rollback, use `git revert <repair-commit>` in a clean worktree on current main and push normally. Coordinate a Cloudflare rollback to the prior **technogalaxy-restricted-admin** deployment if undoing the backend repair. The additive ordering schema can remain in place; do not reverse the migration, undo earlier migrations or restore over newer D1 records without an audited recovery plan. Reverting code may bring back the original issue.

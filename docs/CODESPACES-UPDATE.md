# Apply TechnoGalaxy repair update in Codespaces

The ZIP is a **source-only patch**, not a replacement repository or a Worker deployment. It preserves article JSON/images, author data, policies, student content, credentials and databases. Start with a clean worktree and keep the ZIP/extracted installer outside the repository.

## 1. Prepare a safe branch
Open a Codespace for **Hriduan/TechnoGalaxy**, upload `TechnoGalaxy-Repair-Update.zip` to the repository root, then run:

```bash
cd "$(git rev-parse --show-toplevel)"
mv TechnoGalaxy-Repair-Update.zip /tmp/TechnoGalaxy-Repair-Update.zip
git status --short
```

**If source files have uncommitted changes, stop and save/review them first.** Do not reset or discard them. Then:

```bash
git switch main
git pull --ff-only origin main
git switch -c "repair/tg-$(date -u +%Y%m%d-%H%M%S)"
unzip -q /tmp/TechnoGalaxy-Repair-Update.zip -d /tmp
python3 /tmp/TechnoGalaxy-Repair-Update/apply_update.py --repo "$PWD" --check
python3 /tmp/TechnoGalaxy-Repair-Update/apply_update.py --repo "$PWD" --apply
```

The installer is baseline-aware and idempotent. It accepts an already-applied file, but **stops before writing if any touched source file differs from the supplied ZIP's baseline**. New article bundles do not conflict. If it reports a conflict, do not force it: reconcile that source file manually against the diff, or provide a fresh repository ZIP. Backups are written beside the extracted installer, not into the public site. Failed writes are rolled back.

## 2. Run local checks
Use Node **24**, Python 3, C++17 compiler and the project's existing Python image dependencies. There are no root Node dependencies to install; do **not** invent a root lockfile.

```bash
node --version
python3 --version
python3 -m pip install -r automation/requirements.txt
npm test
npm run test:seo
npm run test:repair
node --test automation/test-targeted-update.mjs automation/test-author-footer.mjs automation/test-crawler-access.mjs
npm run native:build
npm run native:check
node automation/stage-public.mjs --check-only
python3 automation/scan_secrets.py
```

If a future managed profile uses video, install `ffmpeg` as the workflow does. If your Codespace lacks a C++ compiler, install its distro's `g++` package before the native steps.

Run the unchanged restricted-editor checks too; they need npm registry connectivity:

```bash
npm ci --prefix cloudflare-admin --ignore-scripts --no-audit --no-fund
npm test --prefix cloudflare-admin
npm run deploy --prefix cloudflare-admin -- --dry-run
```

`--dry-run` only bundles/validates. **Do not run a real Worker deploy, migrations, setup or database reset for this update.** The full backend install/test/bundle could not be completed in the preparation environment because DNS access to `registry.npmjs.org` failed. A successful Codespaces/CI run is a release gate, not an optional hidden failure.

Preview the static artifact with `npm run serve`, open port 8080, and inspect mobile/desktop, theme, search and motion controls. Local preview does not provide the private Worker APIs; unavailable contact/offer/admin services there are not evidence of a production failure. Stop the preview with Ctrl+C.

## 3. Commit only reviewed source changes, then push
The build deliberately synchronizes generated public files into the root for backward compatibility. The recommended Actions deployment builds and uploads `dist/`, so these local generated changes need not be committed for this repair. Avoid `git add .` / `git add -A`.

```bash
git add --pathspec-from-file=/tmp/TechnoGalaxy-Repair-Update/source-files.txt
git diff --cached --check
git diff --cached --stat
if ! git diff --cached --quiet; then
  git commit -m "Repair canonical sitemap build, validation and responsive motion"
fi
git push -u origin HEAD
```

Open a pull request to `main`. Require the `validate-pr` job to pass, including the backend tests and dry-run. If your repository is private, jobs require the existing genuine Actions free-allowance owner attestation; see `SECURITY-HARDENING.md`. Do not enable spending or bypass that policy just to get a green badge.

If `git status` still shows generated public files, that is expected after preview/build. Leave them unstaged. Do not reset source to hide them. You may perform validation in a separate clean worktree/Codespace if you need a pristine working folder.

## 4. Deploy and verify
- Confirm **Settings → Pages → Source = GitHub Actions**, custom domain `technogalaxy.tech`, correct DNS/certificate and Enforce HTTPS. Keep the existing `CNAME`.
- Merge only after review and successful required checks. The `Build and publish TechnoGalaxy` workflow rebuilds and uploads `dist/`, then its dependent job deploys Pages.
- Check the actual workflow run. A local PASS is not a remote Actions PASS. `TG_PAGES_DEPLOY_ENABLED=false` intentionally prevents deployment.
- Inspect HTTPS `/`, `/sitemap.xml`, `/news-sitemap.xml`, `/robots.txt`, representative articles/topics, and the 404 page after deployment. Expect XML, correct non-www origin and working content, not a generic HTML error page. HTTP/www homepage redirects may be desirable; they are not inherently indexing failures.
- In Search Console, test canonical article URLs with URL Inspection → Test live URL, submit `https://technogalaxy.tech/sitemap.xml` if needed, and validate the relevant report after the live fix is confirmed. The old aliases are not meant to become separate indexed pages. Google controls indexing.
- If a historical editorial run still fails, open its first failed step and capture the first meaningful error with file/field and commit SHA. Do not share secrets. Its historic root cause cannot be inferred from a red badge alone.

## Rollback
Before committing, restore only the individual touched source files from the installer's timestamped backups if necessary, after checking for subsequent edits. After merging, prefer `git revert <repair-commit-sha>` on a new branch, review and rebuild/redeploy; do not force-push/reset `main`. No database changes need reversal.

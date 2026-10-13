# Deploy TechnoGalaxy

Target repository: https://github.com/Hriduan/TechnoGalaxy
Default URL: https://hriduan.github.io/TechnoGalaxy/

## New installation

1. Extract this v3 ZIP into a fresh folder, preserving hidden files. Run `bash update` beside README.md and src/. It initializes Git in that folder and uploads with existing history retained. In Termux, only Git is needed (`pkg install git` if missing); no local Python/pip is needed for uploading. The first output line must say `TechnoGalaxy Simple Updater v3 (Git-only)`. Nested clones and real environment files are excluded; existing remote-only files are retained, not deleted. Full tests/builds run in Actions. Intentional legacy deletions must be reviewed and committed separately.
2. In **Settings → Pages**, select **GitHub Actions** as the source. Do not serve the repository root through branch-based Pages: it includes authoring files intentionally excluded from the website.
3. Confirm the repository's policies permit the workflow's Pages deployment. The scheduled content commit also requires normal contents-write permission; branch protection can block it. Use an approved review path rather than bypassing controls.
4. Commit/push to `main`. The workflow validates and builds **dist/**, then deploys only that artifact. The launch site works without any AI key.
5. Add **OPENAI_API_KEY** under **Settings → Secrets and variables → Actions → Secrets** only when ready for paid generation. Optional **OPENAI_IMAGE_API_KEY** can use a separate account. Never place actual keys in `.env.example`, JavaScript, article data or README.
6. Confirm model support and set repository variables **TEXT_MODEL**, **REVIEW_MODEL**, **IMAGE_MODEL** if needed. Defaults are `gpt-4.1`, `gpt-4.1`, `gpt-image-1`.
7. Run **Actions → Build and publish TechnoGalaxy → Run workflow**, selecting **generate**, for a controlled paid test. Inspect the status, article, evidence and four images before allowing unattended operation.

GitHub normally offers `GITHUB_TOKEN` to the workflow; the generator does not receive it. It is supplied only to the trusted content-commit step after validation. Checkout does not persist credentials. The generator runs with read-only repository mounts and isolated writable output.

## Existing first-release installation

Follow **docs/MIGRATION.md** first. Back up, preserve extra articles/custom assets, remove documented old paths, inspect the diff and use the normal update helper. Do not overwrite remote history.

## Local preview

Python 3.12+:

```bash
python -m pip install -r automation/requirements.txt
python -m unittest discover -s automation -p 'test_*.py'
python automation/build.py
python automation/check_build.py
python automation/scan_secrets.py
python -m http.server 8780 --directory dist
```

Open http://localhost:8780/. Use a local server rather than file URLs for normal testing. The ZIP's **dist/** is already rendered, but changes require a rebuild.

Update **src/config.json → siteUrl** if you choose a custom domain or a different repository path. Use HTTPS for the configured production URL. Configure the host's custom-domain/DNS settings separately; editing a file does not configure your GitHub account or DNS provider.

## Important live-test boundary

No live paid API generation, Docker execution, Git push or Pages deployment has been performed by this release-building session. Docker is unavailable on Agent Computer; Ubuntu Actions supplies the intended runtime. Local validation and mocked generation do not prove the owner's model access, permissions, branch rules or host settings. Treat the first manual run as an integration test, not a formality.

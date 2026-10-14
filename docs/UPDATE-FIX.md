# GameVerse-style updater v3

## Run

Extract the new ZIP into a fresh folder. Enter the inner TechnoGalaxy project folder containing README.md, src/, blogposts/ and update. Run:

```bash
bash update
```

It must print `TechnoGalaxy Simple Updater v3 (Git-only)`. The screenshot's “Clone … first” output identifies the original script, not this replacement. No additional clone is needed. Only Git and ordinary Bash tools are used; Python, pip and chmod are not needed for uploading.

## Workflow and safeguards

Initializes Git in place; configures the correct origin; fetches history and tags; attaches an uncommitted extracted release to remote main without replacing local files; stages allowed release files; commits; creates the next GameVerse-style vX.Y.Z version; pushes main and that tag atomically. No force push or plaintext credential storage is configured. Wrong origin, staged changes, divergent history or recognizable secrets cause a stop. A failed upload can be retried to push the existing commit and version tag.

Remote-only files absent from the release are retained in the commit/index, not deleted. They can appear as unstaged deletions in the extracted folder; restore them from Git before broader editing, and do not blindly stage all deletions. Nested clone directories, dist/, caches and real environment files are not uploaded. Custom local paths outside the documented release list need a separate reviewed commit. Legacy cleanup is not automatic: intentional removals require an explicit reviewed commit.

GitHub account policies, authentication, network connectivity and Actions builds can still block publishing. HTTPS authentication uses Git's normal prompts and generally requires a token rather than a GitHub password. The updater does not change existing credential helpers. If the old GameVerse helper configured plaintext credential storage, that configuration is not removed automatically.

Phone upload is Git-only; full Python tests, publisher dependencies, build and validation run in GitHub Actions. Check the workflow after upload; set Pages source to GitHub Actions. The updater does not prove deployment success.

## Validation boundary

Passed local isolated regression tests: fresh extracted folder, nested-clone exclusion, remote-history and remote-file preservation, version rollover, atomic branch/tag upload, no-change rerun, failed-upload retry, wrong-origin rejection and recognizable-secret stop. All Git traffic used temporary local bare repositories. No Android device, real GitHub push or live deployment was tested.

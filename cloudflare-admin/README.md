# TechnoGalaxy editorial desk — master and scheduled publishing

**Start with [the simple installation guide](../ADMIN-START-HERE.md).** This backend is a Cloudflare Worker with D1, separate from the static GitHub Pages website. It is packaged, not live-deployed. No real credential is included.

## Roles and enforcement

| Role | Blogpost permissions | Everything else |
| --- | --- | --- |
| master | Create, read, edit, publish, schedule, cancel and remove every post, including imported originals | No code/settings/ads/accounts controls |
| editor | Same operations, but only on own desk-created posts | No original/other-account access and no code/settings/ads/accounts controls |

Default provisioning usernames are `omor_mainmin` (ID `master_primary`) and `muser_fawmin` (ID `editor_primary`). Account secrets are installed with hidden terminal prompts. `npm run accounts` replaces the entire list: keep every existing stable ID you need. Missing role in a legacy account defaults to editor, never master. A password or role change invalidates that account’s sessions. Multiple people sharing credentials share ownership.

```
Reader → GitHub Pages → existing public article template
Admin → /muser_faw/ → Worker → private D1 drafts, sessions, schedule queue
                            → scoped article/image Git commit → Pages build
Cloudflare minute cron ──────→ due saved publications only
```

## Security boundaries

- Unlinked, noindex route; private/no-store HTML and APIs; CSP with per-response script nonce, no framing. No admin files or code in the public `dist/` deployment.
- HttpOnly, Secure, SameSite=Strict cookie scoped to `/muser_faw/`, eight-hour sessions, stored token digest. Same-origin JSON and per-session CSRF for writes. Login throttling in D1: 8 attempts/IP and 30/username per 15-minute window.
- PBKDF2-HMAC-SHA256, 100,000 iterations and random salts. The encrypted Cloudflare `ADMIN_USERS_JSON` secret contains hashes; plaintext passwords are not saved by the setup scripts. Strong unique passwords are still needed.
- D1 owner checks on every contributor operation; master bypass is explicit and server-derived. Browser-supplied roles/owners cannot grant access. Immutable IDs/slugs, optimistic versions, publication leases and non-fast-forward rejection protect against races.
- Master library imports only validated `blogposts/<slug>/article.json`; original asset references must come from that imported source. Publishing writes only that article’s JSON and bounded upload filenames under its exact bundle folder. Contributors additionally require their original ownership marker on existing remote articles.
- Removal deletes only files under the article’s exact `blogposts/<slug>/` and generated `posts/<slug>/` redirect prefixes, plus soft-deletes its private row and cancels its queue. A truncated remote tree fails closed. Git history may retain removed files.
- Structured text only, bounded inputs/images/body, no arbitrary HTML, file paths or API proxy. Newly uploaded images are compressed in the browser (max 1800px, 240 KiB each); the server allows bounded JPEG/PNG/WebP data, never SVG. Existing artwork stays untouched on plain-text edits.
- The server-held GitHub token itself is privileged infrastructure and can write repository contents. Its **server-side code** enforces this narrower article-only scope. It is never sent to browsers. Owners must protect Cloudflare, the token and the repository. Repository owners retain their normal powers outside this desk.

## Install / upgrade

Node.js 24 recommended (22.15+ supported), Cloudflare zone/proxied DNS with Full (strict) TLS, working GitHub Pages HTTPS, and selected-repository fine-grained GitHub token with Contents read/write. No Workflows/Administration permission is needed. Private repo runner/Pages eligibility and branch policies must permit the existing deployment. Do not weaken branch protections just to bypass an error; use an owner-authorized policy or adapt to a PR workflow.

New installation:

```bash
npm ci
npm run login
npm run setup
```

Existing installation: preserve the real `database_id`, existing Worker identity, token and stable contributor IDs; back up D1. Merge the new cron into `wrangler.jsonc`, then:

```bash
npm ci
npm run login
npx wrangler d1 migrations apply DB --remote
npm run accounts
npm run deploy
```

`0001_admin.sql` is retained; `0002_master_and_scheduling.sql` adds role-independent post-management/scheduling fields. Apply migrations before updated deploy. Do not recreate the database. Secrets persist across ordinary deploys. Configuration defaults to `Hriduan/TechnoGalaxy`, branch `main`; confirm owner/repo/origin before setup. The route is `technogalaxy.tech/muser_faw*`, workers.dev and preview URLs disabled. Exclude it from owner-defined cache overrides.

Setup prompts for private values and pipes secrets to Wrangler, not to checked-in files. If non-interactive authentication/private input cannot work in your environment, use a normal local interactive terminal; never write credentials into repository source as a workaround.

## Scheduling

The UI explicitly uses **Asia/Dhaka (UTC+06:00)**. Backend timestamps are UTC epoch milliseconds; accept at least 1 minute ahead, at most 1 year. Scheduling saves a version snapshot and the authorizing actor, then locks edits. Cancel first to edit. Both roles can schedule permitted posts; master may cancel/manage another owner’s posts. Scheduled updates do not unpublish the existing live version.

The `* * * * *` Cloudflare trigger leases up to two due jobs/run. Each run checks the current account, role, ownership and snapshot version. Missing/revoked permission fails closed. Transient 409/502/503 responses retry with increasing delays, at most five attempts. A `deskRevision` article marker makes a completed Git commit idempotent if D1 acknowledgement failed. Failed/stuck-status details are visible on reopening the story. An unexpired publication lease blocks conflicting operations.

The browser need not stay open. Cloudflare execution and GitHub Actions/Pages add latency; schedules are not guaranteed exact live times. Cron propagation after deployment can take several minutes. Owners should monitor platform health/quotas and token expiry. Retrying a failed job means reviewing it, cancelling if needed and scheduling again; do not bypass ownership checks.

## Template and automation

The editor supports the originals’ sections, per-paragraph citations, sources, takeaways, FAQ, cover and inline images. New stories start with nine sections. Server and UI require eight complete sections for publication or scheduling so all six existing ad placements can render: cover, section4, section8, sidebar, after-reading, page-close. Shorter complete drafts can be saved. Admins cannot edit template/ads. Imported articles preserve original artwork variants, addresses, authors and publication dates. All output goes through `automation/build.mjs`; an empty journal is also supported.

The **legacy automatic generator is disabled**, not deleted: `automation.enabled=false`, no GitHub schedule trigger, additional explicit opt-in guard on retained generator steps. The old workflow is archived at `docs/LEGACY-publish.yml.disabled`. Cloudflare’s schedule is unrelated to legacy generation. Owner-only restoration instructions are in the simple guide.

## Local verification (no live credentials)

```bash
npm test
npm run deploy -- --dry-run --outdir /tmp/technogalaxy-worker-preview
```

Tests use Miniflare/D1, simulated accounts and a mocked GitHub API. The 25 original JSON compatibility fixtures are frozen under `test/fixtures/`, separate from the editable live catalog, so future edits/removals cannot invalidate the security suite. Historical Python generator tests use an in-memory enabled configuration fixture and are optional in CI while legacy generation is paused; current public builds use the JavaScript validator instead. They cover ownership, master imports, deletion boundaries, schedules, revocation, retries, citations/image round trips for all 25 originals, the deployed Worker runtime and six-slot template coverage. A local-only browser preview server lives under `test/`; it is not the Wrangler entry point and must never be deployed as a service. The test passphrase is deliberately synthetic and unrelated to production accounts. See `../ADMIN-VALIDATION.json` for the delivered checks and limitations.

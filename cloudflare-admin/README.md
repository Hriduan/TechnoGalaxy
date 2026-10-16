# Restricted TechnoGalaxy editorial backend

This is a **Cloudflare Worker plus a private D1 database**, separate from the static GitHub Pages deployment. It is not a Notion Worker. The code is ready to deploy; this ZIP does not contain live account credentials or a deployed service.

## Architecture and permissions

```
Reader → GitHub Pages (existing public website)
Editor → /muser_faw/ → Cloudflare Worker → private D1 drafts/sessions
                                     → GitHub article/image commit → existing Pages workflow
```

The backend serves only the restricted route. The public site contains no admin link or login code. A same-origin HTTPS cookie is HttpOnly, Secure, SameSite=Strict, limited to `/muser_faw/`, and expires after eight hours. Sessions store only a token digest. POST requests require same-origin JSON; authenticated writes also require a session-specific CSRF token.

Passwords use random salts and PBKDF2-HMAC-SHA256 with 100,000 iterations, with account data stored as an encrypted Cloudflare secret. There is no password in public JavaScript, checked-in account file or downloadable public content. Login attempts are limited in D1 to 8 per IP and 30 per username within a fixed 15-minute window. Rate limiting supplements strong passwords; it does not make weak or shared passwords safe.

Each post receives a server-generated UUID, account owner ID, and immutable `admin-…` slug. Database access includes the owner ID in every post query. Publication checks the existing repository article’s ownership marker before modifying it. Git commits can write only that post’s `article.json` and bounded image filenames under its own `blogposts/` folder. Updates are fast-forward-only; concurrent Git changes fail safely rather than overwriting a newer commit.

There is **no post-delete endpoint, arbitrary path/HTML input, settings endpoint, code editor, repository browser, workflow editor or account-management screen for contributors**. Removing a paragraph or inline image from an owned post is allowed. Old uploaded image files may remain in its repository folder; the backend never issues a file deletion.

## Before setup

1. **GitHub:** merge the ZIP at the root of the existing `Hriduan/TechnoGalaxy` repository, preserving new articles and private settings, then push to `main`. Verify Settings → Pages → GitHub Actions and the custom domain `technogalaxy.tech`. The workflow deploys only `dist/`, never this backend directory.
2. **Cloudflare:** add `technogalaxy.tech` to your own account and complete its nameserver setup if necessary. Keep the existing GitHub Pages DNS targets. Enable the orange-cloud proxy for the apex website record. Use **Full (strict)** TLS with a valid GitHub Pages HTTPS certificate; do not use Flexible TLS. Do not replace the website DNS with a Worker custom domain: this package uses a path route over the existing Pages origin.
3. Exclude `/muser_faw*` from any custom “Cache Everything” rule. The backend sends `private, no-store` responses, but an owner-created cache override must not defeat them.
4. Verify the Cloudflare Workers/D1 plan, usage and billing limits, and existing GitHub Actions/Pages eligibility. The package makes no free-tier guarantee. Test authentication under your selected CPU limits; upgrade/configure the plan if necessary rather than weakening password hashing.
5. Create a **fine-grained GitHub personal access token**: choose only the website repository, grant **Contents: read and write** and the automatically required Metadata permission. No Workflows, Administration or organization-wide permissions are needed. Use a suitable expiration date and rotate before expiry. The token belongs to the site owner, not to editors. Do not paste it in chat, source files or GitHub Actions logs.
6. Repository/organization rules must allow the token’s owner to commit ordinary article content to `main`. Required pull requests/signatures may block direct publishing; this version intentionally fails rather than bypassing those protections. Use a repository policy you have authorized, or adapt to a reviewed PR workflow before deploying.

The configuration defaults to the repository recorded in `src/config.json`: `Hriduan/TechnoGalaxy`, branch `main`. If this differs from your live repository, edit only the owner-controlled `vars` in `wrangler.jsonc` before setup. Keep `SITE_ORIGIN` exactly `https://technogalaxy.tech` with no trailing slash for the requested URL.

## One-time setup

Install Node.js 24 LTS (or 22.15+). From this directory:

```bash
npm ci
npm run login
npm run setup
```

`npm run login` authenticates Wrangler to **your** Cloudflare account. Follow the CLI’s authorization flow. Do not use somebody else’s account or copy tokens into the repository.

The interactive setup:

1. Confirms the domain, repository and account prerequisites.
2. Asks for the GitHub token in a non-echoing terminal prompt.
3. Builds the complete editor-account list using hidden password prompts. The initial username defaults to `muser_fawmin`; use the requested initial password at the prompt. Default permanent account ID: `editor_primary`.
4. Creates `technogalaxy-admin`, records only its non-secret UUID in `wrangler.jsonc`, and applies `migrations/0001_admin.sql` remotely.
5. Deploys the initially closed Worker on `technogalaxy.tech/muser_faw*` (no accounts are active yet).
6. Stores `GITHUB_TOKEN` and `ADMIN_USERS_JSON` as encrypted Worker secrets. It sends secret values via standard input, not command arguments or project files.

If a database with that name already exists, reuse its UUID in `wrangler.jsonc` before retrying. If automatic UUID parsing fails, the script tells you to copy the printed database UUID into the configuration and rerun setup. Do not recreate or drop a working database.

A failed setup may leave a closed Worker or an unused database. Correct the reported problem and rerun. The admin page will reject sign-in while accounts or database bindings are missing. The ordinary public Pages routes remain separate.

### Manual equivalent, if needed

```bash
# Create once; copy its UUID into wrangler.jsonc:
npx wrangler d1 create technogalaxy-admin --no-update-config
npx wrangler d1 migrations apply DB --remote
npm run deploy
npx wrangler secret put GITHUB_TOKEN
npm run accounts
```

Use the CLI’s private prompt for the token. `npm run accounts` hashes the passwords and uploads the account secret directly. Never check in a `.dev.vars` file or a JSON account list.

## Using the desk

Open **https://technogalaxy.tech/muser_faw/** and sign in. There is deliberately no link from the public website. Anonymous visitors may open the login screen if they know or guess the address; all post APIs require authentication.

1. Select **+ New**.
2. Enter a title, summary, topic, comma-separated keywords and one takeaway per line.
3. Add at least one visible source: title, HTTP(S) URL and publisher. Sources are numbered in their current display order.
4. Add sections with headings, paragraphs separated by blank lines, and source numbers such as `1, 2`. If you remove a source or section, recheck source numbers and image positions.
5. Upload a required cover and, optionally, up to three related inline images. Add alternative text, caption/credit and placement. Use only images you may publish. JPEG, PNG and WebP inputs up to 12 MiB are accepted by the editor, resized and re-encoded to JPEG at up to 1800 pixels and **240 KiB per image**; the complete API payload is limited to 1.5 MB. No SVG, remote image URL or arbitrary file uploads are supported. Re-encoding strips original file metadata. Do not use images whose content is itself sensitive.
6. **Save draft** stores the structured content and compressed images privately in D1. Complete the required source-linked fields and cover before the first save. There is no automatic save or public draft URL.
7. Confirm accuracy/content rights, then select **Publish to website**. The Worker commits the saved article and images to GitHub. The existing workflow builds the journal, home page, topic pages, search index, feed and sitemap using the same public article template.
8. Wait for GitHub Actions and Pages to succeed, then open the displayed article address. A successful GitHub commit is **not** proof that the website has deployed. Account permissions, Actions quotas, branch policies, concurrent publications or a build failure can delay or block it.
9. To edit, choose the story in **My posts**, save changes and publish again. The slug and original publication date remain unchanged. Existing website articles and other accounts’ posts are not listed or editable. The account limit is 200 stored posts; changing that limit is an owner code/configuration task, not an editor control.

Manual contributions have a contributor-authored label rather than being falsely labeled AI-assisted. They retain the existing public structure, typography, cover, takeaways, inline-image formatting, source links, sharing and related stories. The existing three-per-day limit for automated articles is preserved; it does not cap manually authored contributions.

## Adding people, rotating passwords and revoking access

```bash
cd cloudflare-admin
npm run accounts
```

This replaces the **entire** account list. Re-enter all accounts that should retain access. Preserve each account’s permanent ID to preserve ownership. Reusing an old ID grants access to that ID’s posts, so **never give an old ID to a different person**.

The helper asks for every password again; a new salt/hash is generated, so old sessions for replaced entries are invalidated. Omitted accounts lose access immediately, while their posts remain stored and published. There is no contributor permission to reassign ownership or delete records. Do not drop D1: it contains ownership records as well as private drafts.

Sharing the initial username/password with several people makes them one shared identity. Create individual accounts for individual ownership. Keep owner credentials, GitHub access and Cloudflare access separate from contributor logins.

## Updates, backups and troubleshooting

- **Worker code update:** run `npm ci`, `npm test`, then `npm run deploy` from this directory. Existing D1 data and Worker secrets are not included in the ZIP and must be preserved. For future schema changes, add a new migration rather than changing an applied migration.
- **GitHub token rotation:** `npx wrangler secret put GITHUB_TOKEN`. Update it before expiry. Never put it in a Pages environment or client code.
- **Backups:** keep GitHub history and enable/use the D1 backup/recovery options available under your plan. D1 contains private drafts/images and session digests; restrict access and handle exports as private files. Retain permanent editor IDs in a secure owner record.
- **404 at admin URL:** confirm the Worker deployed, the domain is in the correct Cloudflare account, the DNS record is proxied, and the route is `technogalaxy.tech/muser_faw*`. Do not create an insecure static login fallback.
- **503 / accounts not configured:** finish setup, check the D1 binding/migration and confirm that both Worker secrets exist. Do not enable request-body logging to debug credentials.
- **429 at login:** wait 15 minutes; avoid repeated retries. Change compromised credentials rather than disabling throttling.
- **GitHub 401/403/404:** check token expiry, single-repository selection, owner/repo names, Contents permission, organization approval and branch rules. The backend deliberately does not return GitHub token/error-body details to editors.
- **409 publishing:** reload the story or wait for the concurrent publisher/build to finish and retry. A force-push is never used.
- **Commit succeeded but article missing:** inspect the GitHub Actions run and Pages deployment. Existing private-repository runner checks still apply. When a new commit arrives while the automated publisher is running, one write may safely fail rather than overwrite concurrent work; retry it after the run finishes.
- **Disable the desk:** remove the Cloudflare Worker route and revoke its GitHub token. Removing accounts alone revokes editor access while keeping the route available for future use. Existing public posts remain available.

The Worker disables public workers.dev/preview URLs, caching, framing, search indexing and application request logging. The owner can still inspect account/platform operational data under their provider agreements. No system can make a guessed URL invisible or offer an absolute security guarantee.

## Local verification

```bash
# From the repository root:
npm run build
npm run check

# From this directory:
npm ci
npm test
npm run deploy -- --dry-run
```

The tests use a real local D1 emulator and mock GitHub’s API. They do **not** contact your live repository or publish articles. Template-integration testing happens in a temporary directory. `test/browser-server.mjs` is an isolated local QA harness with mock accounts only; **never deploy it or expose it to the network**. Production entrypoint: `src/worker.mjs`.

This release was checked locally, not deployed into a live account, and has not received an independent penetration test. First live deployment verification remains the site owner’s responsibility.

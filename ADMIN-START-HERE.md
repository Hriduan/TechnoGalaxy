# TechnoGalaxy — restricted editorial desk update

## What is ready in this ZIP

- The existing website, all 25 original article bundles and the existing advertisement/consent system.
- Clickable **Facebook** and **Instagram** links in the shared footer on all public pages.
- A separate Cloudflare Worker that serves **https://technogalaxy.tech/muser_faw/**. There are no admin links, login scripts or admin files in the public Pages deployment.
- Server-side login, private saved drafts, image uploads, and publishing through the existing website generator. Each account can see and edit only its own desk-created posts.
- No post deletion, arbitrary file access, site settings, code editor or repository token is available to editors.

**The Worker is packaged, not already deployed.** Pushing the ZIP to GitHub updates the public site after its build succeeds, but you must complete the one-time Cloudflare setup below to activate admin access. GitHub Pages cannot execute the backend.

## 1. Update your GitHub repository

1. Back up your current repository.
2. Extract this ZIP and merge its **contents into the repository root**, not a new nested folder. Include `.github/`, `.gitignore` and `.nojekyll`. GitHub's web uploader may hide or skip dotfiles; using Git locally is more reliable.
3. Preserve your existing `.git` directory, private secrets and any articles added after the supplied ZIP was created. Do not replace newer content or quota counters blindly.
4. Commit and push to `main`. Your existing GitHub Pages deployment should run. If the repository is private, its existing runner eligibility/plan settings must still be configured.
5. Check that the public homepage and footer links work. Keep the existing custom domain and HTTPS settings in GitHub Pages.

## 2. Activate the private admin backend once

Full instructions: **[cloudflare-admin/README.md](cloudflare-admin/README.md)**.

Requirements: a Cloudflare account with the `technogalaxy.tech` DNS zone, Node.js **24 recommended** (22.15+ supported), and a fine-grained GitHub token for this repository only with **Contents: read and write**. Do not grant editors GitHub or Cloudflare access.

```bash
cd cloudflare-admin
npm ci
npm run login
npm run setup
```

The setup script confirms the target, creates the private D1 database, applies its schema, deploys the Worker, and uploads encrypted Worker secrets. It asks for private values without echoing them or writing them into project files.

- Keep the default initial username **`muser_fawmin`**.
- At the hidden password prompts, enter the password you requested in chat. It is deliberately not embedded in the ZIP, browser JavaScript, GitHub files or a public password hash. A stronger unique password is recommended before production use.
- Keep the permanent account ID **`editor_primary`** when rotating this account’s password. The ID controls post ownership.
- Additional people should get separate usernames, passwords and permanent IDs. People sharing one login share ownership of that login’s posts.

After successful setup, sign in at **https://technogalaxy.tech/muser_faw/**. Test one post and confirm both the GitHub Actions run and the final public article. Publication is not instantaneous: a successful commit is followed by the existing GitHub Pages build/deployment.

## Important boundaries

An unlinked route is not an undiscoverable route. Anyone who discovers it can see the login screen, but only authenticated accounts can use the publishing API. Never rely on secrecy of the URL, especially if the source repository is public.

The Worker’s private GitHub token can write repository content; the **Worker enforces the narrow editor permissions** and never sends that token to a browser. Treat the Worker and its token as privileged infrastructure. Repository owners can still modify their own website outside the admin system.

Costs and account eligibility depend on your Cloudflare and GitHub plans. This package does not configure billing limits or guarantee free service. No live account access, DNS changes, remote deployment or real post publication was performed while preparing the ZIP.

## Checks performed

The included test suite checks server-side authentication, login throttling, CSRF, per-account ownership, non-admin article protection, absence of deletion/source-editing APIs, scoped GitHub writes, conflicting versions and repository races. It also builds a test admin article through the existing public template in a temporary directory. GitHub API calls in these tests are mocked.

Local browser checks covered login, image compression/upload, saved-draft reload, publication submission, desktop/mobile layouts, and both social links. These checks are not a substitute for the first real deployment test or a professional security audit.

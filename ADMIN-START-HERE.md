# TechnoGalaxy — master, contributor and scheduled posts

## What is inside this update?

Think of the website as a book. Visitors read the book. The **editorial desk** is a locked room where invited people work on its stories.

- **Master — `omor_mainmin`:** add, edit, schedule and remove any blogpost: the 25 original articles, master posts and contributor posts.
- **Contributor — `muser_fawmin`:** add, edit, schedule and remove only posts owned by that account and created through this desk. No access to original articles or other accounts’ posts.
- **Both:** can upload a cover and related images, edit sources and FAQs, and save private drafts. Neither gets source-code, website settings, advertising or account-management controls.
- The desk address is **https://technogalaxy.tech/muser_faw/**. There is no link to it in the public website.
- Modern Facebook and Instagram buttons sit directly beneath **“Independent context. Visible evidence.”** in every public footer.
- The previous automatic article generator is **paused, not removed**. Human-scheduled publishing is a separate feature and remains active after Worker setup.

**Yes, some manual setup is required.** Uploading files to GitHub alone cannot turn on a secure backend. No live Cloudflare deployment, DNS changes or real publication was performed to prepare this ZIP. The public site changes after the GitHub build succeeds; the private desk additionally needs Cloudflare.

## First: put the website files in GitHub

1. Make a backup of your current repository. Unzip this download.
2. Put the files **inside the TechnoGalaxy folder** into your existing repository’s main folder. Do not put another TechnoGalaxy folder inside it. Include hidden `.github/`, `.gitignore` and `.nojekyll` files. Git on your computer is more reliable than GitHub’s web uploader for hidden folders.
3. Keep your existing `.git` folder, private secrets, newer blogposts and quota records. Do not overwrite articles added after the supplied archive. If you previously activated the desk, also preserve the real database ID in `cloudflare-admin/wrangler.jsonc`.
4. Commit and push to `main`. In GitHub → Actions, wait for the website’s build and deployment to finish. Pages should use **GitHub Actions** as its source. Keep the custom domain and HTTPS.
5. Visit the public website and check the new footer buttons. If the repository is private, its existing Actions/Pages eligibility and owner-confirmation variables still need to be valid; see `docs/PRIVATE-REPOSITORY-SETUP.md`.

## Choose ONE path: a new desk or an existing desk

### A. I have NEVER set up the desk before

A grown-up computer helper can do these steps with you. You do not need to change website code.

**1 — Give Cloudflare the door key to your domain.** Add `technogalaxy.tech` to your Cloudflare account and follow its nameserver instructions if it is not already there. Keep the existing GitHub Pages DNS destinations and use Cloudflare’s orange-cloud proxy for the website record. Keep GitHub Pages HTTPS working and choose Cloudflare **Full (strict)** TLS, not Flexible. Do not replace the public website with a Worker custom domain. The Worker handles only `/muser_faw*`.

**2 — Make a small GitHub key.** In GitHub Settings → Developer settings → Personal access tokens → Fine-grained tokens, create a token for **only your website repository**. Give it **Contents: read and write**; Metadata read is automatic. Do not give it Workflows or Administration permission. Set an expiry you can maintain. This private key stays with Cloudflare, never with contributors and never in GitHub files. Repository rules must allow the owner’s token to commit blog content; the desk will not bypass protected-branch rules.

**3 — Install Node.js 24.** Download Node.js 24 LTS from `https://nodejs.org/`. Open a terminal in the extracted project folder. Run one line at a time:

```bash
cd cloudflare-admin
npm ci
npm run login
npm run setup
```

`login` lets you authorize your own Cloudflare account. `setup` asks questions, creates the private database, installs both database migrations, deploys the Worker with its minute-by-minute schedule, and adds encrypted secrets. The repository defaults to `Hriduan/TechnoGalaxy`, branch `main`; confirm that this is your real repository. Only the owner should change those settings in `wrangler.jsonc` if needed.

**4 — Give the two people their keys.** At setup’s account questions, keep these defaults:

| Person | Username | Permanent account ID | Role |
| --- | --- | --- | --- |
| You | `omor_mainmin` | `master_primary` | master |
| Invited contributor | `muser_fawmin` | `editor_primary` | editor |

At the hidden password prompts, type the matching passwords you requested in chat, then repeat them to confirm. The terminal intentionally shows no password characters. They are **not pre-installed or included in this ZIP**. Use stronger, unique passwords before public production if possible. Do not put passwords, tokens or password hashes in source files.

**5 — Try the door.** Open `https://technogalaxy.tech/muser_faw/`. Sign in with each account separately. The master sees “The whole journal.” and **Load website library**. The contributor sees only “Your stories.” and their own articles. Test a draft, a publication and a scheduled post; also check that GitHub Actions finishes and the final public article appears.

### B. I ALREADY activated the previous desk

Do **not** create a second database or rerun first-install setup blindly.

1. Before merging the ZIP, save your existing `cloudflare-admin/wrangler.jsonc`. Keep its **real D1 `database_id`** and any correct repository/account settings. Merge the new version’s cron and other settings while preserving those values. The ZIP deliberately contains a placeholder, not your real database ID.
2. Back up the D1 database in Cloudflare. Keep the existing Worker name, D1 binding and `GITHUB_TOKEN` secret. Keep any additional contributor IDs and account details you previously configured.
3. From the updated project folder, run:

```bash
cd cloudflare-admin
npm ci
npm run login
npx wrangler d1 migrations apply DB --remote
npm run accounts
npm run deploy
```

4. `migrations apply` adds `0002_master_and_scheduling.sql` to the existing database without deleting drafts. Apply it **before** deploying the updated Worker. Do not edit or reapply `0001` manually.
5. `accounts` replaces the complete account list: it asks for the master and contributor, then any additional contributors. Keep the original contributor’s permanent ID **`editor_primary`** if you used the previous defaults. Otherwise enter the exact ID used previously. IDs control ownership, not display names. Re-enter all accounts you want to keep; omitted accounts lose access and their pending schedules cannot run. Password changes or role changes expire old sessions.
6. Type the requested master/contributor passwords privately at the hidden prompts. The existing `GITHUB_TOKEN` remains in Cloudflare; you do not have to supply it again unless rotating it. Deploy, then sign in again and verify your old drafts are still present.

## How to write, publish, schedule and remove

### Write a story

1. Select **+ New**. Fill in the title, summary, topic, keywords and short takeaways.
2. Add real sources. Write headings and paragraphs and use source numbers to connect them. Optional per-paragraph source numbers preserve precise original citations. Remove unused blank source/section cards before saving.
3. New stories start with nine section cards. **Publishing or scheduling requires at least eight complete sections**, so every article has the same section-4 and section-8 ad breaks. Shorter complete drafts may be saved, but blank required fields must still be filled or removed.
4. Add optional FAQs in the existing expandable FAQ style. Upload a cover; add up to three inline images on new posts. Imported original posts retain their existing image count and artwork references. Add meaningful alternative text, captions and credits. Image uploads are resized and compressed in the browser; upload only images you have permission to use.
5. Select **Save draft** to put it in the private database. Unsaved typing is not retained. Select the accuracy/rights checkbox, then **Publish now** to send it to GitHub.

### Change an original article (master only)

Select **Load website library**, search its title and open it. The desk imports its current source into a private editable draft. Its address, original byline, original publication date, pictures, FAQs and detailed source references are preserved. Save changes, then publish now or schedule. Contributors cannot open these articles through the API even if they know an ID.

### Set a timer (both roles)

1. Finish the article and tick the accuracy/rights box.
2. Pick a future publication date and time, then select **Schedule post**. The time is always **Bangladesh time / Asia/Dhaka / UTC+06:00**, even if your device is in another timezone. Choose at least one minute ahead and no more than one year ahead.
3. The saved version is locked so it cannot accidentally change before the timer rings. You may close the browser. Use **Cancel schedule** to unlock it for editing or to choose another time.
4. Cloudflare checks roughly once a minute and handles up to two due posts per run. It commits the post to GitHub; GitHub then builds the site. **The selected time is not an exact to-the-second live-time guarantee.** Platform delays, a queue, account quotas, expired tokens or a failed build can delay publication. Existing live versions stay live until their scheduled update successfully deploys.
5. Open the story to see schedule state or errors. Transient GitHub errors retry up to five attempts with increasing waits; permanently failed schedules need owner attention. If a contributor is removed or loses permission, their queued work is blocked. Cron changes can take several minutes to propagate after deployment.

### Remove a story

Open the saved article and select **Remove this post**. Type the exact address name shown in the confirmation. A contributor can remove only their own desk-created articles; the master can remove any article, including originals. This also cancels its schedule. Removal goes live after the next successful GitHub build. Earlier content can remain in GitHub history; deletion is not a promise of permanent erasure. Removing the last article leaves a working empty journal. There is no bulk “delete everything” button: remove articles one by one to avoid accidental loss.

## The format and ad slots are locked

All published posts use `automation/build.mjs`, the **same public article template** used by the 25 originals. The editor supplies structured text, sources, FAQ and images, not custom HTML. Navigation, typography, cover, takeaways, source lists, related stories, search and feed stay integrated.

Each article keeps these six slots: after cover; after section 4; after section 8; sidebar; after reading; page close. Neither role can move, edit or disable them. Existing consent and provider logic remain; actual ad fill still depends on the provider and user consent, not a promise that six paid ads will always appear.

## The old automatic generator is sleeping

The legacy Python generator and supporting configuration are retained. `src/config.json` now has `automation.enabled=false`; the GitHub workflow has **no scheduled trigger** and its generator steps require an explicit owner-controlled opt-in. Push-triggered builds still publish human-written articles. The minute-by-minute **Cloudflare** timer only processes articles people explicitly scheduled; it does not run the old automatic generator.

An unchanged copy of the old workflow is retained as `docs/LEGACY-publish.yml.disabled`, which GitHub does not execute. To re-enable legacy generation later, the repository owner must deliberately restore the desired workflow schedule, enable the config and set `TG_LEGACY_GENERATOR_ENABLED=true` plus the pre-existing provider/eligibility settings. Admin logins cannot do this.

## If something does not work

- **The desk says not found:** check the Cloudflare proxy and Worker route, and finish deployment. It is not a static admin page.
- **Login fails:** check that `accounts` completed on the correct Worker/account. Keep passwords out of chat and public files. Never turn off authentication to troubleshoot.
- **Database errors after updating:** preserve the real database UUID and apply both migrations remotely.
- **Post is committed but not live:** open GitHub Actions. Resolve the build/Pages error and wait for deployment. GitHub token expiry and branch policies can block publishing.
- **Scheduled post is late:** inspect its status, Cloudflare cron/Worker logs and GitHub Actions. Check quotas and token expiry. Do not repeatedly delete/recreate the database.
- Exclude `/muser_faw*` from custom “Cache Everything” rules. Private responses must never be cached by an owner override.
- Cloudflare Workers/D1 and GitHub Actions/Pages limits and charges depend on your accounts. Review them; no free-service guarantee is made. Keep tokens private and give invited admins only the desk URL and their own login, never repository or Cloudflare access.

The URL is unlinked, **not magically undiscoverable**. Someone who guesses it can see the login screen. Server-side authentication and ownership checks protect the controls. Shared credentials mean shared ownership; use separate contributor accounts for separate people.

For implementation details and local checks, see `cloudflare-admin/README.md` and `ADMIN-VALIDATION.json`. Tests use simulated credentials and mocked GitHub calls, not your real accounts, and are not a professional security audit.

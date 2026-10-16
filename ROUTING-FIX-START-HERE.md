> **Uploading the complete release from a phone? Start with `MOBILE-START-HERE.md`.** It uses the included `MOBILE-FULL-UPDATE.py` helper and preserves your existing database settings and GitHub articles. The older backend-only update instructions below are not the full-site upload procedure.

# Fix the admin 404 — phone-only instructions

## What went wrong?

The Worker setup succeeded, but the domain was still sending visitors straight to GitHub Pages. Our public check found GitHub Pages IPs, `Server: GitHub.com`, and Orderbox nameservers, not Cloudflare nameservers. The screenshot is GitHub's public 404, not the editorial desk.

A Worker route cannot intercept traffic that never passes through Cloudflare. **Uploading this ZIP alone cannot change your registrar's nameservers.** You must do Part 1 below. Do not create a public HTML admin page as a workaround.

This update adds an invitation gate. After the repair, the plain `/muser_faw/` address intentionally returns 404 to a new visitor. The owner-generated invitation link opens the login page; valid account credentials are still required. No invitation key, password or token is included in this ZIP.

## Part 1 — connect the domain to Cloudflare (on your phone)

1. Open **https://dash.cloudflare.com/** and select the same account used for your Worker.
2. Open **Domains** and select **technogalaxy.tech**. If it is missing, choose **Add a domain**, enter `technogalaxy.tech`, choose a suitable plan and review the imported DNS records.
3. In the domain's **Overview**, find Cloudflare's nameserver/activation instructions. Copy the **two nameservers Cloudflare assigned to YOUR domain**. Do not copy nameservers from a tutorial or invent them.
4. Open the account where you bought `technogalaxy.tech` (your domain seller, not GitHub). Open this domain's **Nameservers** settings. Choose custom nameservers. Replace the four old Orderbox nameservers with the two nameservers Cloudflare gave you. Save. This is the Nameservers screen, NOT the screen for adding A records.
5. Back in Cloudflare, tap **Check nameservers** if offered. Wait until the domain status becomes **Active**. It can take hours; sometimes up to 48 hours. Do not repeatedly recreate the domain or Worker.
6. Open the domain's **DNS → Records**. Keep the GitHub Pages destinations you already use. For the website's apex A records (`@` / `technogalaxy.tech`), change **Proxy status** to **Proxied** — the cloud should be orange. Keep any existing `www` website record pointing to its correct GitHub Pages destination and proxy it too. Do not proxy or delete email/MX records. Preserve verification and other records.
7. Open **SSL/TLS → Overview** and choose **Full (strict)**. Keep the GitHub Pages custom domain and HTTPS certificate working. Do not use Flexible. If a certificate error occurs, check GitHub Settings → Pages → Custom domain / HTTPS rather than weakening TLS.
8. If you have made custom cache rules, exclude `/muser_faw*` from them. Do not cache private HTML or APIs.

Official routing requirements: https://developers.cloudflare.com/workers/configuration/routing/routes/

If you cannot find the domain seller's Nameservers screen, send a screenshot of that screen or tell the domain seller's name. Do NOT send passwords, tokens or invitation keys.

## Also fix the GitHub Pages publishing source

Our public check also found that `/cloudflare-admin/src/admin.html` and setup source files were being served by the website. This does not grant API permissions or expose the Cloudflare secrets, but the backend folder should not be a public website page.

1. Open **https://github.com/Hriduan/TechnoGalaxy/settings/pages** on your phone.
2. Under **Build and deployment → Source**, select **GitHub Actions**, NOT “Deploy from a branch”. Keep the existing custom domain and HTTPS settings.
3. Open **https://github.com/Hriduan/TechnoGalaxy/actions/workflows/publish.yml**. Choose **Run workflow → main → Run workflow**. Leave article generation/diagnostics unchecked. Wait for the build AND deployment jobs to succeed. If private-repository eligibility checks stop the workflow, read the repository's existing private-repository setup guide rather than bypassing the checks.
4. The supplied workflow uploads only **dist/**. Do not change its upload path to `.` or the repository root. The repair also adds `/cloudflare-admin*` blocking routes in Cloudflare as an extra safeguard.
5. After deployment, opening `https://technogalaxy.tech/cloudflare-admin/src/admin.html` should return 404, not a login page. A public GitHub repository may still expose its source on github.com; that is why passwords and invitation keys must never be committed there.

## Part 2 — update the existing Codespace without resetting accounts

You have already completed setup. **Do not run `npm run setup` or recreate the database. Do not reset your usernames/passwords.** The repair helper keeps the existing accounts, token, drafts and schedules.

### Upload this ZIP to your Codespace

1. Download **TechnoGalaxy-Private-Admin-Routing-Fix.zip** to your phone.
2. Open your existing GitHub Codespace (https://github.com/codespaces). In the Explorer, choose the top-level **TechnoGalaxy** folder. Use its menu / long-press menu → **Upload…** / **Upload Files…** to upload this ZIP. If needed, turn on Chrome's Desktop site. The ZIP should appear beside `package.json`, NOT inside `cloudflare-admin`.
3. Keep the exact filename above. Do not upload the ZIP as a website page and do not commit the ZIP to GitHub.
4. In the Codespace terminal, run these two lines, one at a time:

```bash
cd /workspaces/TechnoGalaxy
unzip -p TechnoGalaxy-Private-Admin-Routing-Fix.zip TechnoGalaxy/APPLY-PRIVATE-UPDATE.py | python3 - TechnoGalaxy-Private-Admin-Routing-Fix.zip
```

The updater validates the archive paths, backs up existing backend files outside the repository, and replaces ONLY the backend and setup guides. It preserves your real database ID and repository settings, keeps drafts/blogposts/public files unchanged, and does not touch credentials. It does not commit or push anything. If it prints an error, stop and send that error without private values.

### Run the repair

Run one line at a time:

```bash
cd /workspaces/TechnoGalaxy/cloudflare-admin
npm ci
npm run repair
```

- If Cloudflare says you are not logged in, run `npx wrangler login --device`, open its verification URL on your phone, approve the correct account, then rerun `npm run repair`.
- The repair displays your account and target repository/Worker. Only type `y` if they are yours and correct.
- It finds the **existing** `technogalaxy-admin` database if your config still has a placeholder. It will not create or delete a database.
- It verifies that `GITHUB_TOKEN` and `ADMIN_USERS_JSON` already exist; their values are not printed. It applies any missing migrations, deploys the Worker and creates the private invitation.
- It does **not** ask for master/contributor passwords and does **not** reset them.
- Keep the account-level `workers.dev` subdomain you already activated. The private Worker's `workers.dev` and preview URLs stay disabled.
- If a Cloudflare command fails, stop and inspect the error. Do not solve it by deleting the database or exposing the admin as static HTML.

## Part 3 — save your new private door key

The terminal prints **PRIVATE INVITATION LINK** followed by a long URL beginning with:

`https://technogalaxy.tech/muser_faw/?invite=`

Save the **entire actual link** in a password manager. The text above is only the beginning, not a working invitation. The random key is generated in your terminal; only its hash is saved as Cloudflare's encrypted `ENTRY_KEY_HASH` secret. The link is not saved in your repository and cannot be retrieved later. **Do not post a screenshot showing the full key.**

On the actual admin page, turn OFF Chrome’s Desktop site option for the normal phone layout. (You may keep Desktop site ON in Codespaces to reach its terminal.) Open that full link on your phone. It gives your browser an eight-hour private entry cookie, then removes the key from the address bar. Sign in with your existing master or contributor account. Bookmark/save the full invitation privately, not just the clean address. On another browser or after the entry cookie expires, use the full invitation again.

To replace a lost/shared invitation later:

```bash
cd /workspaces/TechnoGalaxy/cloudflare-admin
npm run invite
```

Confirm with `y`. This generates a new link and immediately invalidates **all old invitation links and entry cookies**. Send the new link to your permitted admins. Accounts/posts are not deleted. Share credentials separately from the link, and use strong, unique passwords.

**Important limit:** this is a bearer invitation. Anyone who receives it can forward it, and it may remain in browser history or infrastructure request logs. The desk cannot know whether you personally shared it. The invitation alone does not permit blog changes — login and server-side role checks remain required. If you want only specifically approved people to even see the login page, add Cloudflare Access with an email allowlist as an additional owner-configured gate; it is not preconfigured by this ZIP.

## Part 4 — check that the door reaches Cloudflare

```bash
npm run check-route
```

- **PASS / `x-tg-desk: private`** means the private Worker is receiving requests. A 404 without an invitation is now intentional.
- **`Server: GitHub.com` / NOT READY** means the traffic is still bypassing the Worker. Finish Part 1 and wait for activation / DNS changes.
- In Cloudflare → **Compute → Workers & Pages → technogalaxy-restricted-admin → Settings → Domains & Routes**, confirm these route patterns (the last two only block backend source files):
  - `technogalaxy.tech/muser_faw*`
  - `www.technogalaxy.tech/muser_faw*`
  - `technogalaxy.tech/cloudflare-admin*`
  - `www.technogalaxy.tech/cloudflare-admin*`
- Do not attach the Worker to the whole website or replace the public site with a Worker custom domain. The `www` admin route only redirects GET requests to the canonical apex; it never serves a second desk.

Use your full invitation in a fresh private/incognito tab. First check the login page, then each account, then a draft/scheduled article. Check GitHub Actions when publishing. The Worker saves to `main`; deployment still takes time.

## What is protected / unchanged?

- Public menus, footer, search, sitemap and feed contain no admin link. No admin page is written into the static public build.
- Both the private page and **all admin APIs** require the invitation cookie. Missing configuration fails closed. Private responses are no-store, noindex, no-referrer; cookies are Secure and HttpOnly. The invitation cookie uses SameSite=Lax so shared links work across sites; the separate login session uses SameSite=Strict, with Origin and CSRF checks for writes.
- Master may create/edit/remove/schedule all blogposts, including originals and contributor posts.
- Contributor may create/edit/remove/schedule only that account's own desk-created posts.
- Neither role can change source code, settings, accounts, templates or ad configuration through the desk.
- All public articles use the same existing template and six locked ad positions. The 25 supplied originals are unchanged. The old automatic generator remains included and disabled; scheduled human posts remain supported.
- Do not overwrite newer articles with old copies from a full archive. The phone updater above intentionally does NOT copy article or public website files.

## Save the source repair to GitHub (optional but recommended)

Repair is live when Cloudflare deploys successfully; a Git commit is not required to activate the Worker. However, keep your backend source in GitHub so it is not lost with the Codespace.

From the repository root, run `git status --short` and review changed files first. Commit only the reviewed backend/source guides, not uploaded ZIPs, private links, tokens, `.env`, `.dev.vars` or credential files. Your current `admin-v2-setup` branch can be pushed normally; use a pull request to merge into `main`. Do not force-push or reset the repository. A branch being named differently does not change the Worker's configured publication branch (`main`).

Before any future normal `npm run deploy`, keep the real database ID, existing secrets, private invitation hash, both admin routes and both source-blocking routes. Ordinary deploys preserve Cloudflare secrets.

# Phone-only: upload the whole website, then finish private admin access

Use this guide for **TechnoGalaxy-Mobile-Setup.zip**. You do not need a PC. Do not use `reset --hard`, `git clean`, or force-push. Do not repeat account setup or delete a database.

## 1. Open your existing Codespace and upload ONE ZIP

1. Download **TechnoGalaxy-Mobile-Setup.zip** to your phone. Do not unzip it on your phone.
2. Open https://github.com/codespaces and open your existing **TechnoGalaxy** Codespace. On Chrome, use **⋮ → Desktop site** if needed to see its controls.
3. In Codespaces, open **Explorer** (the files icon on the left). Long-press the top **TechnoGalaxy** folder or use its menu, then choose **Upload… / Upload Files**. Select the downloaded ZIP. It must appear in the top folder beside `package.json`, NOT inside `cloudflare-admin`.
4. Its name must be exactly `TechnoGalaxy-Mobile-Setup.zip`. If your phone added `(1)`, rename it in Explorer first. Uploading the ZIP here does not publish it or send it to GitHub.
5. Tap the **Terminal** panel at the bottom. If it is hidden, open the Codespaces menu **Terminal → New Terminal**.

## 2. Prepare the complete website update

Paste these two lines in that terminal, then press Enter:

```bash
cd /workspaces/TechnoGalaxy
unzip -p TechnoGalaxy-Mobile-Setup.zip TechnoGalaxy/MOBILE-FULL-UPDATE.py | python3 - TechnoGalaxy-Mobile-Setup.zip
```

Wait until it says **READY**. It builds and checks the whole website in a separate folder, based on the latest GitHub `main`. Your original Codespace folder and uncommitted work stay untouched. Existing GitHub article files, images, drafts and automation state are retained; the archive does not resurrect posts you removed from the live catalog. Your existing local D1 database ID is retained. It stages the approved source/public files, not the ZIP, passwords or local credential files.

**If you see STOP or an error, do not continue.** Send the error screenshot with secrets covered. If the prepared folder already exists, do not delete it or blindly run the helper again.

## 3. Send the website files to GitHub

Paste one line at a time:

```bash
cd "$HOME/technogalaxy-mobile-update"
git diff --cached --stat
git commit -m "Update private admin access and responsive website"
git push origin HEAD:main
```

The summary lists changed files; files already identical to GitHub need no new upload. The final command pushes the prepared full source update to **Hriduan/TechnoGalaxy → main** using your Codespaces GitHub login. Never type an admin password or GitHub token into these Git commands.

If Git says the push is rejected, permission denied, or asks for unexpected authentication, STOP and send the error with secrets covered. Do not force-push. A newer post may have arrived while you were preparing the update. If it says there is nothing to commit, stop and ask before repeating commands.

## 4. Tell GitHub what to publish — important

1. Open https://github.com/Hriduan/TechnoGalaxy/settings/pages
2. Under **Build and deployment → Source**, select **GitHub Actions**, NOT “Deploy from a branch”. Keep your existing custom domain `technogalaxy.tech` and HTTPS settings.
3. Open https://github.com/Hriduan/TechnoGalaxy/actions/workflows/publish.yml
4. Choose **Run workflow → main → Run workflow** if a run did not start automatically. Leave article generation/diagnostics disabled. Wait for the build AND deployment to turn green.
5. The supplied workflow publishes only **dist/**. Do NOT change its upload path to `.` or the repository root. That would publish backend/setup source as website pages again.

Check eligibility and billing for your GitHub/Codespaces/Cloudflare plans; no free-tier or immediate-deployment guarantee is made. If a workflow eligibility check fails, read its error rather than disabling security checks.

## 5. Connect the domain to Cloudflare — Git commands cannot do this

Your earlier 404 was the public GitHub Pages 404: the domain was bypassing Cloudflare. Uploading the files is not enough to activate a Worker route.

1. Open https://dash.cloudflare.com/ in the account used for your Worker.
2. Open **Domains → technogalaxy.tech → Overview**. If the domain is missing, add it and review the imported DNS records and plan.
3. Copy the **TWO nameservers Cloudflare gives YOUR domain**. They look like names ending in `.ns.cloudflare.com`. Do not invent them or copy someone else's.
4. Open the website where you bought your domain. Find **technogalaxy.tech → Nameservers → Custom nameservers**. Replace the old Orderbox nameservers with those two Cloudflare nameservers, then save. This is NOT an A-record value. If you cannot find the screen, tell me the domain seller's name — never send its password.
5. Wait until Cloudflare says the domain is **Active**. This can take hours, sometimes up to 48 hours.
6. In Cloudflare **DNS → Records**, keep the existing correct GitHub Pages destinations for your website. Set website apex (`@` / `technogalaxy.tech`) and `www` records to **Proxied (orange cloud)**. Preserve email/MX, verification and other records; do not proxy email records.
7. In **SSL/TLS → Overview**, choose **Full (strict)**. Keep GitHub Pages' custom-domain certificate working. Do not choose Flexible. If a certificate error appears, check Pages custom-domain/HTTPS settings rather than weakening TLS.
8. Exclude `/muser_faw*` from any custom caching rules. Do not cache private pages or APIs.

Official explanation: https://developers.cloudflare.com/workers/configuration/routing/routes/

## 6. Deploy the repaired private admin — keep your existing accounts

Back in the same Codespaces Terminal, paste one line at a time:

```bash
cd "$HOME/technogalaxy-mobile-update/cloudflare-admin"
npm ci
npm run repair
```

Read the account/database checks. Confirm only if they show your existing expected account and database. This repairs existing resources; it does not reset usernames/passwords or create/delete a database. It applies the supplied migrations/routes and creates a new private invitation link. If existing secrets or database cannot be found, it stops — do not create replacements blindly.

If Cloudflare login expired, use:

```bash
npx wrangler login --device
```

Open the verification URL shown by that command on your phone, enter its code, approve your own account, return to Codespaces and retry `npm run repair`. Never send the code/token here. If any command fails, stop and show the error without secrets.

## 7. Save the FULL private link

The terminal prints **PRIVATE INVITATION LINK**, beginning with:

`https://technogalaxy.tech/muser_faw/?invite=...`

Copy the entire real link from your terminal to a private password manager. The dots above are only an illustration, not a usable key. Open the full real link, then sign in with your existing username/password. Do not post the link publicly or include it in a screenshot.

- Master account: manage all blogposts, including original posts and contributor posts.
- Contributor account: manage only its own desk-created posts.
- Both can schedule permitted posts. Neither role can change website settings, source code, accounts or ad positions.
- The plain `/muser_faw/` URL deliberately returns 404 to someone without an invitation cookie. It is not a broken login. The invitation opens login; it does NOT sign anyone in.
- There are no public navigation links to the admin. It is marked noindex, but an unlisted URL is not a guarantee of secrecy. Anyone you invite could forward the link; valid credentials are still required. Source can remain visible on github.com if your repository is public. No passwords/keys are included in this ZIP.
- Invitation access lasts up to eight hours; reopen the full link if it expires. To rotate it later, run `npm run invite` in this same `cloudflare-admin` folder. Rotation invalidates old invitations, so share the new link privately with your admins.

## 8. Verify

From the same backend folder:

```bash
npm run check-route
```

This checks nameservers, the private Worker marker and that `/cloudflare-admin/src/admin.html` returns 404. If the domain is still pending or proxy disabled, finish Step 5 first.

Try both accounts separately: save a draft, reopen it, and test a schedule. The contributor must not see the master's website library or other authors' posts. Phone, tablet and desktop use the same responsive desk. A scheduled publication is checked about once a minute, followed by GitHub build/deployment time; keep no browser open. Website publication is complete only after GitHub Actions succeeds.

The existing 25-post format and six fixed ad positions are retained. The previous automatic generator remains present but disabled. Do not re-enable it while following these steps.

## Remember which folder to use

All subsequent backend commands for this update use:

```bash
cd "$HOME/technogalaxy-mobile-update/cloudflare-admin"
```

The original `/workspaces/TechnoGalaxy` checkout remains unchanged on its original branch. The prepared update uses a detached worktree based on GitHub main; use the explicit normal `git push origin HEAD:main` above, not the old folder's Sync button. Do not delete either folder until you have verified the deployment and saved any original local work.

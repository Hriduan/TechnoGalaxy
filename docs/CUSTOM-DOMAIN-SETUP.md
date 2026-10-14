# Connect technogalaxy.tech to TechnoGalaxy on GitHub Pages

## Already prepared in this ZIP
- `src/config.json` uses `https://technogalaxy.tech` (no `/TechnoGalaxy` suffix).
- The generated canonical links, Open Graph links, structured data, sitemap, robots sitemap URL and RSS feed use the custom domain.
- Page/asset navigation remains relative. All 25 existing article bundles are preserved.
- GitHub Actions builds and deploys **only `dist/`**. No credentials are embedded in public files.

This ZIP does **not** change your DNS, repository settings, GitHub Secrets or live deployment. The owner and repository below follow the existing project configuration: `Hriduan/TechnoGalaxy`. If your actual repository differs, use its owner and settings instead.

## 1. Upload the release
Back up your repository. Put the **contents** of the ZIP's `TechnoGalaxy/` directory at your repository root, not inside an extra nested directory. Include `.github/` and `.env.example`; never commit a real `.env` or API key. Commit and push to `main`.

In **repository Settings → Pages → Build and deployment → Source**, choose **GitHub Actions**. Keep the repository public and use the included standard `ubuntu-latest` runner for this free-only arrangement. Ensure Actions and the `github-pages` environment can deploy.

## 2. Verify ownership first (recommended security step)
In your **GitHub account Settings → Pages → Add a domain**, enter `technogalaxy.tech`. GitHub will supply a unique TXT record. Copy the exact host/value shown into your DNS provider. A typical name is `_github-pages-challenge-Hriduan`, but **use GitHub's actual generated value**, not an invented token. Return to GitHub and click Verify after DNS propagates. Keep that TXT record.

Do not add wildcard `*` DNS records for Pages. Verification protects against other users claiming this domain, but wildcard records create takeover risks.

## 3. Set the repository domain
Open `https://github.com/Hriduan/TechnoGalaxy/settings/pages` and enter **technogalaxy.tech** under **Custom domain**, then Save. Do not enter `http://`, `https://`, a slash, or the repository name. Configure this before pointing DNS at Pages.

This project publishes with a **custom GitHub Actions workflow**. GitHub documents that a CNAME file is ignored/not required for this publishing method; the repository Pages custom-domain setting is still required. Adding a CNAME file alone does not connect the domain.

## 4. Configure DNS at the provider managing your nameservers
Create these records. `@` means the root domain; some dashboards ask for a blank host or `technogalaxy.tech` instead. TTL Auto or 3600 seconds is suitable.

| Type | Name | Value |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | Hriduan.github.io |

The `www` CNAME target must **not** contain `https://`, `/TechnoGalaxy` or a repository path. Replace only conflicting website A/AAAA/ALIAS/CNAME/parking/forwarding records for `@` or `www`. Do not delete unrelated MX, TXT, mail or verification records. If you already have an IPv6 AAAA record pointing to another host, remove the conflicting one or replace it with GitHub's documented IPv6 values. If you use Cloudflare DNS, use **DNS only** initially so GitHub can validate DNS/certificates without proxy complications.

Optional GitHub Pages IPv6 records, if you choose IPv6 support: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` (each AAAA at `@`, alongside the A records).

## 5. Wait, deploy and enable HTTPS
DNS and certificate provisioning may take up to 24 hours. Wait for the Pages DNS check to pass, run/wait for the Actions deployment, then enable **Enforce HTTPS** when available. Do not disable HTTPS to work around a DNS issue.

Test `https://technogalaxy.tech`, `https://www.technogalaxy.tech`, an article, search, mobile navigation, consent settings and `/feed.xml`. With the apex domain selected and both DNS variants configured correctly, GitHub redirects `www` to the apex. This release does not claim the domain is already connected.

Old RSS subscriptions may need the new feed address: `https://technogalaxy.tech/feed.xml`. Browser-local preferences/bookmarks/consent do not automatically migrate from the github.io origin to the new domain. Visitors will be asked for consent again on the new origin.

## 6. Complete non-code setup
See `MANUAL-ACTIVATION-CHECKLIST.md` for free-model Secrets/variables, plan verification, ads/CMP approval and privacy/contact details. No DNS change activates AI publishing or ad accounts automatically.

Official sources checked for this release:
- https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site
- https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages

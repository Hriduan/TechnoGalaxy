# Deployment checklist

## Repository and URL

The supplied workflow uses branch `main` and deploys to GitHub Pages through GitHub Actions. The project URL is `https://hriduan.github.io/TechnoGalaxy/`; it is used for canonical URLs, share links, feed and sitemap entries. If you use a custom domain, change `siteUrl`, add the appropriate DNS/Pages custom-domain setup and a `CNAME` file to the deployment build if needed. The current generator does not claim to configure DNS for you.

Preserve the archive's folders and hidden files. Build sources and deployable root mirrors are both included. `tools/build.py` produces `_site/`; only `_site/` is sent to Pages by the workflow.

## GitHub settings

- Settings → Pages → Source: GitHub Actions.
- Ensure Actions can read the repository, commit intended content changes and deploy Pages under your repository policy.
- If the `github-pages` environment requires deployment approval, retain that approval process; it means a scheduled run may wait rather than deploying unattended.
- Protect account credentials. Add API values to repository **Actions secrets**, never to `.env.example`, JSON, HTML, JavaScript or a public commit.
- Billing/quota/model access belong to the API account. The project cannot grant them.

## First deployment

Push the files to `main` and inspect the workflow result. Initially it should deploy the five launch explainers without spending API credits. Configure the API key/model access before testing a generation run manually. A scheduled run with no key reports `not-configured` and leaves the static launch content intact.

Test `/`, `/articles/`, `/topics/`, a topic, a post, the policy pages, search, saved articles, both themes, RSS and a missing URL. GitHub Pages repository paths are case-sensitive; retain `TechnoGalaxy` exactly in the default URL.

## No destructive sync

The `update` script requires an existing clone, verifies `origin` and `main`, refuses a remote-ahead/divergent history, scans files, builds and performs a normal commit/push. No force flag, tag replacement or plaintext credential helper is used. ZIP creation does not push anything to GitHub.

## Future advertising

This release has placeholders only. Adding real providers requires a new consent/privacy integration and publisher policy review; simply dropping tracking scripts into every page is not the intended activation process. See `docs/ADS.md`.

# Publishing build and crawler-policy repair

## Confirmed blocker

The earlier crawler patch is already present in the supplied source. It intentionally made public redirects crawlable. However, `cloudflare-admin/test/template.test.mjs` still required those redirects to contain `noindex`. Its assertion `assert(redirect.includes('noindex'))` fails against the current generator. The existing workflow runs this test before uploading/deploying the public artifact, so an editorial commit can reach GitHub while the website stays stale.

The attached snapshot's generated `build.json` lists 29 articles. Its current article sources rebuild to 31 articles and 50 canonical routes. This is evidence of stale checked-in public output, not a reason to delete or republish existing articles.

## Repair

- Replace obsolete public-redirect `noindex` expectations with assertions that redirects remain crawlable, name their canonical destination and point directly to an existing article.
- Retain and extend private-desk/preview `noindex` checks. Actual Worker response-header checks distinguish public redirects/News routes from private paths.
- Add the crawler audit to the existing publishing workflow. No validation/security step is disabled or made continue-on-error.
- Separate the unchanged article test fixture from the Miniflare-dependent harness so the actual editorial template test can run independently. Existing harness consumers retain the same `fixture` export.
- Exercise both immediate and scheduled-date article fixtures, including legacy-to-clean-address redirects, template integration, all existing articles and safe public staging.

No production Worker code, accounts, secrets, permissions, scheduling logic, approval rules, migrations, article/draft/image sources, branding, ads or public layout is changed. No database reset, migration, Worker redeployment, generator re-enablement or token rotation is required for this repair.

## Crawling and indexing

The supplied `src/robots.txt` already has the requested open public policy: wildcard, Googlebot, Google-Extended, Bingbot (case-insensitive), GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, Claude-User and anthropic-ai are explicitly allowed. The Google groups have `Allow: /` and no Disallow lines. Other groups disallow only the existing private desk/backend/API/draft/preview namespaces. The final line is `Sitemap: https://technogalaxy.tech/sitemap.xml`; the News sitemap is also advertised.

The unchanged generator copies that source into `dist/robots.txt` and the root public mirror. Rebuilding/deploying—not reapplying the previous crawler installer—is needed to publish it. The source-only repair intentionally does not stage generated HTML, sitemaps, bundles or root robots mirrors: the existing Actions workflow generates and deploys `dist`.

The repaired build has 93 public HTML documents without restrictive crawler meta directives. Its 49 sitemap entries resolve to canonical public documents and include all 31 published articles. Admin pages, authenticated APIs and the inert editor preview deliberately retain authentication, non-cacheable responses and private noindex protections. Do not remove these to make a CI test green.

Allowing crawling does not guarantee search indexing, ranking or AI inclusion/training. Bot-specific policies (such as Google-Extended) are not promises of Google Search indexing. Live CDN/Cloudflare response-header rules require separate account-level inspection if a public URL is still blocked after deployment.

## Recovery after merging

A successful build deploys all article sources already in the branch; do not publish duplicate copies just to refresh the site. In GitHub Settings → Pages, use **GitHub Actions**, matching the supplied upload/deploy workflow. A separate green branch-based `pages-build-deployment` run is not proof that the failed custom build's new artifact was published.

Wait for both the build and deploy jobs to pass. If necessary, use Actions → Build and publish TechnoGalaxy → Run workflow on `main`, leaving generate/diagnose false. This performs a normal rebuild; it does not turn on legacy generation. Then inspect the public robots/sitemap and a newly committed article URL.

If the editor itself reports a permission, invitation, CSRF, GitHub token or schedule-state error, preserve the draft and capture that exact error. This patch fixes the reproduced build blocker; it does not invent a diagnosis for a separate private API error not shown in the supplied screenshot. GitHub Actions runs and the private Worker's scheduled article processor are separate systems; the screenshot alone does not prove a cron fault.

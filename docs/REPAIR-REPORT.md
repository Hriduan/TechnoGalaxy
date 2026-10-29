# TechnoGalaxy source repair — verification report

Baseline: supplied `TechnoGalaxy-main.zip`, archive commit `4f4af95c9a7dd037ee58e5248f5a3e366c5800f5`. This is TechnoGalaxy, **not** the earlier GameVerse project. Historical screenshots are diagnostic reports, not current live observations. No Google or GitHub account/dashboard changes were made.

## A. Summary
Implemented a source-only update preserving the Mint Prism design, all 37 article bundles, images, author/profile information, policies, student content and private editorial source. Production URLs are allowlisted, existing sitemap generation is validated against rendered page eligibility, both sitemaps follow article additions/removals, existing CNAME is copied into the artifact, and stale generated HTML is safely pruned from the root mirror. Added field-specific publishing diagnostics, limited browser hardening, read-only PR validation and accessible staggered reveals/interaction cues. Fixed a real mobile header overflow caused by icon styling overriding the responsive CTA's hidden state.

The local artifact contains **115 HTML documents**, **57 canonical sitemap URLs**, **37 articles** and **56 preserved static redirects**. This is not a claim about Google's indexed-page count. No new content or factual author claims were invented.

## B. Root causes — verified versus unconfirmed
| Finding | Evidence and correction |
|---|---|
| Foreign HTTPS origins could be published | In a disposable baseline copy, `SITE_URL=https://preview.invalid node automation/build.mjs` exited 0 and put that host in the sitemap. Now config/override must match the exact production origin. |
| Sitemap correctness depended on a route registry without rendered eligibility validation | Kept that authoritative registry, but check every candidate's output, self canonical, redirect/noindex state, duplicates, date validity and protocol size limits. Independent XML/HTML audit checks the complete artifact. |
| Domain file omitted from artifact | Baseline root CNAME existed, but `dist/CNAME` did not. Copy the existing domain file after checking it matches the canonical hostname; no new domain was invented. |
| Poor malformed-input diagnosis | A disposable baseline article with `images: null` failed with an unhelpful `TypeError ... flatMap`. Now errors identify `blogposts/<bundle>/article.json`, field and expected shape. This controlled reproduction is NOT proof the historical article had that defect. |
| Removed routes left stale root HTML | `dist/` was rebuilt cleanly but root mirroring only copied files. Prune only previously registered, recognizable generated HTML that is no longer built. Preserve source JSON, imagery and hand-authored/unrecognized files. |
| Narrow-screen header overflow | Browser measured document width 464 at viewport 390. `.tg-icon-link {display:inline-flex!important}` overrode `.feed-button {display:none}`. A scoped responsive override restores intended CTA visibility. Final widths 320, 360, 390, 768, 1024 and 1440 showed no horizontal overflow. |
| Workflow validation gap and checkout ambiguity | There was no PR validation trigger and publishing always checked out moving `main`. New PR job is read-only with no publisher secrets; publishing/deployment is main-only and uses the event SHA. Existing backend gate, free-runner checks and legacy publishing are retained. |
| Historical red editorial runs | **Unconfirmed root cause.** No failed-step logs or historical article revision were supplied. Current snapshot, including the under-skin sensor article, passes local static build/checks. The snapshot's article addition/removal publishing-compatible path passed in isolation. Do not interpret these results as a verified repair of an unknown historic error. |

## C. Files modified
| File | Reason |
|---|---|
| `.github/workflows/publish.yml` | Read-only PR validation, exact-SHA main build, repair audit before artifact deployment; preserve publisher and permissions boundaries. |
| `automation/build.mjs` | Integrate URL/source/sitemap/path safeguards, CNAME, referrer/limited CSP, intentional 404 noindex and stale-page pruning. |
| `automation/site-policy.mjs` (new) | Single production-origin and canonical-route policy, XML escaping. |
| `automation/sitemap.mjs` (new) | Existing generator's rendered-output eligibility and sitemap validation implementation. |
| `automation/validate-source.mjs` (new) | Field-specific article validation and source-symlink rejection. |
| `automation/prune-public.mjs` (new) | Constrained removal of stale generated HTML only. |
| `automation/validate-artifact.py` (new) | Actual XML parsing, eligibility/route/lastmod agreement, normal-HTML discovery paths, origin/domain checks. |
| `automation/test-repair.mjs` (new) | Seven boundary/security/sitemap/motion regression tests. |
| `automation/discover-check.mjs` | Copy new build modules into disposable fixture and test article removal as well as publication. |
| `automation/stage-public.mjs` | Permit the existing CNAME in the verified public-artifact allowlist. |
| `automation/test-crawler-access.mjs` | Document the custom 404's intentional noindex while retaining public-content/private-desk distinctions. |
| `package.json` | Add `test:repair`; no new Node dependencies, package manager or root lockfile. |
| `src/client/motion.js` | Short staggered reveals across cards, topic/author/policy/article sections, using existing pause/reduced-motion system. |
| `src/client/styles.css` | Restrained all-page hover cues, comprehensive motion pause/reduced-motion overrides, responsive header fix. |
| `docs/REPAIR-REPORT.md`, `docs/CODESPACES-UPDATE.md`, `docs/SECURITY-HARDENING.md` (new) | Evidence, installation/review/rollback and honest infrastructure boundaries. |

Generated HTML/assets/manifests were built and tested locally but are **not** bundled as patch payload; Actions regenerates them. Article metadata/images, policy bodies, author data, student source, backend source/lockfile and credentials were not changed.

## D. Google Search Console categories
| Historical category | Investigation and current source result | Remaining validation |
|---|---|---|
| Page with redirect | Generated metadata, sitemap and internal-origin audit consistently use `https://technogalaxy.tech`. HTTP/www alternatives remain excluded from sitemap. Alternative-domain redirects can be correct behavior, not a defect. | Owner must verify live DNS, certificate, HTTPS enforcement and redirect chains. HTML cannot configure them. |
| Excluded by noindex | Old `/blogposts/admin-free-ai-tools-every-student-should-actually-use-70e59f30/` already generates a preserved static redirect canonicalizing to `/blogposts/free-ai-tools-every-student-should-actually-use/`. The destination is indexable and sitemapped. No blanket noindex removal. | Inspect the public destination after deployment. Google may continue listing old historical evidence. |
| Discovered, not indexed | All 16 supplied example paths have generated output. Published articles, contact/editorial/terms/updates and six topic archives have meaningful existing content, canonical metadata and HTML discovery paths. `/topics/` intentionally redirects/canonicalizes to `/articles/`, whose topic section replaces it; preserve that intentional exclusion. | Google decides whether/when to index. Confirm live status/content in URL Inspection; do not force the redirect alias into the sitemap. |
| Crawled, not indexed | All six examples resolve to local generated pages or intentional aliases. Articles retain substantive source-linked content, real dates, NewsArticle/Breadcrumb data, internal links and canonical sitemap entries at their public addresses. Contact query parameters still prefill fields without altering the base `/contact/` canonical; no parameter variants are sitemapped. Browser tested malicious title text remained inert. | Live HTTP/header checks and Google canonical/index selection not available. Do not rewrite sound articles to force indexing. |

Existing unique titles/descriptions, one-H1 structure, article image dimensions and safely escaped valid JSON-LD passed the existing checks. These were not rewritten needlessly. No arbitrary filler or new duplicate articles were generated.

## E. Sitemap changes
The same build reads actual `blogposts/*/article.json`, public slugs and configured pages, renders the site, and feeds its declared public routes through `createSitemap`. It rejects duplicate routes/canonicals and invalid production origins; reads the rendered head; excludes intentional noindex, redirect and 404 pages; requires matching self canonicals and real files. It writes one standard sitemap (well below splitting limits). Article lastmod values come from actual `dateModified`; untracked static-page modification dates are omitted, not invented.

Included: homepage, public articles, topic archives, article archives/pagination, useful updates/student/author and policy/contact pages. Excluded: old `/posts/`/bundle aliases, retired `/topics/` hub, 404, private/admin/preview sources and query variants. Existing News sitemap uses the same real public article set and the existing rolling 48-hour implementation; it is **not** a general index of old articles. Existing Worker runtime News behavior was not replaced or redeployed. No build can know about an unpublished external database record it cannot access.

The next **successful build** updates both sitemap artifacts after source publication/removal. This is automatic build-time generation, not a claim of a new live database connection. `src/robots.txt` already points to both canonical sitemap URLs and permits public content/resources; it was inspected and retained. It does not authenticate private routes. Native/check/SEO/repair audits and actual XML parsing passed. A lifecycle fixture proved article addition/removal updates both XML files and output, with no test article published.

## F. GitHub Actions / publishing
Workflow: `Build and publish TechnoGalaxy`, `.github/workflows/publish.yml`. The historical badge alone does not disclose the failing step. The current production build, isolated publication-compatible addition/removal and dependency-free integration suites pass. New validations run on PRs without deployment credentials; main build keeps existing backend tests and checked deploy dry-run, source/secret checks, native checks and artifact upload/dependent deployment. Critical artifact audit is also run after any enabled legacy generation step.

The private editorial system is an existing separate Worker; source changes here do not require deploying it. No publishing ability, validation failure or database access control was disabled. The exact failed historical input/log is still required to identify any remaining error. Backend `npm ci` was attempted but failed DNS (`ENOTFOUND registry.npmjs.org`), so the complete backend test suite and Wrangler dry-run were **not executed** locally. The remote Actions workflow was **not run/verified**. Repository free-usage attestations and Pages settings remain owner-controlled.

## G. Tests and checks
| Test/check | Status | Actual result / scope |
|---|---|---|
| Baseline `npm test`, `test:seo`, targeted suites | PASS | Current upload already built; not a reproduction of the old red run. |
| Baseline foreign-origin reproduction | PASS (defect reproduced) | Wrong HTTPS host accepted and emitted before repair; now rejected by tests. |
| Baseline malformed `images` reproduction | PASS (defect reproduced) | Unhelpful TypeError reproduced; now field-specific rejection. |
| Final `npm test` | PASS | Production build/check plus seven dependency-free discovery tests and isolated publishing/add/remove integration. |
| Final `npm run test:seo` | PASS | 115 HTML documents, 56 redirects, 37 articles; 57 canonical sitemap URLs. |
| Final `npm run test:repair` | PASS | Seven new tests plus independent XML/HTML/lastmod/canonical/discovery audit. |
| Targeted + author-footer + crawler tests | PASS | 23 tests, including existing public/private Worker routing integration available without backend installation. |
| C++17 compile/native artifact check | PASS | 115 pages and 7,340 local links; output paths contained. |
| Verified-public staging check | PASS | 452 public paths allowed; root/dist synchronized; no git staging. |
| Secret scanner and source diff whitespace | PASS | No recognized secrets/invalid diff whitespace; not a penetration test or complete secret guarantee. |
| Workflow YAML/structural review | PASS | Parsed YAML, read-only/no-publisher-secret PR job, exact SHA and main-only publishing; not GitHub service validation. |
| Local public-runner policy | PASS | Exercised public-policy branch only; no billing/account verification. |
| Browser desktop/mobile | PASS | 20 assertions: overflow, search/menu, theme rendering, pause/reduced motion, inert contact parameters, no-JS content/still decoration, useful 404 and zero JS exceptions. Visually reviewed desktop light, mobile dark, article and footer screenshots. |
| Responsive width matrix | PASS | 320/360/390/768/1024/1440 on homepage, no overflow. |
| Protected content comparison | PASS | No unintended changes in supplied article JSON/images, policy/author/student content or backend source. |
| Backend dependency install | BLOCKED | Attempt failed with npm registry DNS error; no successful install claimed. |
| Complete backend tests / Worker dry-run | NOT RUN | Blocked by unavailable dependency installation. Existing CI gates retained. |
| Actual GitHub-hosted workflow/deployment | NOT RUN | No authorized remote run/settings access. |
| Live HTTP/DNS/WAF/GSC/AdSense | NOT RUN | No external dashboard or live response validation. Generic AdSense help screenshot is not an account-specific diagnosis. |
| Lighthouse/penetration test | NOT RUN | No performance score or invulnerability claim. |

The patch package additionally includes a verified baseline-safe installer and installation evidence. Installation is checked on a disposable fresh baseline before release.

## H. Remaining external actions
1. Run full backend installation/tests/dry-run in Codespaces/CI with registry connectivity; fix any actual reported failure before production approval.
2. Provide first meaningful failed-step log and commit SHA if the historical editorial failure persists; never expose secrets.
3. Confirm genuine private-repository Actions eligibility variables, main protection, Pages Source=GitHub Actions, `TG_PAGES_DEPLOY_ENABLED`, domain, certificate and HTTPS enforcement. Avoid concurrent legacy branch Pages deployment.
4. After successful deployment, check canonical URLs/sitemaps/headers live, then use Search Console live inspection/sitemap submission/validation as appropriate. No indexing count or timing is guaranteed.
5. Apply any edge WAF/rate-limiting/response-header protections through the authorized hosting/security provider after testing legitimate readers and editor flows; source files cannot install a firewall. See security guide.
6. Review the actual AdSense account's notices if applicable. Approval, duplicate-account remediation and Google policies are not controlled by this patch; publisher authorization/consent behavior was preserved.

## I. Final deployment recommendation
**Ready for source review and a pull request, with all available local static checks passing. Not fully release-verified yet.** Require the complete backend test/dry-run and actual remote PR/main deployment checks to pass, confirm Pages settings, and inspect live output before treating this as a production-complete repair. No unresolved local sitemap/build failure remains. The unknown historical editorial failure and external account/configuration decisions are explicitly not disguised as fixed.

Use `CODESPACES-UPDATE.md` for apply, test, staged-source-only push, review, deployment and rollback commands. No reset/force-push/real Worker deployment/database migration is needed.

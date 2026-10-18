<p align="center"><img src="src/client/mark.svg" alt="TechnoGalaxy Prism identity" width="76" height="76"></p>
<h1 align="center">TechnoGalaxy</h1>
<p align="center"><strong>A clearer view of what’s next.</strong><br>Independent context. Visible evidence. Made for curious minds.</p>
<p align="center"><a href="https://technogalaxy.tech">Read the journal ↗</a> · <a href="https://technogalaxy.tech/students/">For students ↗</a> · <a href="docs/EXPERIENCE-UPDATE.md">Current update notes</a></p>

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/visuals/experience-home-dark.png"><img src="docs/visuals/experience-home-light.png" alt="The TechnoGalaxy homepage: a mint editorial identity, a source-linked cover story and generous reading space"></picture>

> **Existing installation? Do not rerun setup.** Apply the separately supplied **Experience Update** ZIP with its guarded mobile installer. It patches reviewed source files on the latest `origin/main`; it does not replace your live articles, category configuration, accounts, invitation, advertising IDs or database. Read [the scope and operator checklist](docs/EXPERIENCE-UPDATE.md) before deployment. Earlier setup guides remain historical references, not instructions to reset a working site.

## A journal, not a dashboard

TechnoGalaxy explains the technology shaping everyday life: artificial intelligence, electrical and electronic engineering, computing, digital security, the web and connected devices. Articles keep their sources visible, distinguish illustration from evidence and use one consistent public reading format.

The repository combines a **static publication** with a **separate restricted editorial service**. Readers do not need an account. Editors use owner-provided access and role-limited controls; the backend handles drafts, scheduled publication and GitHub commits. A successful publish is not the same as a completed GitHub Pages deployment.

### An identity with two moods

| Mint Prism · light | Midnight Lagoon · dark |
| --- | --- |
| Pale mint canvas and deep green text | Blue-green reading surfaces and soft mint accents |
| Airy, editorial spacing | Clear hierarchy without harsh white panels |
| Emerald actions and restrained borders | The same content, navigation and controls |

| Background | Light surface | Dark surface | Reading accent |
| --- | --- | --- | --- |
| `#edf8f2` / `#0b171b` | `#f8fdf9` | `#112329` | Emerald / mint |

### Motion that supports the story

- A softly illuminated homepage introduction, decorative prism ambience and gentle one-time section reveals.
- Restrained card and link feedback rather than distracting background video or an animation framework.
- A visible **Pause motion** control; device reduced-motion preferences take precedence.
- Native cross-document fades where the browser supports view transitions. Ordinary links remain ordinary links; unsupported browsers navigate normally.
- No link interception, replacement router or changes to private editorial navigation.

<table><tr><td width="50%"><img src="docs/visuals/experience-home-mobile.png" alt="TechnoGalaxy homepage on a narrow phone"></td><td width="50%"><img src="docs/visuals/experience-consent-mobile.png" alt="Compact optional-advertising notice with equal acceptance and rejection choices"></td></tr></table>

## The reading experience

**Visible evidence.** Covers, takeaways, sections, inline illustrations, captions, sources, FAQs and related stories share the existing public article template. Text is escaped rather than accepting arbitrary editorial scripts.

**Useful navigation.** Readers can explore topics, search, use local bookmarks, switch reading theme, browse latest stories and subscribe through RSS. There is no public editorial-login link in the journal navigation or footer.

**Consistent media.** Existing image assets and article addresses remain intact. New admin stories use title-based, readable addresses with collision suffixes only when necessary. Legacy internal bundle names are not automatically treated as the preferred public address.

**Predictable ad positions.** Existing placements and publisher configuration are preserved. Permission and provider availability govern whether ads can load; no revenue, fill or ranking is guaranteed.

## For students: useful details before the click

<img src="docs/visuals/experience-offer-details.png" alt="Local student-offer interface preview showing eligibility, dates, claiming guidance and official source links">

*The screenshot is an explicitly labelled local UI preview, not a real advertised benefit.*

The public directory at [`/students/`](https://technogalaxy.tech/students/) loads current published offers from the narrowly scoped public offers API. Search filters the visible directory. Each offer opens a responsive **Details & how to claim** dialog, with:

1. The complete editor-supplied benefit, not just a shortened card excerpt.
2. Eligibility and supported countries/regions.
3. Availability dates, deadlines and the editor’s checked date.
4. A verification checklist covering current terms, possible charges, renewal and cancellation.
5. Separate official claim and terms/evidence links.
6. Close, Escape and back-to-offers controls with keyboard focus returned to the originating card.

The directory does not enroll students, accept their credentials, verify identity or redeem benefits itself. Provider terms and verification control availability. Expired/unpublished offers are filtered by the backend; editors should keep the underlying information current.

## The editorial desk

<img src="docs/visuals/experience-system.svg" alt="TechnoGalaxy publishing architecture from private editorial access to the public journal">

| Capability | Master | Contributor / authorized AI editor |
| --- | --- | --- |
| Manage articles | All managed posts, including supported original-article imports | Own posts |
| Draft, publish and schedule | Yes | Own posts |
| Edit a scheduled draft while retaining its schedule | Yes, within role | Own posts, with revision/concurrency checks |
| Manage student offers | All | Own offers |
| Add a persistent category | Yes | Yes, through the restricted category operation |
| View traffic report | Master only, when configured | No |
| Change site code, ad settings or secrets through the desk | No | No |

### Publication and scheduling

- Editorial confirmations use page-rendered controls that browser automation can inspect, rather than requiring native browser dialogs.
- The publisher still requires valid content, explicit confirmation, ownership, CSRF protection and a current revision.
- Source, section and image rows can be added per article within the backend’s reviewed safety limits. The public format does not change with the row count.
- Scheduled times are interpreted in **Asia/Dhaka (UTC+06:00)**. The Worker checks approximately once per minute; GitHub deployment adds time.
- Scheduled edits advance the scheduled revision atomically while retaining the selected publication time.
- The Experience Update converts old `admin-…-xxxxxxxx` public addresses to readable title-based addresses when those queued articles are actually published. Internal IDs, source bundles and ownership remain stable; existing legacy-address redirects use the existing build mechanism. A deliberately selected custom public address is respected.
- An AI agent’s own safety or approval rules remain independent. Website changes cannot override another service’s policies.

### Traffic, honestly labelled

If an owner connects the optional read-only Cloudflare Analytics integration, only master can view available daily aggregates. **Visitor-days are not lifetime unique people**: adding daily unique estimates counts repeat visitors across days. Missing data stays missing. This update adds no public-reader tracking script.

## Privacy choices are a feature, not a promise of immunity

The first notice is compact. **Accept optional ads**, **Reject Optional** and **Details & choices** have clear, accessible controls. Details explain storage, independent provider choices, withdrawal, website terms and external-service boundaries.

| Item | Behavior |
| --- | --- |
| Optional provider switches | Off unless a valid prior choice allows them |
| Opening/closing details or reading | Does not grant advertising permission |
| Google | Local permission allows paused initialization; a real, usable CMP result is required before eligible ad requests resume |
| Adsterra | Separate local permission; never inherited from a Google choice |
| GPC / Do Not Track | Optional advertising remains blocked by this implementation |
| Withdrawal | Available through **Cookie & ad choices** in the footer; initialized third-party code may require a reload |
| Local choice | Versioned, browser-specific and valid for up to 180 days; not a server-side consent audit log |
| Terms | Linked and explained separately, not bundled advertising consent |

The custom panel is **not a certified CMP** and does not synthesize TCF strings. Provider approval, regional requirements, ad behavior, age restrictions and operator responsibilities still apply. The privacy notice explicitly identifies missing verified operator/contact information rather than inventing it. Complete the [operator checklist](docs/EXPERIENCE-UPDATE.md#operator-checklist) and obtain appropriate legal review.

## Repository map

```text
src/
  config.json           Site, category and existing ad configuration
  pages.json            Informational pages; privacy object updated here
  students.html         Public offers directory shell
  client/               Theme, reading UI, consent, motion, offers
blogposts/<bundle>/     Article JSON + source media (preserved)
automation/
  build.mjs             Static journal + legacy-address redirects
  check.mjs             Public article/template/link validation
  stage-public.mjs      Allow-listed, root/dist-matched public staging
cloudflare-admin/
  src/                  Private Worker, auth, publication and admin UI
  migrations/           Existing D1 schema migrations
  test/                 Ownership, security, scheduling and template tests
docs/                   Operations, caveats and visual documentation
dist/                   Generated public deployment output
```

The legacy automated content generator remains present but paused. This update does not re-enable its schedule, configure new AI providers or change its generation policy. Its source and historical guides are retained.

## Validate before deployment

Use Node 22.15+ for the editorial tests. From a working checkout:

```bash
cd cloudflare-admin
npm ci
npm test
```

The template test builds an isolated temporary public website, checks it and runs **public staging validation**, including the student page. It does not stage generated files in your checkout.

For a deliberate local public build from the repository root:

```bash
node automation/build.mjs
node automation/check.mjs
node automation/stage-public.mjs --check-only
```

The last command validates without staging. A normal build writes generated public output into the checkout; never use `git add .` to bundle it into an unrelated patch.

### The student-page deployment regression

The earlier build generated `students/index.html` correctly, but `automation/stage-public.mjs` did not include `students` in its public-directory allow-list. This release adds that directory only. Tests also verify that backend/source paths, traversal paths, article JSON and mismatched root/dist copies remain rejected. Public staging is not replaced with an unrestricted `git add`.

### Current update boundaries

The delivered patch changes reviewed presentation, privacy, student-details, URL-publication and test/documentation sources. It does **not** replace live `blogposts`, `src/config.json`, database rows, credentials, secrets, workflows, ad IDs, media or account roles. The installer merges only the privacy object of `src/pages.json` into the latest main branch, preserving other informational-page edits.

Deployment still has two parts: **GitHub public-site build/deployment** and **Cloudflare Worker deployment**. Neither happens merely by downloading a ZIP. See the supplied phone-first guide for exact commands, checkpoint URLs and safe stopping conditions.

## Earlier guides

- [Admin operation](ADMIN-START-HERE.md)
- [Existing routing/invitation setup](ROUTING-FIX-START-HERE.md)
- [Mobile full-release procedure](MOBILE-START-HERE.md) — historical full install, not the narrow current patch
- [Advertising delivery notes](docs/AD-DELIVERY-FIX.md)
- [Advertising coverage notes](docs/AD-COVERAGE-UPDATE.md)
- [Private repository setup](docs/PRIVATE-REPOSITORY-SETUP.md)

Historical statements about fixed image/source counts, automatic-generator schedules or older permission screens may describe older releases. Current source, restricted security tests and the latest narrow-update guide take precedence. No guide should be used to reset a working production database or rotate credentials unnecessarily.

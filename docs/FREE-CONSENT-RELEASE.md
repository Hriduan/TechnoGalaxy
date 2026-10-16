> **Advertising update:** See [current delivery guide](AD-DELIVERY-FIX.md). It supersedes older claims below about disabled AdSense, manual-unit requirements, a global CMP-ID gate or an Adsterra sandbox wrapper. Publishing/private-runner instructions are unchanged.

# Free-Only & Consent — current release

The full 25-article Mint Prism website is preserved, with these upgrades:
- Paid publisher APIs replaced by fixed-origin, allowlisted free-tier adapters for Gemini, Groq and Cloudflare, plus an original local illustrated-summary fallback.
- Shared provider quota reservations, bounded minute pacing, persistent daily counters, provider circuit breakers, expiring owner free-plan confirmation, add-only free-policy promotion and no automatic billing upgrades.
- Permitted RSS discovery, source corroboration, 1,500+ body-word minimum, originality/natural-voice checks, all-image vision review and maximum three daily posts remain required. Zero posts is safer than exceeding available free capacity or weakening standards.
- Public-repository standard-runner GitHub Actions integration creates and uploads validated content; real keys, verified nonbillable accounts and enablement are still required. No live API generation/deployment was performed during preparation.
- Stylish first-visit cookie/ad choices with highlighted acceptance, clear rejection, granular AdSense/Adsterra options, expiry, GPC/DNT handling and footer withdrawal. Optional ad loading is blocked until both local permission and the strict real certified-CMP gate pass. No live provider IDs/CMP were supplied.
- Expanded privacy notice plus a website terms page, with honest disclosure of operator/contact and commercial-launch work still outstanding.

Read `docs/FREE-ONLY-SETUP.md` for providers, free-plan boundaries, secrets and quotas. Read `docs/CONSENT-AND-ADS.md` for the real-consent/ad configuration and the unverified Adsterra sandbox-delivery limitation. These supersede earlier paid-API and placeholder-only activation notes.

Full source, editable artwork, generated public pages, isolated publisher, workflow, tests and setup instructions are included. Copy the contents of `TechnoGalaxy/` into the repository root including hidden files, then deploy only `dist/`. Never publish a real `.env`, AI key or source-workflow directory. No part of this ZIP is a guarantee of permanent free service, daily publication, legal certification or advertising earnings.

## Final validation
57 unit tests and 1,225 browser checks passed, with 69 HTML pages and 3,249 local links validated. All 25 article JSON files are byte-for-byte identical to the previous release. No live AI/ad-provider requests or deployment were performed. See `FREE-RELEASE-QA.json` and the separate browser QA reports.

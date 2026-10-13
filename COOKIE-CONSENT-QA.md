> **Earlier release:** advertising consent behavior below is superseded by [ADSENSE-AND-COOKIE-UPDATE.md](ADSENSE-AND-COOKIE-UPDATE.md).

# Cookie request validation

- 64 cookie-banner checks passed at 320, 390, 768 and 1440px, including fully visible actions, no old in-page block, accept/reject/settings, closing preferences without granting permission, old-v1 re-prompt, and playable games without consent.
- 61 clean-route/mock-ad/privacy checks passed, including independent Google initialization, Adsterra opt-in, refusal/withdrawal, expiry, corrupted records, save-code separation and mixed-provider fallback.
- 59 existing website UI checks passed, including discovery, search, settings, saves, mobile navigation and game controls.
- Build/link and clean-directory-route checks passed.
- Visually inspected the desktop banner, 390px and 320px mobile banners, the in-flow game request and the cookie/privacy dialog. The refined small-screen layout keeps buttons and the privacy link visible; only long information copy can scroll when necessary.

The previous .gv-consent-notice block is no longer generated or styled. Cookie decisions use gameverse-cookie-consent-v2 and do not authorize Google's separate consent framework.

These are local checks. No live deployment, account changes or real ad-fill certification was performed.

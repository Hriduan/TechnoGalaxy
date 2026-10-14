> **Advertising update:** See [current delivery guide](AD-DELIVERY-FIX.md). It supersedes older claims below about disabled AdSense, manual-unit requirements, a global CMP-ID gate or an Adsterra sandbox wrapper. Publishing/private-runner instructions are unchanged.

# Adsterra supplied tags + Midnight Lagoon — current release

The user-supplied 300×250 banner is configured at a mid-article location and at page-close. At most one initialization of that key is permitted on a page; narrow containers skip it, and resize can make it eligible without duplicate refresh. It is only created after the current mandatory local/real-CMP consent gates pass. No real CMP/vendor ID was invented; live ads therefore remain blocked in the supplied unconfigured consent environment.

The native container tag has an adapter but is paused pending confirmed layout and actual sandbox delivery. The direct link and unidentified /14/ script remain inactive to preserve the established no-popup/no-unexpected-navigation reader experience. Empty HTTP 200 script responses during static inspection do not prove behavior or live ad availability. See `ADSTERRA-SUPPLIED-TAGS.md` for exact tag status.

Dark mode now uses midnight-teal backgrounds, subtly differentiated reading surfaces and mint highlights, with restrained ambient color and readable contrast. Light mode and all 25 article JSON files are unchanged. Consent actions remain Accept / Reject Optional / Preferences / Save Choices.

68 unit tests, 1,296 browser checks, 69 HTML pages and 3,249 local links passed. Frame/URL/consent/withdrawal/resize/unique-unit tests use local fixtures and intercepted external requests; they are not actual creative delivery, CMP certification or advertising approval. No live AI authentication/generation or deployment was performed.

AI publication requires real keys plus current free-plan flags/quotas; this package never contains the user's private keys. `API-KEYS-AND-STATUS.md` includes official creation URLs and GitHub setup steps. A linked custom domain is independent of AI credentials and ad consent.

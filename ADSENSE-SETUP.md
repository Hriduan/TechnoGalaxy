# Current AdSense setup

Read **DUAL-ADS-UPDATE.md** for the current implementation and live-publisher checklist. It supersedes earlier independent-Google-bootstrap and Adsterra-only cookie behavior.

- Publisher: `ca-pub-1892650351429755`.
- The standard async Google tag loads once on content routes **after** the site's joint AdSense + Adsterra Accept cookies choice.
- Google's required certified CMP/privacy choices remain additional and authoritative; the site's popup does not fabricate them.
- Auto ads requires an approved site and enabled dashboard settings. No manual numeric ad-unit IDs were supplied; the reserved manual boxes use Adsterra unless real Google unit IDs are configured.
- Keep Auto ads in-page and conservative. Disable overlay formats and exclude gameplay/privacy/recovery/error routes in the dashboard.
- Popunders are prohibited on an AdSense site and remain disabled. The supplied Social Bar is recorded but disabled to protect visitors.
- Account approval, current provider codes, inventory and actual live behavior require publisher verification. Local QA uses mocks and never clicks paid ads.

Privacy policy: `https://game-verse.live/privacy/`
ads.txt: `https://game-verse.live/ads.txt`

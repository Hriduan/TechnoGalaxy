# Current AdSense setup

Read CLEAN-URLS-ADS-SETUP.md for the current architecture, deployment, privacy settings and Adsterra permissions. Earlier releases required an external callback before initializing the Google tag; that circular bootstrap is no longer used in this version.

1. Deploy all archive contents and wait for GitHub Pages to finish.
2. In AdSense Sites, verify game-verse.live is Ready. A published privacy message is not site approval.
3. Keep Auto ads ON for game-verse.live. No manual slot IDs are required for Auto ads.
4. Change the privacy-policy URL to https://game-verse.live/privacy/ and save/publish.
5. Review refusal choices, regional messages and privacy requirements in your account.
6. Add/maintain page exclusions for clean privacy/utility routes and all gameplay routes; do not enable popunders or intrusive gameplay overlays.
7. Use an incognito session without an ad blocker and with the site's optional-ad-disable preference off. Never click your own ads.

The standard Google tag is initialized on content pages so Google's published consent message can operate. Google manages its own consent and advertising requests. Adsterra still requires a separate explicit permission in this site's privacy settings.

Existing banner/native identifiers are preserved. If provider requests are made but no ads fill, check account approval, serving limits, policy notices, blockers and the latest vendor Get code. Code cannot force approval or inventory.

Publisher: ca-pub-1892650351429755
Privacy policy: https://game-verse.live/privacy/
ads.txt: https://game-verse.live/ads.txt

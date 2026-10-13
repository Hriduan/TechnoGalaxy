# Current AdSense setup

Use **ADSENSE-AND-COOKIE-UPDATE.md** for this release's consent behavior and deployment checklist.

Publisher: `ca-pub-1892650351429755`
Privacy policy: `https://game-verse.live/privacy/`
Ads.txt: `https://game-verse.live/ads.txt`

The site's existing Accept cookies button now permits AdSense and Adsterra together. Google's additional certified regional consent remains necessary where applicable. Before acceptance, both providers are blocked. This change intentionally re-prompts visitors with older Adsterra-only records.

Manual Google placement IDs still need to be supplied by the publisher in `ad-providers.json`, including the new `site-inline` placement. Auto ads remain account-managed; use low ad load, disable overlays and exclude gameplay/utility pages, or disable Auto ads in the dashboard and use manual units for predictable spacing. Site approval, inventory and CMP compliance cannot be forced by website code.

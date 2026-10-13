> **Current release:** Read `DUAL-ADS-UPDATE.md`. Its joint v3 AdSense + Adsterra consent and placement behavior supersedes older ad/consent descriptions below.

# AdSense and cookie-button update

The existing advertising loader inserts the supplied AdSense code into the document head once on eligible content pages:

```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1892650351429755" crossorigin="anonymous"></script>
```

Do not paste a second copy into the pages. Auto ads are enabled in ad-providers.json. Device-level ad disabling, offline behavior and gameplay/privacy-page protections remain intact. This does not guarantee ad inventory or account approval.

Accept cookies now uses the site lime accent. Reject optional remains visible, with the same dimensions and minimum touch-target height. The settings dialog uses the same styling. Consent behavior is unchanged; Google choices remain separate from Adsterra permission.

Deploy every file at the repository root. Test in an incognito window because existing saved cookie choices remain valid.

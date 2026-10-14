# AdSense header snippet

The shared layout now includes the owner's supplied AdSense library snippet inside every generated page's `<head>`, including article, archive, policy, redirect and 404 pages:

```html
<template id="tg-adsense-head-script" data-consent-required="adsense">
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1892650351429755" crossorigin="anonymous"></script>
</template>
```

The script is **intentionally inert inside a template**. It is not an unconditional live script. This preserves the owner's existing requirement that optional advertising not contact Google before local opt-in and the required real CMP checks. The existing loader clones the matching prepared script into `document.head` only when an enabled, approved display unit is eligible and those gates pass. It retains `async`, `crossorigin="anonymous"` and once-per-page script deduplication. A header snippet does not itself initialize a display unit.

AdSense remains disabled until actual approved unit IDs, intentional placement assignments and real CMP configuration are supplied. The owner has not supplied unit IDs; no Auto ads or unrestricted overlay behavior is enabled. This is not proof of Google site approval or crawler verification. Use the existing root ads.txt authorization and the account's actual verification workflow; an inert template should not be represented as an actively loaded verification script.

Future Node builds include the template automatically. The public checker requires it in all generated headers. Browser fixtures test the prepared script path using intercepted scripts and test-only CMP data; no real Google ads or tracking are loaded in testing. The template is excluded from active DOM script queries until the existing loader creates its live copy after consent. Reject/withdrawal and browser privacy signals retain their previous protections.

No live repo push, deployment, actual CMP certification or AdSense ad delivery was performed while preparing this update. After merging/deploying, inspect the page source and verify the real account/CMP state before claiming ads are active.

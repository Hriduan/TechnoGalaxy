# Advertising placeholders

No live advertising scripts or tracker requests are included. Home/archive pages have a reserved banner; article pages include a reserved sidebar box and a banner outside the reading column. The footer lets readers hide/show these placeholders. Dimensions are reserved for a stable layout.

The placeholder placement function is in `tools/build.py`; shared styling is in `assets/css/styles.css`. `site.config.json` can disable placeholders with `ads.enabled=false`. `ads.networkScripts` is deliberately empty and is not an executable live-ad adapter.

When publisher snippets become available, add a tested provider loader that only runs under appropriate permission, update the privacy policy and add a compliant consent interface. Google-certified CMP requirements may apply. Keep privacy/contact/policy pages clean and avoid overlays that obstruct reading. Do not enable Adsterra popunders on an AdSense site.

Never fabricate AdSense manual slot IDs. An AdSense client script alone does not guarantee approval, fill, consent compliance or income. Provider behavior and inventory require deployed publisher verification.

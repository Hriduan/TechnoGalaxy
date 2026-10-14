# AdSense seller authorization

The owner supplied this ads.txt record:

```text
google.com, pub-1892650351429755, DIRECT, f08c47fec0942fa0
```

The plain-text record belongs at the root URL **https://technogalaxy.tech/ads.txt**. `google.com` is a field value, not a hyperlink; no protocol, HTML markup or final sentence period belongs in that field/record. Publisher IDs are public identifiers, not AI API secrets.

## Included in this update

- Owner-maintained source: `src/ads.txt`.
- Build-generated, byte-identical public copies: `ads.txt` and `dist/ads.txt`.
- `automation/public-files.json` and the trusted staging allowlist include the generated file, so future publishing/builds keep it in the repository and deployment artifact.
- AdSense client ID: `ca-pub-1892650351429755` in `src/config.json`.
- Build/check validation requires the Google authorization record to match that publisher ID.
- Existing private/public generator support and Adsterra behavior are preserved.

This authorization line **does not display ads, create an ad unit, approve an account/site, verify account ownership by itself in every setup, or install a CMP**. AdSense stays disabled: no real ad-unit IDs have been provided and the real certified consent setup is still unconfigured. No arbitrary slot IDs, consent strings or certification flags have been invented, and no tracking script was added for verification.

## After uploading

1. Merge the updated files (including `.github/`), preserving current quota counters and newer posts. Run the build/check and push normally; deploy the updated `dist/` artifact.
2. Open https://technogalaxy.tech/ads.txt and confirm the exact plain-text record is publicly available. This file can be public while the source repository remains private. The archive builder did not deploy it to your domain.
3. In AdSense, confirm the correct site/domain, account/site approval and ads.txt status. Google must recrawl the file; no instant recognition or approval is promised.
4. Provide the approved display ad-unit code/IDs and complete the real consent/CMP setup before activation. The existing adapter needs placement → ad-unit ID mappings and intentional network assignment; the publisher ID is not a slot ID. Do not enable an unrestricted Auto ads script to work around these gates.
5. If other networks supply seller records, preserve/add their actual approved lines in `src/ads.txt`; do not guess Adsterra seller IDs. Rebuild after edits. The current file contains only the record supplied here.

Official guidance: https://support.google.com/adsense/answer/12171612?hl=en

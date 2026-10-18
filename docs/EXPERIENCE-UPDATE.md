# Experience Update · scope and operator checklist

## What changes

- Homepage prism ambience, controlled reveal/hover effects, a motion pause preference and reduced-motion support.
- Progressive native page fades; unsupported browsers retain standard navigation.
- Responsive student-offer details with official links, close/back/Escape controls and full existing offer fields. No schema or extra offer fields required.
- Compact first consent notice, detailed provider/terms/storage choices, equal first-layer acceptance/rejection styling and a material-notice version change.
- Expanded privacy notice and visual README.
- `students/` in the public-file staging allow-list; forbidden paths remain forbidden.
- Queued legacy article publication selects a readable URL without cancelling the schedule; existing custom public addresses remain respected.

## What does not change

Existing articles/media, custom categories, ad IDs/units, configuration, workflows, permanent editor IDs, account roles, password/invitation secrets and migrations are not replaced. No old scheduled row is cancelled or bulk-rewritten. The new URL selection occurs when an eligible legacy article is published. Previously published legacy articles are not bulk-renamed by this update; use the existing address-change tool deliberately if needed.

## Deployment model

Use the ZIP’s guarded phone-first installer from the previous prepared editorial-feature checkout. It fetches latest main, verifies reviewed source hashes, prepares a new detached worktree and stages only the patch. It merges only the privacy object in `src/pages.json`, preserving other informational-page changes. Your real D1 UUID is copied locally only when main still has its placeholder. It is not staged by this patch.

Run the admin tests in the prepared checkout, commit only the staged patch and push normally to main. Check GitHub Actions before deploying the Worker. No new migration is required; the preceding editorial-features migration must already exist in your production database. Never rerun setup/repair/invite or use a force push to apply this patch.

## Operator checklist

This is a technical improvement and an implementation-specific draft notice, **not legal advice or a guarantee against claims**.

1. Supply the real responsible operator/controller name, a usable privacy contact and applicable postal/representative details. The existing contact page says the channel is unavailable. The expanded notice honestly discloses this gap; it does not cure it.
2. Determine audience, applicable jurisdictions, age restrictions, legal bases, retention and international-transfer arrangements. Document actual provider contracts and disclosures.
3. Configure/publish any required Google-certified CMP through the real provider workflow. This custom panel is not certified. See [Google’s CMP requirements](https://support.google.com/adsense/answer/13554116?hl=en). Certification itself does not establish complete legal compliance.
4. Verify actual Adsterra tags, partners and regional consent requirements; a single local provider switch is not asserted to meet every vendor-disclosure obligation.
5. Keep rejection as clear as acceptance. See the [ICO’s cookie-consent enforcement example](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2024/09/action-taken-against-sky-betting-and-gaming-for-using-cookies-without-consent).
6. Review the live privacy page and full website terms with an appropriately qualified adviser. Terms are not bundled with optional advertising consent, nor a waiver of privacy rights.
7. Verify no ad requests before a valid choice, separate Google/Adsterra permissions, withdrawal behavior and private-browser behavior on the actual deployed site. Local simulated tests cannot certify third-party ad serving or legal compliance.
8. Maintain student-offer eligibility, deadlines, costs and evidence links. Never collect student passwords or identity documents through editorial content.

## Testing boundary

Automated backend tests use isolated D1 and mocked GitHub. Browser ad tests fulfill/block external requests; no real ads are served or clicked. Screenshots are local previews. Static staging validation checks the actual allow-list and synchronized output. These checks do not verify your live provider approval, billing, secrets, DNS, legal requirements or production deployment.

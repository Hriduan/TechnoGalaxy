# UTC and verified free student offers

Focused follow-up to the approval/admin-control release. Prepared locally, not deployed.

## International time means UTC

The current article editor, schedule lists, approval review dates, student-offer editor and public offer availability/deadline displays use UTC (UTC+00:00), regardless of the device timezone. The site/editorial timezone and legacy generator defaults are UTC; automatic content generation remains disabled. Date-only verification dates remain dates.

Existing article schedules and offer availability windows retain their stored epoch values. There is no timestamp migration and no six-hour shift to existing publication instants. Example: 20:15 Bangladesh time is 14:15 UTC on the same date. Historical source timestamps may retain their original explicit offsets; they still identify the same instant. Editorial daily boundaries now use UTC midnight.

Refresh all open editor tabs after deployment before entering new times. Tell automated admins to enter UTC. Do not recreate or cancel existing schedules to convert them.

## Explicit free classification

The offer editor includes a Free offer checkbox. Check it only for a verified no-cost student benefit, after checking the official provider terms, eligibility, duration and renewal conditions. Paid discounts, free trials and limited credit allowances are not automatically classified as free.

Published offers with the explicit boolean isFree=true receive a highlighted Free badge on their card and details view, in both themes. Unchecked and legacy offers have no Free badge. Existing free offers require an editor to verify, check the box and publish the update. Saving a private draft does not change the public badge. The badge is an editorial classification, not an independent guarantee from the provider.

The flag uses existing offer JSON storage, so no database migration is required. Authentication, invitation gate, ownership, approval workflow, rights confirmation, schedules, expiry, offer links, article URLs, public article format and advertising behavior are unchanged.

## Scope and deployment

The package changes 14 named source/test/documentation files. Three JSON files receive targeted semantic changes: only src/config.json timezone, src/editorial-policy.json schedule.timezone and the current editorial page's daily-boundary wording. Other values, including custom categories, are preserved. All other source changes require a reviewed before/after hash. Unknown source revisions stop safely.

Push the prepared source commit to main, wait for the public workflow, then deploy the existing Cloudflare Worker using its existing D1 binding. No setup, repair, invitation rotation, account provisioning or SQL migration is part of this update. Never replace secrets or primary account configuration. Use the mobile guide included with the ZIP.

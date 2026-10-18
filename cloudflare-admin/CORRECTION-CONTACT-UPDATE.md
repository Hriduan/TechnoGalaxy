# Owner-managed correction contacts

This update adds a public correction-email directory at `/api/correction-contact`, and an authenticated owner-only editor at Admin control → Correction contact emails.

- Initial published mailbox: `rdxsiam717@gmail.com`, seeded once by migration 0005.
- Use one email per box. Add more creates another input and each box has its own Remove button. Edit or remove up to 20 standard email addresses, then save. The first remaining box is the default selection.
- These addresses are public editorial contacts, not login usernames, credentials or mailbox accounts. Publishing an address requires the owner's authority; this does not verify mailbox ownership or deliverability.
- Empty list disables correction-email composition. It does not restore defaults. Migration replay does not undo owner edits.
- The public page reads the list without cookies and without caching. No rebuild is needed after saving contacts. The list is rechecked before composing, so removed addresses are not reused by an old open page.
- The article correction link passes its canonical URL and title to the contact page. Input is bounded; recipients come only from the current owner-managed list.
- The visitor reviews and sends the prepared draft in their own mail app. The website does not collect correction submissions, send email, grant mailbox access, guarantee a response or confirm delivery. No mail provider credentials are required.
- The owner API requires invitation, authenticated master role, same-origin POST, CSRF, explicit confirmation, bounded JSON and current revision. Stale writes fail with 409. Editors and approval admins have no access to contact settings. Public responses contain only emails and revision.
- Existing publishing permissions, schedules, account secrets, offer rules, ads and newsletter links are unchanged.

## Deployment
Apply the provided source patch, test public build and backend suite, inspect the staged files and commit. Then run `node scripts/deploy-correction-contact.mjs` from `cloudflare-admin` before pushing the public update. The helper confirms the existing account/Worker/database, makes a private remote D1 backup under the user's home folder, applies migrations and deploys the Worker with the additional public contact routes. It never creates or deletes databases or rotates invitations/accounts/secrets. It uses a temporary configuration for a missing local database ID, leaving the tracked configuration unchanged.

Do not use first-install setup, repair, accounts, invite or reset commands for this update. Do not commit SQL database backups or temporary deployment configs. See the ZIP's INSTALL.md for complete mobile Codespaces commands and verification steps.

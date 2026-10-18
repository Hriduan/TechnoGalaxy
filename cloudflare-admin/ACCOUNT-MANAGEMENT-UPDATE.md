# Owner-only account management

This incremental update adds Accounts & access inside the existing owner's **Admin control** page. It does not change the public website, existing invitation, bootstrap credentials, correction mailboxes, approval setting, articles or student offers during installation.

## Owner workflow

1. Sign in through the existing private invitation using the owner account.
2. Open **Admin control → Accounts & access**.
3. Choose **+ Add admin**, or **Edit** beside an existing identity.
4. Set username, public author/display name, role, sign-in status and granted permissions. New accounts require a 12–256 character password and matching confirmation; leaving the password blank on an existing account keeps it unchanged.
5. Save and confirm the ordinary on-page confirmation. Changes take effect immediately in the admin backend; they do not require a GitHub commit per account.
6. Share account credentials privately. Every new admin still needs the existing private invitation; account creation does not bypass it.

Usernames use 3–60 letters, numbers, dots, underscores or hyphens. Display names use 2–100 characters. Passwords are never listed or recoverable; the owner can set a replacement. There is no automated invitation email or password-reset email service. Do not put passwords in GitHub, screenshots or public posts.

## Roles and permissions

The owner retains all existing master abilities plus exclusive account management. Admins cannot become owners through this screen. Owner removal, disabling, demotion and permission reduction are blocked. Changing the owner's own username, display name or password also requires the current owner password and signs the owner out after saving; sign back in using the updated details.

An **Admin** can be granted these independent permissions:

- Create and edit own articles.
- Publish own articles.
- Schedule and cancel own article schedules (scheduling also needs publish permission).
- Remove own articles.
- Manage own student offers, including creating, editing, publishing and removing them.
- Add permanent categories.

An **Approval admin** can additionally receive **Review Muse submissions**. Approval publication needs publish permission, and approving a schedule also needs schedule permission. Review access remains limited to the existing Muse approval workflow; it is not general access to every other admin's drafts. The approval toggle remains owner-only and otherwise behaves as before. Muse's approval identity follows its permanent ID even if the owner renames the account.

Permissions do not grant website-code editing, secrets, traffic reports, owner controls or original-article imports to non-owners. Own article listing/reading remains available to an enabled account even if editing is disabled. A publish-enabled but edit-disabled account may publish an unchanged saved draft, not save new content. Existing login and ownership checks remain server-enforced, not merely hidden in the interface.

## Disabling, removing and scheduling

- Uncheck **Account may sign in** to disable an admin reversibly. Re-enable it by editing the same identity.
- **Remove** permanently retires the identity in this interface. It keeps an internal tombstone and reserves the username; it does not delete published articles, offers or their history. Prefer disabling when you might restore access.
- Account edits revoke the affected account's sessions. Other accounts are not signed out.
- Access reductions, disabling, removal or role changes hold affected queued article publications for explicit owner review. Their original schedule times remain recorded, but they do not automatically resume when access is restored. The owner must inspect and explicitly reschedule or publish them.
- Losing student-offer management also holds that admin's future offers. Existing currently published offers are not automatically removed. The owner may manage retained content explicitly.
- A publication already in progress blocks an account write with a safe conflict. Wait, reload and retry rather than bypassing this guard.
- Concurrent/stale account edits are rejected. Reload and review the current account list before retrying.

The directory shows active, disabled and removed status plus granted permissions. A disabled/removed account cannot use displayed grants. Recent account activity shows the latest 50 credential-free action records. Maximum: 50 permanent identities including removed ones; this is a safety bound, not unlimited account creation. Archival beyond it requires a reviewed operator plan.

## Storage and installation

Apply migration `0006_account_management.sql` to the existing D1 database before deploying the updated Worker. It adds an account registry and audit table without seeding, resetting or replacing existing users. Untouched users still use existing Worker-secret definitions; accounts edited or added here use private D1 overrides with stable IDs and salted password hashes. Do not use older account-replacement/setup scripts as a second management system after making UI changes. They are not designed to reconcile the overrides.

Run `node scripts/deploy-account-management.mjs` from `cloudflare-admin` after reviewing and testing the source. It checks the existing installation and required secret names, exports a private database backup outside the repository, applies pending migrations, and deploys the Worker. It never creates another database, changes bootstrap passwords or rotates the invitation. Existing public correction routes and all earlier migrations must already be installed.

Keep backups private: D1 contains sensitive editorial and account data. Losing access requires a reviewed operator recovery procedure; do not reset the database or run setup/repair blindly. In particular, deploying an older Worker that ignores the account registry can revive secret-defined access that was disabled here. Prefer a reviewed forward fix; any rollback must preserve account revocations and the database state.

## Scope

Only the ten files listed in the delivery manifest belong to this update: admin source, migration, tests, deployment helper and this document. No public generator, public CSS, article bundle, workflow, tracked Wrangler configuration, account secret or invitation is changed by the patch. The helper necessarily deploys the updated admin Worker and adds the database migration. Account changes happen only when the owner explicitly saves them.

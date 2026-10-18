# Owner controls, editorial approvals and refined motion

## Roles and scope

| Login | Role | Capabilities |
| --- | --- | --- |
| `omor_mainmin` | Owner (existing `master` role) | All existing article/offer management, original imports and traffic; new account-capability directory, approval switch and Muse review inbox. |
| `mizan_fawmin` | Approval admin (`reviewer`) | All existing contributor abilities for **their own** articles/offers and adding categories; additionally review submitted Muse articles, approve publication/scheduling or request changes. |
| `muser_fawmin` | Muse admin (existing `editor` role) | Existing own-content management. Article publication/scheduling is held for review only while the owner enables approval. |

The canonical new login is **mizan_fawmin**, not the alternate spellings in the request. Existing permanent account IDs must not be replaced. Other configured contributors retain their current scope. The directory reports capabilities, not passwords, hashes, salts or invitation keys.

The approval admin cannot browse never-submitted Muse drafts, edit/delete another author's articles, import original site posts, see traffic, alter owner controls or access website source/settings. They can preview submitted Muse revisions through the inbox, without acquiring general access to those posts. No admin receives GitHub/Cloudflare credentials in the browser. Offers/categories are intentionally **outside this article approval workflow**, retaining their existing restrictions.

## Owner controls

Open the existing private invitation link, sign in as owner, then use **Admin control**. The authenticated route is `/muser_faw/admin-control`; it is not linked from the public website. **Approval starts OFF**, stored in the existing D1 database; later deployments do not reset it. Only the owner can switch it.

When ON, Muse publication requests (including updates to an already published article) and schedule requests go to **Approval inbox**, at `/muser_faw/reviews`, for the owner or Mizan. The requested revision, images, sections, sources, FAQ and action/time are shown. Reviewers must check accuracy/rights and confirm an ordinary in-page action. Request changes requires a note. The author retains ownership and byline.

A stale review cannot approve changed content or a different action/time: decisions are bound to the saved version, unique submission token and current approval-policy revision. Author edits invalidate a prior approval. Scheduled edits keep the original time and return the changed revision for fresh review. Approvals do not bypass existing content validation, rights confirmation, invitation/login, CSRF, role checks or GitHub path restrictions.

Turning ON holds existing Muse schedules at their original times until approved. An unapproved scheduled article does not publish when that time arrives. A schedule must still be at least one minute in the future when approved; if it has become too late, the author must cancel/resubmit with a new future time or explicitly request publication now. Approval does not silently backdate or publish missed schedules. Already completed publication is not undone by the switch. A running Muse publication/review blocks switch changes until its lease is released.

Turning OFF restores normal Muse publish/schedule access, but **does not automatically publish held submissions**. The author explicitly resubmits a publication/schedule action; an explicit confirmed save of a held scheduled draft can reactivate its retained schedule when approval is OFF. Review actions are inactive while OFF. No email/push notifications are added; reviewers use Refresh submissions. The inbox shows up to 200 pending entries; owner activity displays the latest 50 stored audit events.

## Account provisioning

`node scripts/approval-account.mjs` runs from `cloudflare-admin` and prompts privately twice for the new password. It stores only a salted PBKDF2 hash in the separate Cloudflare secret `APPROVAL_ADMIN_JSON`. It does not replace `ADMIN_USERS_JSON`, existing account IDs, sessions, passwords or invitation configuration. Running it again changes the approval account's password and invalidates that account's prior sessions. Do not run the old `accounts`, `setup`, `repair` or `invite` commands for this update.

Because a password was shared in chat, a fresh unique password is recommended. No production password is distributed in the update or documentation. Share credentials and the existing invitation link privately. Knowing a username/password alone still does not bypass the invitation gate.

## Motion changes

A thin, reversible scroll-progress accent is added to public pages without an existing article reading indicator. It advances downward and reverses upward. One-time, restrained section reveals complement the current visual design. Existing article reading progress is not duplicated. A Pause motion control is available in the footer across pages; the homepage control remains. The setting persists locally and respects the device's reduced-motion preference. Print views hide decorative motion. Effects use passive scroll events and at most one pending animation frame; they do not hijack scroll, intercept navigation, load trackers or obscure base content. Admin controls receive subtle, reduced-motion-aware button feedback, not distracting workflow animations.

## Deployment requirements

This release is **prepared code, not an already-created live account**. Apply additive D1 migration `0004_approvals.sql` to the existing database before deploying the Worker. Preserve the real database UUID locally, then deploy and provision the separate reviewer secret. The GitHub push alone does not deploy Cloudflare. No new database, token, invitation rotation or GitHub workflow change is required. See the supplied mobile guide for exact commands and verification.

No existing articles, images, URLs, template/ad-slot positions, offers, categories, original generator, credentials, primary accounts or workflow configuration are included as replacement payloads. Public generated pages are rebuilt through the existing pipeline. With approval OFF, ordinary publishing remains available. Stronger review checks intentionally change Muse publication/scheduling only when enabled.

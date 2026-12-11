# Admin panel checklist

- [x] Make admin role selection consistent at sign-in and token refresh. When an account has both `admin` and `user`, issue its session token with `admin` so the Admin panel and backend agree. Verify that accounts with only `user` still get `user` sessions and cannot call admin endpoints.
- [x] Add a backend audit service for privileged admin actions. Record the authenticated admin ID, action, timestamp, outcome, and target ID when applicable. Persist entries in the existing database and call the service from admin endpoints as those actions become available.

## Users management

- [x] Add an Admin → Users list with search by name, email, or account ID and filters for role, verification, and account status. Show the date and time of signup and last successful sign-in. Update a single timestamp on successful sign-in, including automatic sign-in at registration, and show **Unknown** for accounts without a recorded value.
- [x] Add a read-only account details view with role, account status and when the current status began, email verification, active sessions, and settings relevant to support. Keep name, email, any future username, personal details, and preferences user-managed. Enforce those editing limits in the API.
- [x] Let admins invite users by email. Give the invitation a single-use expiring link and show pending, accepted, and expired states. The invitee confirms their email, chooses a password, and completes their profile.
- [x] Let admins send a password reset link, resend a verification email, and sign the user out of all devices. Reuse the existing email templates and auth flows where applicable. Send a single-use expiring link for password recovery, and revoke existing sessions after a successful reset. Email verification remains a step the user completes.
- [x] Let admins suspend, restore, and initiate permanent deletion. Require a reason for suspension and deletion, and a separate confirmation for permanent deletion. Suspension blocks sign-in and revokes active sessions. Email the user when suspended, with the reason and a support contact, and when access is restored. Reuse the existing email template design for new notices.
- [x] Show admin action history with the actor, action, timestamp, outcome, and reason where applicable. Include invites, recovery and verification emails, session revocation, suspension, restoration, and deletion. Remove identifying references and free text tied to a permanently deleted user.

## Settings & Privacy → Account

- [x] Require a one-time code sent to the account email before self-service deactivation or permanent deletion. Name the requested action in the email and on the confirmation screen. Bind the code to that account and action, expire it after a short time, accept it once, and limit resend and verification attempts. Reuse the existing email design and verification infrastructure where applicable. Apply the action only after the user enters the code and confirms.
- [x] Add reversible self-service deactivation. Confirm the request, revoke sessions, and retain account data indefinitely while the account is deactivated. When the user returns, authenticate them and offer two explicit choices: reactivate the account or permanently delete it. Restore normal access only after reactivation. Account suspension continues to block access until an admin restores it.
- [x] Add self-service permanent deletion with recent authentication and an explicit final confirmation. Before requesting the email code, tell the user what they will permanently lose: their profile and settings, Explorer file records, folders, and Trash, and Suhuf workspaces. Explain that their Muminbook records are permanently removed and that file copies hosted elsewhere remain subject to those services. Repeat the irreversible-loss warning beside the final **Permanently delete account** button. Make this flow available from account settings and from the account screen shown to returning users with deactivated accounts. Block further access once deletion starts. Use the same deletion service for explicit user and admin requests.
- [x] Give users a clear chance to download their Explorer files, Suhuf pages, and other owned data before confirming permanent deletion. Point them to existing download options where available, and explain how to access them if the account is deactivated. Defer a full account export if existing downloads cover what users need to save.
- [x] Inventory and remove the user's data across Muminbook, Explorer, Suhuf, and Family Tree. Remove profile and settings, owned workspaces and file records (including Trash), sessions, tokens, invitations, and identifying admin audit entries from the live database. Explorer files can point to external hosts and Family Tree is a shared catalog. Retry interrupted deletions and report the request separately from cleanup completion.

## Profile

- [x] Name the navigation entry **Profile** and open it in read-only mode. Put an **Edit** button on the page that switches to edit mode, with **Save** and **Cancel** controls to return to the read-only view.
- [x] Add a **Download your data** button in the read-only Profile view, with the description “Save a copy of your Explorer files, Suhuf pages, and other data you own.” Open a section listing the available downloads. From the deletion flow, link users to the same download options before final confirmation.

### Account security

- [x] Let users add an optional backup email after registration. Verify the backup address before it can be used. After primary email verification, remind users to add one and explain that a verified backup email is required for Muminbook recovery if they lose access to the primary inbox. Users can continue using Muminbook without a backup email.
- [x] Show an exclamation icon and **Security attention needed** label to the right of **Profile** when the primary email is unverified or the backup email is missing or unverified. On the page, show the matching status and action beside each field: verify the primary email, add a backup email, or verify the backup email. Offer resending verification where applicable. Clear the indicator once both addresses are verified.
- [x] Add an **I can’t access my email** flow. Send a fresh, short-lived, single-use code to the previously verified backup address. After it is confirmed, let the user verify a new primary email, revoke existing sessions, and notify the old primary address. After recovery, use the regular email confirmation flow for deactivation and deletion. Keep this user-managed. If no backup address was verified, guide the user to recover the original inbox through their email provider.

## User notices and policies

- [x] Use a shared Muminbook email layout with the site wordmark, brand colors, and plain-text versions for invitations, password resets, verification, one-time codes, and account notices.
- [x] Capture development emails in a [local Mailpit inbox](../SETUP.md#local-email-with-mailpit) to review the rendered emails and test their links and codes.
- [x] Review user impact for every admin change. Update the applicable policy, in-product notice, or account email in the same change when it affects users.
- [x] Replace the public Terms, Privacy Policy, and Cookies placeholders. Explain prohibited content and enforcement in the Terms and Acceptable Use Policy. Explain administrator access to stored content, including unshared content, actual review practices, admin audit records, retention, and deletion timing in the Privacy Policy. Describe cookies and browser storage after checking the live deployment.
- [x] Link the policies from signup and Settings & Privacy. At signup, show a short plain-language notice about administrator access. Keep policy wording aligned with the features in use.
- [x] Explain each account action where the user takes it. Show that deactivation has no expiration, how to reactivate or permanently delete a deactivated account, and what permanent deletion removes and when. Send suspension and restoration emails using the existing email design. Include a support contact and a way to ask for a review of a suspension.

## Deployment follow-up

- [ ] Verify the production backup and mail provider retention settings and rehearse the isolated restore procedure in the [deployment guide](../DEPLOYMENT.md#account-deletion-and-backup-restores).
- [ ] When content review is enabled, show a short notice before users first create or upload content covered by the rules.

- [x] Once the user-facing page name and route are confirmed, update [AGENTS.md](../../AGENTS.md) with the page location and the requirement to review every admin change for user impact and update the relevant notices in the same change.

# Wasl design

Wasl is Muminbook's window app for instant calls between approved members. Launch with voice on Render Free and keep camera video and screen sharing available for a later rollout through configuration.

The logo uses the Arabic wordmark **وصل** by itself. Use **Wasl** for the English app name in navigation, accessible labels, and Admin. Use English for controls and messages, and display the app name without a subtitle. Register Wasl's own icon and window appearance through the shared shell, following the [Sada integration](../../../packages/frontend/src/app/hooks/useWindowApps.ts).

## Access and approval

1. A verified member opens Wasl and sees a **Request calling access** form. Ask for a short message and tell the member that submitting the form sends their name, verified email address, and message to an admin for review.
2. **Send request to admin** explicitly authorizes the submission. Save one pending request per account and email an admin a link to the request in Admin. Keep the saved request available if email delivery fails. The member sees **Request pending** and can check the decision in Wasl.
3. An admin reviews the request and approves or declines it. Admin can include a reason, reopen a declined request, and revoke access. Notify the member of approval or decline by email. Reuse [Muminbook's email layout](../../../packages/backend/src/features/auth/emailTemplates.ts) and the existing delivery transport.
4. Require a verified account and current approval to open the calling workspace, start or receive a call, or join a group. Check eligibility on the server before invitations and before issuing any room token. On revocation, remove the affected person from an active call and let eligible participants continue.

Keep the request queue and access decisions in Admin. Record approval, decline, and revocation in the existing admin audit trail. Put product limits in [Admin Config](../../../packages/admin/src/config/AdminConfigPage.tsx).

## Calls and contacts

- Find contacts by entering an email address. Require an accepted contact relationship before ringing a person, and avoid revealing the registration or approval status of unrelated email addresses. Respect blocking for direct calls and group invitations.
- Let the caller select one or several contacts and ring them together. Allow the host to invite more people during the call or ring again after a missed invitation. Expire invitations and bound repeated rings. An answer on one device dismisses that user's ring on other devices.
- Give the host **Invite people** and **End for everyone**. If the host leaves, transfer those controls to the participant who has been connected the longest. When the host ends the call for everyone, dismiss pending rings and close the media room.
- Keep private call history for 90 days by default. Members can see outgoing, answered, and missed calls, call back an individual, block a caller, and clear their own history. Keep only the records needed for the calling workflow. Leave chat, scheduled meetings, recordings, and transcripts outside the launch scope.
- Keep an active call in a compact window when the member navigates elsewhere in Muminbook. Start it at the bottom right and let the member drag it within the viewport. Provide mute, hang up, and return to the full call. Give the mini-window keyboard access and make it usable on touch screens. Use browser-level floating controls where supported.

## Limits and time zones

| Setting                       | Render Free pilot default                                            |
| ----------------------------- | -------------------------------------------------------------------- |
| Maximum participants per call | 5, including the host                                                |
| Maximum duration per call     | 45 minutes from the first two connected participants                 |
| Daily allowance per account   | 40 minutes of connected time across devices and calls                |
| Days available                | Monday through Friday in each member's local time zone               |
| Call history retention        | 90 days                                                              |
| Monthly usage warning         | 4,000 participant-minutes                                            |
| LiveKit Cloud Build allowance | 5,000 participant-minutes and 50 GB of downstream transfer per month |

Reset the daily allowance at midnight in the member's account time zone, initially taken from their device. Check weekday and time eligibility for each member at the point of ringing and joining. A member already on a call when their local weekend begins can finish within the unused portion of their weekday allowance. Notify members before their time runs out. When an individual reaches their limit, disconnect that member and let eligible participants continue. When the room reaches its limit, end the call for everyone.

Use server-side accounting for connected time. Ringing time is outside the daily allowance. Store call and invitation state durably so a backend restart, reconnect, or answer on a second device cannot grant extra time or seats. Apply ordinary configuration changes to new calls. Honor approval revocations during active calls.

The monthly allowance is shared across the pilot. Five members each using 40 minutes on 23 weekdays consume 4,600 participant-minutes. Track both meters, alert Admin near the limits, and keep enough capacity for admitted calls before accepting new ones. When calling is temporarily unavailable, explain that in Wasl. LiveKit Cloud Build applies a hard cap and declines new requests when its allowance runs out. [LiveKit quotas](https://docs.livekit.io/deploy/admin/quotas-and-limits/)

## Ownership and media

- Keep Wasl's browser code, icon, styles, and UI Studio contribution in its app workspace. Keep its access, contact, invitation, history, and call logic in the app's server workspace. The frontend host registers its route and window appearance. The backend host mounts its authenticated router and supplies account and admin services.
- Keep one active call session per signed-in client above the window route so moving between Wasl, Suhuf, and other Muminbook pages preserves the connection. Keep the session view and the compact controls tied to the same state.
- Use [LiveKit's browser and native SDKs](https://docs.livekit.io/transport/) for media and its [Node server SDK](https://docs.livekit.io/reference/server-sdk-js/) for room management and tokens. Keep account IDs and room IDs opaque in LiveKit. Keep approval, contacts, invitation delivery, history, and quotas in Muminbook. Issue short-lived room-scoped tokens for eligible participants and validate provider events before applying them.
- Use server-side deployment flags to set the permitted media capabilities. Admin can turn on capabilities allowed by the deployment. On Render Free, publish microphone tracks only and leave camera and screen sharing controls unavailable. Enforce this in LiveKit permissions. Camera should start off when video is enabled. Screen sharing requires a deliberate action through the platform's capture picker. [LiveKit media permissions](https://docs.livekit.io/frontends/reference/tokens-grants/) · [Screen sharing](https://docs.livekit.io/transport/media/screenshare/)
- Use Web Push and the browser's notification controls for desktop alerts where supported. Expect normal Render Free startup delays for new calls and joins. Use native Android incoming and ongoing call controls. Keep native iPhone validation for a later phase, including incoming calls from the lock screen and calls that continue in the background. [Render Free limits](https://render.com/docs/free) · [Android calling](https://developer.android.com/develop/connectivity/telecom/voip-app/telecom) · [Apple VoIP notifications](https://developer.apple.com/documentation/PushKit/responding-to-voip-notifications-from-pushkit)

## Rollout and verification

1. Run the approved voice pilot on the existing Render service and LiveKit Cloud Build. The Render service handles Muminbook requests and LiveKit transports audio. Review actual participant-minutes and downstream transfer before expanding access.
2. When moving to Hostinger, test self-hosted LiveKit on the monthly KVM 1 VPS as the starting option. Keep Atlas as the database and check CPU, bandwidth, and call quality while the API also handles normal traffic. Configure trusted TLS, reachable media ports, and TURN for networks that need a relay. Set the active LiveKit endpoint in the server deployment configuration. [LiveKit virtual machines](https://docs.livekit.io/transport/self-hosting/vm/) · [Media ports](https://docs.livekit.io/transport/self-hosting/ports-firewall/)
3. Enable camera and screen sharing through configuration after testing concurrent calls and platform capture. Keep schedule, daily allowance, room limits, and availability independently configurable.

Cover approval and revocation, duplicate requests, failed email delivery, blocked contacts, simultaneous answers, stale invitations, host handoff, and ending a room for everyone. Exercise the weekday and midnight boundaries across time zones, reconnects, provider limits, and server restarts. Test mini-window layout, keyboard controls, and audio persistence across desktop and mobile navigation. Verify Android lock-screen and ongoing-call behavior on a device. Track iPhone device verification separately.

When the feature ships, update the relevant user notice or privacy copy for access requests, call history retention, and media handling. Check access-request and decision emails in [Mailpit](../../SETUP.md#local-email-with-mailpit).

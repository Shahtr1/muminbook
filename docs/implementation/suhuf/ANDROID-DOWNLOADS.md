# Android Suhuf Downloads

Status: agreed design. Implementation is on hold while Sada is completed.

## Workspace

Every Android installation creates one permanent Suhuf window named **Downloads**. Open it from Suhuf or from the Android offline entry points. Use the existing Suhuf icon. The window works whether the phone is online or offline and whether someone is signed in or using the app as a guest.

The window has one reader pane with book tabs. Omit split controls, workspace creation and deletion, Connections, history, and the personal file sidebar. The reader’s left rail has the surah list and bookmarks. The right rail keeps text size and passage navigation and omits the pointer, comment, and highlight tools. Show ayah playback only when online.

Use the same sign-in entry as Sada. Show it to guests and hide it when signed in. Keep theme and window controls on the right. If someone uses the window close or delete control, minimize Downloads and say “Downloads stays available. Window minimized.”

## Library

Keep the existing Library book tap and workspace chooser. The chooser continues to open books in regular Suhuf and has no Downloads action or destination.

Use the shared `ResponsiveActionBar` on book cards with up to two visible actions. Place **Favourite** and, on Android, **Download** first. Put additional actions in the overflow menu. The Download action uses Sada’s download icon, circular progress, and green tick. A tick means the complete edition is available to read on the phone.

Place **Downloads** immediately after **Favourites**, before book search, on Android. Favourites filters to books saved by the signed-in account. Persist favourites per account on the server, independently of downloads. Downloads filters to complete local book copies and offers a delete action for removable copies. For the built-in Arabic Quran, show it as available and omit delete. Keep failed and partial downloads out of this filter and provide retry from the book card.

## Books and reading state

- Bundle the existing IndoPak Arabic Quran with the APK. It must open on first launch without internet or a session. The bundled copy cannot be deleted.
- Support downloading Library books by complete edition. Personal files are outside this flow. Any catalog book that has no readable edition today needs a supported full edition and reader before its download action can work.
- Require sign-in to start a new download. Guests can read books already on the phone. A downloaded edition stays readable if the catalog is unavailable or a newer edition is published. Offer an explicit update and keep the current copy until the replacement is complete.
- Persist the library, tabs, active tab, reading positions, bookmarks, and applicable reader settings in Android’s local database. There is one state per installation. Guests and signed-in users see and edit the same state, and the latest change wins in either direction across sign-in and sign-out. Regular Suhuf and the web keep their existing account workspaces.
- Allow as many downloaded books and open book tabs as the device can hold. Keep one tab per edition. Opening an edition already in the workspace selects its tab. Reopening a closed tab goes to its last saved position. Closing a tab keeps the book, bookmarks, and settings. When no tabs are open, offer **Open Quran** and, when online, **Browse Library**.
- Deleting a download removes its local copy, closes its tab, and clears all of that edition’s local data, including bookmarks, position, and reader settings. Confirm that scope before removal. An account’s saved Favourite stays in place.

## Implementation and verification

Preserve stable book, edition, and passage identities. Save the exact supplied text and keep its paging order. Validate a complete edition before making it available offline. Readers should continue working through interrupted downloads, low storage, retries, and app restarts. Use the existing reader, shared loader and error states, and Library action controls where they fit the Android design.

Verify with **Muminbook Local** on a connected Android phone. Cover first launch in airplane mode, download completion and retry, reopening a saved edition at its reading position, bookmarks across sign-in and sign-out, minimizing the permanent window, deleting a downloaded edition and its state, and the bundled Quran’s protection. Check that favourites stay with the account and the regular Library chooser still opens regular Suhuf workspaces.

# Suhuf implementation plan

Suhuf is an Islamic studies workspace where you can read books side by side, compare editions, follow references, and connect your own notes to passages. The first releases build on the existing Suhuf screen in Muminbook. A standalone Suhuf app is the eventual second consumer of the same workspace code.

- [Workspace design](WORKSPACE.md) covers panes, linked book tabs, sidebars, notes, and feature boundaries.
- [Books and admin](BOOKS-AND-ADMIN.md) covers book structure, passage identity, imports, and editorial references.
- [Explorer implementation plan](../explorer/README.md) covers file and book browsing, browser test improvements, and the reusable Explorer package.

## Where the code stands today

The workspace already has a split view and saves layout settings. Its bottom panel has placeholder tabs and sample rows. The List tab renders the Quran division list, while Comments and Highlights are placeholder components. Suhuf mounts Monaco in plain-text mode. The reader registers the Uthmani Quran and Sahih International translation, and Sahih al-Bukhari is already in the backend catalog seed. The existing admin navigation has no Books section. [Split view](../../../packages/frontend/src/features/suhuf/components/workspace/WorkspaceSplitView.tsx) · [Bottom panel](../../../packages/frontend/src/features/suhuf/components/workspace/BottomPanelWithHeader.tsx) · [Reading sidebar](../../../packages/frontend/src/features/suhuf/components/sidebar/ReadingSidebarPanel.tsx) · [Reader](../../../packages/frontend/src/features/reading/components/ReadingViewPanel.tsx) · [Catalog seed](../../../packages/backend/src/features/reading/seed/readingsApi.ts) · [Admin navigation](../../../packages/frontend/src/features/admin/adminData.ts)

## Delivery order

Each phase should work through the existing app before the next one starts.

### 1. Untangle Quran navigation

- [ ] Change the Quran division list to receive its data, current selection, and selection callback from its caller. Move the Suhuf workspace updates into the workspace integration. Give Explorer a small Reading entry point for the book data or UI it already uses.
- [ ] Verify that picking a surah or juz still opens it in the intended pane and restores the same selection when the workspace reopens. Verify that the list can render and report a selection without a Suhuf provider.

### 2. Add linked bottom book tabs

- [ ] Replace the sample bottom tabs with a book picker and a reader per tab. Support adding, switching, and closing tabs. Persist the tab order, active tab, and follow setting along with the existing workspace layout.
- [ ] Emit an ayah selection from either upper pane. Start with the Uthmani and Sahih International sources and reuse the existing Quran ayah identity.
- [ ] Verify that selecting Quran 2:255 from either upper pane shows the same ayah in each matching bottom tab. Opening an existing workspace with no saved bottom tabs should still work. Changing tabs should keep all open books in the workspace.

### 3. Open Explorer files and link notes

- [ ] Give Explorer an open-item callback and have Suhuf open the selected file in a pane. Wire the file's saved content to Monaco and verify that edits survive reopening.
- [ ] Add **Link to passage** for a Monaco selection. Show linked references in the editor and let a selected link drive the bottom readers. Make the same link discoverable from the book passage.
- [ ] Verify the full loop with Quran 2:255. Link a sentence in a note, reopen the workspace, select the sentence, and follow the link back from the Quran. Edit text near the link and verify that it still points to the intended note text or visibly needs repair.

### 4. Implement shared annotations and reader actions

- [ ] Implement the shared Comments and Highlights tabs against the open book and selected passage. Add a common right-hand toolbar that shows the actions available for the open source.
- [ ] Verify that two panes can show separate annotations for their open sources and that a saved annotation opens the intended passage. Verify that book-specific actions appear only where they are available.

### 5. Add Bukhari and the admin import workflow

- [ ] Define the import format and use one Bukhari edition to prove the book, chapter, and hadith model. Add **Admin → Books** for importing, validating, previewing, and publishing a source.
- [ ] Let admins add or edit a sourced cross-reference for a specific ayah or hadith. Use the same import path for tafsir and additional editions as their material becomes available.
- [ ] Verify that Bukhari opens from Explorer, its List tab shows books and chapters, and its bottom tab shows a published connection when a matching passage is selected. Verify that a tab can show when it has no connection, and that an invalid import leaves the published source available.

### 6. Prove the standalone app and extract workspaces

- [ ] Build a standalone Suhuf entry point using the same book, file, and selection interfaces as Muminbook. Keep routing, sign-in, and storage wiring in the host app.
- [ ] Extract private `@muminbook/suhuf` once both entry points can use the workspace. Extract `@muminbook/explorer` when both apps can use its browsing and open-item interface. Keep Quran definitions in `shared` until shared Quran logic warrants its own package.
- [ ] Verify that both apps can open a book or file and restore a workspace through the public interfaces. Check the existing web and Capacitor builds after changing workspace dependencies.

**First pull request** covers phase 1. Keep it focused on the Quran division list and the imports its callers need. The linked tabs and note workflow follow in separate changes.

## Other package candidates

Keep app-specific auth, account, admin, Family Tree, and UI in the current workspaces. The Android prayer reminder bridge and its native scheduling, playback, and widget code could become a private Capacitor plugin if another app needs them. That is separate work from Suhuf. The workspace split organizes code dependencies. Startup performance and APK size can be measured independently if either becomes a target.

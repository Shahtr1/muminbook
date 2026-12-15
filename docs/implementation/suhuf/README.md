# Suhuf implementation plan

Suhuf is an Islamic studies workspace for reading, writing free-form notes, following sources, and developing work that can be taught, reviewed, or published. Users can start with a book or a file. They can turn words in a file into a link that opens the destination at a specific place in the read-only bottom panel. It builds on the existing Suhuf screen in Muminbook. A standalone Suhuf app can eventually use the same workspace code.

- [Workspace design](WORKSPACE.md) covers the study workflow, the files users keep, tool priorities, and feature boundaries.
- [Database and connection flows](DATA-AND-FLOWS.md) covers the collections, saved references, reader flows, and cleanup.
- [Books and admin](BOOKS-AND-ADMIN.md) covers book structure, passage identity, imports, and editorial references.
- [Reader pagination performance](READER-PAGINATION-PERFORMANCE.md) covers prefetching, batch size, and measurement on slow connections.
- [Recitation and scroll performance](RECITATION-SCROLL-PERFORMANCE.md) traces playback updates through the workspace and describes how to isolate them.
- [Explorer implementation plan](../explorer/README.md) covers file and book browsing, browser test improvements, and the reusable Explorer package.

## Where the code stands today

The workspace already opens Library books and Explorer files, renders Quran divisions, and saves pane layouts and reading positions. The reader serves the Quran Foundation Arabic edition and Sahih International. The catalog includes a Sahih al-Bukhari entry. Suhuf uses Monaco for text files. Search, Comments, Highlights, and the Debug, Terminal, and Code tabs still have placeholder surfaces. [Split view](../../../packages/suhuf/src/components/workspace/WorkspaceSplitView.tsx) · [File sidebar](../../../packages/suhuf/src/components/sidebar/PersonalFilesSidebar.tsx) · [Bottom panel](../../../packages/suhuf/src/components/workspace/BottomPanelWithHeader.tsx) · [Catalog seed](../../../packages/backend/src/features/books/seed/booksCatalog.ts)

## Delivery order

Each phase should work through the existing app before the next one starts.

### 1. Write a private note and link its words

- [ ] Let users create, write, and reopen a free-form private note from My Files. Evaluate a simple rich-text editor and structured document format with Arabic and English text.
- [ ] Add links to selected words. Let the user select from an open source or pick any accessible book or file. Keep the note in one work pane and open the chosen source in the other so the user can inspect it before confirming a destination.
- [ ] Verify that choosing a source keeps the note and draft in place. Verify that following the saved link opens the destination below, that the link can be found from either end, and that it survives moving the file or can be repaired after an edit.

### 2. Follow links in the read-only bottom panel

- [ ] Replace the sample bottom tabs with tabs for books and files. Start with one or two books, and persist the user's ability to close, restore, or add more sources. Show connections to the selected passage and follow inline links in the corresponding destination tab.
- [ ] Reuse the paginated, virtualized Quran reader below. Jump to the linked ayah or division and keep the surrounding Quran scrollable. Give file links a read-only document view that can jump to a saved location and support long documents.
- [ ] Verify a link into the middle of a closed book opens at the right ayah. Scroll before and after it, then follow a file connection and open the note at its saved location. Preserve both work panes, enforce file permissions, and verify the same loop with stacked panes on mobile.

### 3. Add sourced tafsir and hadith connections

- [ ] Import a tafsir edition with reliable references to individual ayat or ranges. Use one Bukhari edition to prove navigation by book, chapter, and hadith.
- [ ] Add **Admin → Books** for validating, previewing, and publishing sources. Require a citation for editorial connections. Keep the current published material available after a failed import.
- [ ] Verify that Suhuf distinguishes a tafsir entry covering a range from a cited hadith connection, and that the reader can open either result in its original source.

### 4. Prepare lessons and cited drafts

- [ ] Let readers highlight text and attach a private comment to the selected words or passage. Verify that reopening a book restores the mark and that selecting it shows the comment at the intended location.
- [ ] Search personal notes and published sources with clear result labels and file access checks. Let a user assemble a lesson or manuscript from notes, quotations, and source links.
- [ ] Add copyable citations, source review, and a portable export. Verify that exported citations identify the correct source edition and passage so someone else can check them.

### 5. Reuse the workspaces in the standalone app

- [ ] Build a standalone Suhuf entry point using the same book, file, and selection interfaces as Muminbook. Keep routing, sign-in, and storage wiring in the host app.
- [ ] Reuse the existing Suhuf and Explorer packages through their public interfaces. Keep shared Quran definitions in `@muminbook/core`.
- [ ] Verify that both apps can open a book or file and restore a workspace through the public interfaces. Check the existing web and Capacitor builds after changing workspace dependencies.

## Other package candidates

Keep app-specific auth, account, admin, Family Tree, and UI in the current workspaces. The Android prayer reminder bridge and its native scheduling, playback, and widget code could become a private Capacitor plugin if another app needs them. That is separate work from Suhuf. The workspace split organizes code dependencies. Startup performance and APK size can be measured independently if either becomes a target.

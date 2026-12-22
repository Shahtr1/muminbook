# Suhuf study workspace

Native Documents, English book integration, and window/file ownership are implemented. The Phase 2 Connections reader foundation merged into `develop` in [PR #128](https://github.com/Shahtr1/muminbook/pull/128). The first citation workflow saves a book reference in an open Document and shows the saved Document from the cited passage. Suhuf uses Saheeh International as its sole translation and Ibn Kathir — Abridged as its tafsir.

### Current handoff - Phase 4 annotations (2026-12-22)

Work continues on `feature/suhuf-phase4-annotations`, created from latest `develop` at `7bcdfa04`. The `plist` audit exception from the preceding branch was cherry-picked as `47e41427`. Keep Phase 4 work and any earlier-phase regressions on this branch. Do not commit to `develop` directly.

Phase 3 grouped Connections and the first Phase 4 history sidebar are merged into `develop`. This branch adds private book highlights and comments. The arrow is the default tool and opens the passage actions and Connections. The dedicated Highlight tool saves selected words immediately after selection completes in one standard yellow color. The Comment tool opens a small Suhuf popover with a text area and save action. Their cursors indicate the selected tool. V for Select, S for Comment, and Shift+H for Highlight appear in tooltips. Comments use an orange mark and comment icon at the top-left corner of selected text. Both comments and highlights show a red delete cross in a compact translucent toolbar, with separate mobile tap targets. The controls are anchored to the virtualized reading line so they scroll with the text, including non-Quran books. The left sidebar separately lists Highlights and Comments across books with virtualized rows and cursor pagination. The desktop reader sidebar is wider with larger division rows; mobile retains its compact division layout. Annotation controls and the division list use consistent Suhuf styling, and annotation range rendering observes only the book text. Opening a row verifies the saved edition and exact wording, then jumps within an already-open book like Surah navigation or opens the source in Connections. Source mismatches require review instead of silently relocating the annotation.

The server verifies the selected wording at the supplied text offset in the current edition. This identifies repeated wording, including selections that wrap across lines or come from HTML commentary. Older clients that omit the offset still need a unique match. Annotation saves and deletes appear immediately and roll back on failure. The sidebar searches passage references, selected words, and comments across saved pages and marks matching text in yellow. The owner-scoped API offers paginated list, update, and delete endpoints. Account export includes annotations; account deletion removes only that account's annotations. Focused server tests cover ownership, paging, changed/unavailable sources, invalid input, repeated wording, update, and delete. Focused browser coverage exercises save, reload, jump, shortcuts, comment validation, markers, and the sidebar on desktop/mobile and light/dark modes. CI owns the full suites. Android version remains `3.1`/code `5`, already queued above published `3.0`/code `4`.

Still pending in Phase 4: reference repair UI, annotation editing UI, annotations on Documents if product scope calls for them, and a physical Android WebView lifecycle check. Current annotation list status compares stored and current editions; opening a row also verifies the exact saved wording and offset. If an edition changes, the annotation remains private and visible as needing review. Phase 5 release verification and Phase 6 Example Study workspace follow Phase 4.

### Earlier handoff - Phase 3 and history

The preceding Phase 3 handoff used `feature/suhuf-phase3-connections`, rebased onto `develop` at `e7938c46`. The notes below record that earlier implementation state; use the current handoff above for branch and remaining-work decisions.

**What is already implemented:** Phase 2 is merged into `develop`. Readers can save book citations from a passage into a Document, link selected Document text to an ayah, book passage, Document, or web address, and insert quotations that preserve their original wording and source identity. Saved book citations and Document links reopen their destinations in Connections and expose backlinks. Quotation comparison identifies edited wording and can restore the original. The book destination chooser uses the opposite work pane without creating a saved tab, even at the tab limit; interruption guards preserve the draft and reader state. Selecting a passage in a work-pane book offers other explicitly mapped Quran Foundation sources. Normal book readers in both work panes and Connections use the Quran content background; link destination controls use the opposite frame background.

**Phase 3 implementation on this branch:** The passage popover verifies related book passages before listing them. Books and citing Documents remain separated under Books and Files; results show names and match counts without source text previews. Document backlinks include each distinct citing block, grouped by Document with a match count. Search by title keeps the full group count. Selecting a Document opens its first match in Connections. The Connections header provides `1 of N`, previous, next, and close controls. Match jumps update the selected target and saved reading position without moving the work panes; close leaves the reader at its current position. The existing five-tab replacement flow carries match navigation through confirmation. Lookup remains owner-scoped and excludes Trash. Older Documents whose lookup index stored only one block are read from their saved content so their other matches appear before the next edit. Results are bounded to 200 matches and disclose truncation. Connections readers omit the duplicate View sources and Links controls; work-pane passage selection and file Links remain available. UI Studio uses the production grouped-result pattern.

**Verification and next agent:** Focused Explorer service and Suhuf popover tests cover repeated blocks, legacy indexes, unrelated targets, search across categories, and missing related book passages. Desktop and mobile browser checks cover grouped Document matches and header navigation; the existing tab-limit and empty-selection workflows passed focused checks. Formatting and the affected type checks are run locally, while repository-wide suites remain with CI under AGENTS.md. Review CI results and fix any regressions on this branch. The physical Android WebView interruption/Back/Forward lifecycle check from Phase 2 remains unverified. Phase 3 match navigation is session-local; the selected target and reading position persist, but the `1 of N` result set is rebuilt after a new selection rather than persisted across reloads.
**Phase 4 history in progress:** Connections now records up to 50 private source locations per workspace. The header controls run maximize, split, left, bottom, then the new right-side history button. Its sidebar opens over the work panes and Connections, with the newest checkpoint first, compact elapsed time, and Back/Forward. Following a connection, changing its match, or selecting another source adds a checkpoint; opening a prior checkpoint restores its source and saved match while keeping the work panes in place. New navigation after Back discards the former forward trail. The server validates the bound, and replay checks book or Document access and saved Document blocks before moving; tab-limit replay uses the existing replacement confirmation. UI Studio includes the new icon and an interactive history example. Private highlights and comments, reference repair, and account-data lifecycle coverage remain to complete Phase 4. Rub el hizb navigation remains separate pending work.

## Purpose

Complete the study workflow for books and personal files through a common source and connection standard. A reader should be able to read, select a passage, write a private note in My Files, connect sources, and revisit those connections later. Students, teachers, and scholars can build on the same workflow as their research grows. The Arabic Qur'an (Indo-Pak) and Saheeh International English translation are the existing book integrations and acceptance fixtures. Add Ibn Kathir — Abridged as the first tafsir integration.

The experience should feel familiar to a person using a word processor or reading an article. Users can write and format text visually without learning Markdown syntax. The interface should reveal advanced tools as the user needs them.

## Current implementation

- The reading adapters support `indopak`, `sahih`, and `ibn-kathir`. Ibn Kathir is listed after Content Sync publishes its commentary. Sahih al-Bukhari and Sahih Muslim are catalog entries without working reading adapters.
- Suhuf already has two resizable work panes, tabs, book navigation, paginated readers, saved reading positions, and a shared My Files tree.
- **New file** in Suhuf creates an editable native Document in the selected My Files folder and opens it with revision-aware autosave. Explorer creates the same native Document type. TXT and PDF are export formats.
- Explorer owns file and folder identities, creation, renaming, copying, moving, trash, and restoration. Both Explorer and Suhuf create native Documents using the same resource lifecycle without an extension.
- Trashing a file or folder updates My Files and hides any affected open file tabs, including files in nested folders. Restoring those files makes their saved tabs available again when their slots are still free. Opening a file or book can reuse a slot from Trash while preserving the former tab's saved position.
- Moving a file preserves its open tab and editing position. Copying a file from Suhuf opens the new copy when the workspace has room for another tab. The copy is saved to its destination when the tab limit is reached. The agreed replacement flow below will let the user choose tabs to close before opening the copy.
- The bottom panel uses Connections source tabs with up to two initial eligible books and a five-source limit. Default book tabs show a selection prompt until the reader explicitly follows a selected passage. My Files and the Connections source picker support nested file and folder search. Highlights and Comments now list private book annotations; workspace-wide search remains pending.
- Existing Surah, ayah, and division navigation and Saheeh International editorial footnotes provide a starting point for source connections.

## Implemented on feature/window-file-ownership

The branch implements the window/file ownership and save-conflict foundation described below, with regression coverage. Follow-up fixes address the supplied development, build, lint, unit, and visual failure reports. This records implementation, not a claim that all CI checks passed. Focused local browser diagnostics verified pointer-return outline behavior, mobile direction actions, conflict review, and loading saved text. Full suites and screenshot verification remain with CI; screenshot baselines and tolerances were not changed to hide failures.

- Explorer Library checks where a book is already open. If matches exist, a dialog lists their Suhuf workspaces and offers **Open in a new Suhuf**. Selecting a workspace activates its existing book tab without resetting its reading position; Cancel leaves the workspace unchanged. If there are no matches on the initial lookup, a new Suhuf opens directly. Suhuf's own Books sidebar still opens books in the current workspace. Books may appear in multiple workspaces. Rapid repeated taps during an opening request are ignored.
- Each Explorer file belongs to at most one saved Suhuf, with one tab across its panes, per account. MongoDB enforces this with a unique account/file index. All tabs count, including inactive panes and minimized windows. A saved cursor alone does not claim a file.
- Explorer file rows and the sidebar tree resolve ownership on the server. An existing workspace is activated with the correct pane and file selected; an unclaimed file gets a new Suhuf. Resolving an existing owner does not consume another window slot. File names and paths are not identities.
- A reused file shows: **Already open here. Close this file's tab to open it in another Suhuf.** Successful navigation uses short informational notices such as **Opened in a new Suhuf.** or **Opened in Evening study.** Say close a tab, not delete a file.
- Suhuf My Files checks ownership before opening a file. If another workspace owns it, a confirmation identifies that workspace and offers **Go to Suhuf**. Cancel keeps the current workspace. A server conflict remains authoritative if another device claims the file after this check.
- Closing a file tab releases its claim. **Close window deletes the saved Suhuf**, releases its claims, and leaves Explorer files intact. Minimize changes this device's active screen and keeps the workspace. Closing the browser does not delete a workspace.
- Window metadata, Sada settings, and the visible Suhuf refresh on focus/reconnect and every 15 seconds while visible. A successful remote deletion removes its tab, stops its associated audio, and leaves its active route for the previous regular page. Network errors are not deletion. Remote additions do not navigate this device or start playback. Suhuf polling pauses during a config save.
- Tab changes carry a server revision. Delayed pane writes cannot restore a file tab another device closed. Removing deleted files or withdrawing a book also advances the tab revision. Deleted workspaces are never upserted by config saves.
- A document draft belongs to its Explorer file, independently of the workspace cache. Editor unmount flushes pending text. Failed and conflicting drafts remain available when that file is reopened in the same browser tab. Unsaved-draft reload protection remains active after a remote close, until the draft saves or the account cache is cleared. Revision conflicts require review before replacement. The inline review has a distinct **Saved version** header, formatted read-only text using the editor's shared content definitions and typography, a bounded scrolling body, and two footer actions: **Use saved version** loads the latest server text into this device without writing it; **Keep my draft** saves against the reviewed revision. A subsequent save elsewhere causes another conflict. Typing while the saved-version fetch is pending preserves the new typing and requires another choice. Failed reads preserve the draft and review. This is a formatted review, with no highlighted diff or automatic merge. This is session-memory recovery, not durable offline storage; browser termination can still lose unsaved text.
- Sada uses a server-generated instance identifier so requests from a previous closed window cannot overwrite a reopened instance. Closing its window preserves its separately saved recitation playlists.
- Startup establishes the unique index and backfills saved claims once. An existing claim takes precedence; otherwise the oldest workspace keeps a duplicated file tab. Extra tabs close without deleting the document, and saved cursors are retained. Initialization uses conditional writes and can be retried after interruption.
- Failed window creation removes the new workspace and claim. A pending creation cannot be opened prematurely. An interrupted creation is recovered from its actual window, or its expired reservation is reclaimed. The host confirms the reservation before accepting the new window and removes an unconfirmed window. Window-list reads clean up orphan records left by interrupted deletion.

Regression coverage includes database-backed simultaneous claims, per-account isolation, creation failure and limits, tab/workspace claim release, stale tab/config writes, ownership initialization and retries, interrupted opening recovery, account changes, cancellation, request failures, remote deletion and playback, offline draft recovery, conflict review, logout cleanup, and reload protection. Browser cases cover Library, file rows, the Explorer tree, minimize/reopen, and remote deletion while editing, on desktop/mobile in both themes. The obsolete Explorer test that expected file clicks to stay in the file list is replaced by navigation coverage. Book-chooser coverage includes cancellation during a pending lookup, existing/new choices, a remotely closed workspace, preserved positions, and late results after navigation/account changes. Shared chooser behavior covers long-list search, disabled duplicate actions, and retry states.

Reuse the platform **WorkspaceChooserDialog**, built on **XModal**, for workspace choice dialogs. Apps provide their copy, registered icon, actions, and appearance. Keep search, bounded scrolling, pending/error states, cancellation, and touch targets shared. Programmatic dialog triggers use the shared `data-overlay-trigger` focus handling, preserving keyboard focus indication while suppressing pointer-return outlines. UI Studio includes an interactive book chooser using the production component; shared informational notices are covered by the toast tests.

### Follow-up fixes and validation handoff

- Exported the shared modal context through the platform web package's public API so development, tests, lint boundaries, and Android type checking resolve the same supported import.
- Corrected failed config-save rollback so it preserves existing revision and availability metadata rather than adding default fields to the previous cache value.
- Shared native document definitions and typography between editing and the formatted saved-version review. UI Studio uses the production review components.
- Updated backend-wait assertions to allow health probes from background window polling while retaining the connection-gating checks. Removed the obsolete file-name selection step from the Library/Trash screenshot scenario because file names now navigate to Suhuf.
- Made the saved-version browser fixture wait for a failed local save before introducing the newer remote revision and retrying. Conflict setup no longer races autosave.
- Checked pointer-return outline style rather than outline width: a computed width can remain nonzero when the outline style is `none`.
- Committed shared action-popover dismissal before running its action and made browser helpers wait for category expansion animations before clicking moving rows. Added grouped and overflow action regression cases. Their unit assertions check the closed popover state and collapsed trigger; jsdom does not complete CSS exit animations and can retain closed content in the DOM.

Format changes locally, maintain regression cases, and let CI run formatting checks, lint, type checks, builds, coverage, and browser suites. Do not poll CI or describe the latest fixes as passing until results are available. Investigate any supplied failures without replacing screenshot baselines blindly.

## Phase 2 source links and quotations

The citation reopens its book passage in Connections, and the **Files** results open the first citing block in the saved Document. Explorer writes the lookup keys with the accepted Document revision and filters backlinks by ownership and Trash status. The first provider uses the published Quran Foundation generation as the edition revision. A changed generation requires review before the citation can open. The synthetic narration test exercises the same persistence contract.

**Add to Document** lets readers choose an open Document, search My Files, or create a Document in My Files or a folder found by searching. New tabs open beside the cited book after the workspace accepts the file claim. A Document held by another workspace must be closed there before it can be opened here. **Link → Source** offers **Book** and **Document**. Book uses the opposite pane's ordinary reader with temporary passage navigation. Document uses the same opposite-pane selection session and shared destination controls as Book. Its Document dropdown searches My Files and switches the full read-only file. Blank line and column inputs link the whole Document; entered coordinates or a highlighted passage resolve to a stable block address and text offset. Confirming saves the link and backlink through Document autosave. Following a file link opens its read-only Connections tab; the active line number identifies the destination without recoloring its text. The **Links** control in a work-pane file lists outgoing Document links from its current content and saved incoming links. It stays hidden when both lists are empty. Incoming lookup checks ownership and excludes Trash; following an outgoing link checks access and its saved location. Changed location context requires attention when following the link. The book popover now inserts editable quotations with saved original wording and edition addresses. The imported ruku sequence has been verified against the provider snapshot.

Following a saved book citation opens its source in Connections. Selecting a passage in a work-pane book offers other registered Quran Foundation readers for the same canonical ayah through the shared Connections chooser. Choosing one leaves the Document citation unchanged. Link destination previews are temporary and do not occupy saved work-pane tabs; a full tab list therefore does not block choosing another book or Document, even when the opposite pane is empty.

The window/file ownership rules above remain the foundation for source opening. The Phase 2 source-link, backlink, quotation, and isolated-selection work in this section merged through PR #131. Phase 3 starts with grouped Connections results and within-source match navigation, as described in the current handoff.

Rub el hizb navigation remains separate pending work, not part of the completed ownership branch. Phase 3 expands Connections; Phase 4 adds history, personal annotations, and repair; Phase 5 verifies release readiness; Phase 6 supplies the private Example Study workspace with meaningful data and instructions. Multi-server window-limit coordination and durable offline draft storage remain pending as described below.

### Connections reader foundation

The first implementation supplies source tabs, the selection prompt, and read-only book and native Document readers. It initializes up to two eligible books in catalog order, excluding every book tab in the work panes. Catalog order is the initial default preference until configurable source preferences are implemented. The initial list is saved once, including an empty list. An explicitly emptied list stays empty on reopening. The shared source picker supports adding and removing sources within the five-tab limit. Source-tab edits participate in the workspace revision check and leave writable file ownership claims intact.

Book tabs initially show **Select a passage to see its connections.** Native selection in a registered Quran reader opens a popover with Books and Files categories, a search icon that reveals scoped search, and a **Play ayah** icon where recitation is supported. Current matches come from related Quran Foundation editions. The Files category uses saved Document citations and backlinks. Choosing a book opens its canonical ayah or containing tafsir passage in the full paginated, virtualized source. The destination stays in place until the reader chooses another one. Choosing Play or a destination clears the text selection, and selecting text in a Document dismisses the passage popover. Explicitly adding a Document opens its saved content read-only through Explorer's access checks.

- **Source management.** Workspace configuration stores the source list, active source, and each source's reading position. Unavailable sources can still be closed. At the five-source limit, following a new result requires the reader to choose a tab to replace. The source picker shows selected files and searches book titles and nested My Files Documents and folders. Choosing a folder loads its immediate contents as a flat list. My Files sidebar search shares the authenticated Explorer search endpoint and shows each result's containing folder.
- **Reader presentation.** Connections uses the active tab's surface, centers its loading and transparent retry states, and provides a compact vertical drawer with A+/A− and the read-only surah and ayah reference. Its arrow at the end of the global window tab bar opens the drawer upward over the reading area. Mobile work-pane toolbars are smaller, and Connections keeps 44 px touch targets. Saheeh and Ibn Kathir retain character-based reading widths of `62ch` and `65ch`. The account saves Arabic and English text sizes separately for the work panes and Connections. A legacy per-book size remains the main reader's fallback until a language preference is saved.
- **Footnotes.** Main reader footnotes start open and save their open or closed state per book in each workspace. Connections footnotes start collapsed and scroll independently in a resizable right sidebar. Their visibility and width are local to the view. Selecting a footnote marker opens the panel and focuses the note.
- **Playback and config.** Minimizing a Suhuf preserves its active recitation. Reopening reuses the live session when available and preserves pending config edits. Config writes are serialized, newer optimistic changes are reapplied over server responses, and polling pauses during saves. The window shell treats Sada's first server instance ID as confirmation and ignores stale window-list entries after local closes. Translation layout retains its measured text runs when config saves update the footnote callback.

That foundation now supports source links, Document backlinks, quotations, and isolated destination selection. Phase 3 adds grouped results and within-source match navigation; history and repair follow in Phase 4. UI Studio includes the production source picker, selection prompt, and footnote controls with sample data. Focused Linux verification covered all 10 virtual-reading tests with a backend running and four desktop/mobile Connections cases for nested search, selection, and deferred folder loading. The full suites remain with CI.

### Pending: window limits across multiple servers

The current deployment has one backend server. The existing window-count limiter serializes its requests across desktop, mobile, and browser tabs. This is sufficient for the present deployment.

Before running multiple backend servers, replace the process-local opening lock with database-coordinated slot reservations. Test simultaneous openings across separate backend processes, failure cleanup, and close/reopen races so the account window cap cannot be exceeded. This is explicitly pending future scaling work, not part of this branch. File ownership already uses a database unique index and is enforced across servers.

Push updates and durable offline drafts also remain separate work. Current draft recovery is limited to the same browser tab/session; do not describe it as recovery after browser termination.

## Completed on feature/suhuf-english-book-catalog

Implementation is committed on this branch. Validation results must be reported separately from implementation status. CI owns the build, test, and visual suites, and production publication requires the changes to reach `main` and Content Sync to publish the edition to the intended database.

- Added Ibn Kathir — Abridged (`tafsirs:169`) with generation-based Content Sync, validation of source identities and ayah ranges, ordered paging, retryable missing-text errors, failed-refresh recovery, and upstream withdrawal handling. A focused live-data check validated 1,896 commentary passages covering all 6,236 ayat in the snapshot checked at implementation time.
- Reused the Quran sidebar, division navigation, virtualized full-source reading, range jumps, and saved reading positions. Keep Saheeh International as the sole translation.
- Added source metadata and shared editorial descriptions for Library and Suhuf. Added the supplied Ibn Kathir cover, edited to remove volume and passage-range labels, with matching gold-brown back and spine shades.
- Added Ibn Kathir reading appearance using Saheeh's light/dark background and text colors, serif English typography, section headings, centered Arabic quotations using the bundled Arabic font at 1.6 times the English size, and wrapping measurements that account for that scale. Updated UI Studio previews.
- Refined Library with equal-sized responsive cards and covers, single-line truncated titles with full-title hints, scrollable descriptions, desktop animation clearance, and a scroll cue with reduced-motion support. Page-opening effects require a fine pointer, hover support, and a desktop-width viewport.
- Added bounded decorative page previews from the stored Ayat al-Kursi translation and commentary. Quran previews continue from 2:255 into following ayat. Short repeated excerpts fill the other preview pages. Shortened transitions and removed the cover's delayed stacking change.
- Included Ibn Kathir in the existing production sync job. Local development and sync commands resolve shared workspace source exports to avoid stale compiled-core startup errors.
- Added importer, paging, text parsing, layout, and Playwright coverage. CI failures supplied during review are handled on this branch. Runtime checks performed locally were limited to source-module loading and the focused live-snapshot validation.

### Work for separate branches

Rub el hizb navigation remains planned and unimplemented. Its imported `hizbQuarter` data is available, but the shared navigation type, controls, validation, and preferences still need the work specified below. Deliver it on a separate `feature/` branch.

Phase 2 personal links, quotations, source selection mode, interruption guards, and backlinks also move to a separate `feature/` branch. The subsequent Connections, annotations, history, repair, release verification, and Example Study phases retain their existing sequence. Keep deferred API integrations outside this completed branch.

## Agreed book-data preparation scope

Use the repository's [Quran Foundation APIs — Verified Postman collection](../../../packages/backend/api-docs.quran.foundation/Quran-Foundation-Verified.postman_collection.json) as the shared request reference. It contains 111 saved requests, including 10 authentication/quick-start examples, aliases, and repeated examples of underlying operations; it is not a list of 111 books or the provider's entire current API surface. Use this repository copy rather than the separate Downloads copy. Verify current documentation and production responses before importing a resource; examples do not establish availability or complete coverage.

### Resources and language

Keep Arabic Quran source text and enable English study resources for this stage. Preserve each resource's provider, resource group, resource ID, title, author or translator, content language, direction where supplied, and edition/content identity. Keep the model and source contracts ready for other languages without enabling additional languages now. A catalog's `language=en` parameter can translate display labels; select English resources using their own content-language metadata.

| Resource              | Agreed scope                                                                                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Arabic Quran          | Keep the existing IndoPak Nastaleeq free-flow reader. Additional scripts, fixed Mushaf page/line layouts, and Qira'at integrations are deferred.                                                                         |
| English translations  | Use Saheeh International (`translations:20`) as the sole translation.                                                                                                                                                    |
| Tafsir                | Import only Ibn Kathir — Abridged (`tafsirs:169`) for this stage. Preserve its abridged-edition identity. Ma'arif al-Qur'an and Tazkirul Quran are outside this stage.                                                   |
| Footnotes             | Keep supplied editorial notes attached to their own edition and parent ayah, following the existing connection design.                                                                                                   |
| Chapter introductions | The reviewed English catalog listed A. Maududi (`chapter_infos:58`) and Ibn Ashur (`chapter_infos:1030`). Their inclusion has not been decided; do not treat them as approved imports or assume complete surah coverage. |

The reviewed catalog listed transliteration (`translations:57`), English word-by-word translation (`word_by_word_translations:59`), and word-by-word transliteration (`word_by_word_transliterations:60`) as supporting resources. Defer word meaning and transliteration previews, including desktop hover and mobile tap interactions, until the website is more mature. They are not part of the current implementation scope.

The Clear Quran (`translations:131`) appeared in documentation examples but was absent from our reviewed live catalog, returned 404 from its information endpoint, and produced no resource in its sync bootstrap. Some sync resource IDs also lacked named catalog entries. Treat these as availability/metadata discrepancies to investigate, not as confirmed English books. Resource IDs are scoped to their provider and group; a display name or coincident number is not an edition identity.

### Library descriptions and attribution

Use one source of book metadata for Library details and Suhuf's book-information popover. Use our own editorial descriptions for every book and record their origin. Preserve the exact edition distinction, including Ibn Kathir's abridged status.

In the reviewed live responses, Saheeh International (`/resources/translations/20/info`) and Ibn Kathir (`/resources/tafsirs/169/info`) returned empty information strings. The reviewed Mushaf metadata supplied layout details without a book description; no general Quran description endpoint was verified. Keep reviewed descriptions of our own where needed and track their origin separately. Missing or empty provider information must not overwrite reviewed editorial descriptions. Do not invent author, publisher, coverage, or edition claims to fill absent metadata.

### Import, navigation, and reading

Complete book-data preparation before implementing the Phase 2 linking workflow. Extend the existing Content Sync import safeguards for the approved English resources, including Ibn Kathir, rather than adding an independent download mechanism. Validate resource identity, source text, order, passage coverage, and edition metadata before publishing a generation. A failed refresh must leave the previous complete edition available. Apply upstream corrections and withdrawals explicitly and retain a checkpoint only after the corresponding content is accepted. Follow the provider's refresh requirements, including checking at least every seven days when connectivity permits.

For translations, validate complete ordered ayah coverage and preserve supplied wording and footnotes. Tafsir records can cover multiple ayat and must not be forced into one row per ayah. Validate the supplied range and allow genuinely absent commentary. Reuse the already agreed range-resolution behavior: entering or selecting an ayah jumps to the containing commentary passage, labels its actual coverage, and leaves the full tafsir scrollable through paging and virtualization. This is the same source correspondence design described below, not a second linking mechanism or an AI-generated relationship.

Keep free-flow reading independent of fixed Mushaf layouts. Retain existing surah, ayah, and division navigation, and implement optional rub el hizb navigation on a separate branch as specified below. Keep existing search; a new provider-search integration is not required for this stage. Preserve original quotation wording and edition/content identity when a source is corrected, using the connection repair behavior below rather than silently replacing saved quotations.

### Deferred API integrations

- Keep existing Quran recitation and playback. Additional individual-ayah audio-file integration, division-bounded playback, memorization/repeat-range workflows, QuranicAudio catalog integration, and expanded recording information are outside this stage. Starting playback at an ayah already uses surah timing; stopping at a selected range's end is a separate future behavior.
- Defer hadith integration. Quran Foundation's reviewed endpoints provide ayah-associated references and individual Sunnah.com URN lookups, not a verified complete-collection import path. URNs are not guaranteed consecutive, differ across language versions, and are separate from published hadith numbering. Do not enumerate guessed URNs as a complete dataset. Review a supported full-collection provider/export and storage terms when this work resumes. Existing Bukhari/Muslim catalog entries do not establish working full readers.
- Defer provider-supplied related ayat, published questions and answers, and QuranReflect lessons/reflections. Keep these distinguishable from same-ayah correspondence across Arabic, translation, and tafsir sources and from personal Document links.
- Defer additional Qira'at and Mushaf presentations. Changing a font, selecting a reciter, and selecting a transmitted reading are separate concepts.
- Keep users' study data, bookmarks, notes, preferences, and account handling in Muminbook. Quran Foundation user-account integration is deferred.

Reference: [Content Sync](https://api-docs.quran.foundation/docs/tutorials/content-sync/getting-started/), [tafsir ranges](https://api-docs.quran.foundation/docs/tutorials/content-sync/full-copies-and-recovery/#tafsir-records), [translation information](https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/translation-info/), [tafsir information](https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/tafsir-info/), and [hadith lookup](https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/hadith-by-urn/).

## Proposed product experience

### 1. Read and write

Start with one book open and the bottom panel collapsed with a small set of compatible book tabs, selected from configurable catalog defaults. Keep the existing resizable workspace and Suhuf's appearance.

1. Open a book through Library and navigate using that book's existing controls.
2. Use **New file** in My Files to create a blank document. Ask for a file name and use the current folder when one is selected.
   Documents and folders share one name space within a folder. Creation, renaming, and moving reject a name already used by either kind of active item. Copying and individual restoration choose a numbered name when needed. Items in Trash do not reserve active folder names.
3. Open the document in the other pane when a book is already open. The reader and document can exchange pane positions. Preserve both tabs and their reading or editing positions when the user changes focus, switches tabs, or reopens Suhuf.
4. Provide a compact toolbar with common formatting, font family and size, lists, find and replace, Go to line, text alignment and direction, and undo/redo. Collapse complete tool groups in priority order as space narrows. Always show line numbers at 80% of the row text size (minimum 10px), emphasize the caret's line using the theme's primary text color, and show subtle alternating rows by default. Number manual lines only; wrapped continuations leave the gutter blank. The View control toggles shading. The status bar shows the caret’s manual line and column.

5. Limit each document to 300 logical lines by default. The database-backed **Admin → Config** setting determines this limit for both editor and save validation. Visual wrapping depends on the pane width and does not consume additional stored lines. Seven product limits are administered there; settings changes are audited and use revision checks to prevent concurrent overwrites. Lowering a limit preserves existing data and tabs; open clients receive updated limits on reload.
6. Save changes automatically and show saving, saved, and retry states. Show a clear way to rename a document and locate it in My Files.

On desktop, the panes sit left and right. On mobile, the split orientation is top and bottom, with one focused reading or writing view available at a time. Returning to the other view restores its position. The touch selection, keyboard, and formatting controls must work on mobile and Android.

### 2. Link and quote sources

Phase 2 uses document-owned personal links and provider-supplied book relationships. Users can begin creating a personal link from their Document or from a book's normal passage popover. Both entry points save the link inside a Document, pointing to a book location or another Document. Book-to-book correspondence and editorial references come from registered source data. Manual book-to-book connection creation is outside this workflow.

Writing remains free-form. Users select their own words to attach a link, or insert a source-reference label and write after it. Preserve exact source wording, edition identity, and location for quotations. Keep quotations, translations, editorial footnotes, and personal commentary distinguishable.

#### Start from a book

1. In normal reading mode, select an ayah, another supported passage, selected words, or a supported structural location. The normal passage popover offers **Add to Document**, alongside the source's other available actions.
2. Choose an already-open Document, another accessible existing Document, or create a new Document. Open or activate it in the other work pane.
3. Insert a readable source-reference label at the Document's last remembered cursor position, with the end of the Document as the fallback. For example, the label could read **Saheeh International / 2:3**. The precise label format remains a presentation detail.
4. Make the Document active and place the cursor after the inserted reference so the user can continue typing. Save through the existing revision-aware document workflow and show its save or retry state.

This creates a Document-to-book link. Selecting the cited book location later makes the Document discoverable through the reverse lookup. The normal book popover offers both **Add link to Document** and **Insert quotation into Document**. The first inserts a clickable reference. The second inserts the selected source wording with its clickable reference. Both use the chosen Document's remembered cursor position, with the end as fallback, and return the cursor after the inserted material. Quotations remain editable. Preserve the original selected wording and edition with the citation, show **Edited quotation** when the inserted wording differs, and provide comparison with and restoration of the original wording. Derive this status from the current wording so undo or restoring the original also restores exact-quotation status.

#### Start from a Document

1. Select the words to link and activate the existing Link control.
2. Put Chakra **Tabs** inside the shared Suhuf Link popover, with **Ayah** selected by default, followed by **Source** and **Web address**. The Ayah tab reuses the reader toolbar form and its Surah and Ayah validation. It saves a Quran reference by surah and ayah without binding it to a book edition. Following that reference opens related book sources and Document backlinks through the passage Connections chooser. Reuse the installed Chakra Tabs composition and Suhuf appearance. Preserve the originating text selection while switching these tabs. A web address links selected words to an external website and opens through the normal browser link behaviour. A source can be an accessible book or another Document.
3. For a book destination, choose an open book or another accessible source and enter **Choose link destination** mode in the other work pane. Preserve the originating Document, its selected words, and its insertion context throughout the task.
4. Choose the destination using the book's own navigation and reference types. Users can select a passage or words, or enter a supported reference such as **Surah 2, ayah 1**, an ayah range, or a whole division.
5. Show the selected reference with **Add link** and **Cancel** in a persistent selection-mode header. Add link applies the reference to the originating words and returns focus to the Document. A failed or conflicting save retains the draft and exposes the existing recovery workflow.

Document-to-Document linking uses the same opposite-pane session and shared destination controls as books. The dropdown lists open Documents and searches My Files for another Document. The selected file stays read-only in the full scrollable pane, and the originating note stays read-only until confirmation or cancellation. **Whole Document** is selected by default and opens at the beginning. **Specific location** accepts line and column coordinates, with column defaulting to 1; highlighting text in the file also fills its starting line and column and activates Specific location. A visible hint explains both methods. Readers can resize the panes during selection using the ordinary desktop or mobile handle; temporary sizes and file scroll do not overwrite the normal workspace layout or saved positions. Completing or cancelling restores the displaced pane and resumes editing. Persist the file ID, stable block ID, text position, and surrounding text context. Manual line and column coordinates stay stable across visual wrapping and can change after edits; following uses the saved stable address. Deleting all linked words or an inserted citation removes its backlink with the next accepted save. There is no Document-link dialog.

#### Selection mode and pane restoration

Selection mode changes the behaviour of the book in the existing opposite work pane. Use the ordinary book tab and reader. There is at most one pending linking task per workspace. The separate temporary selection view has been rejected. Do not create a duplicate selection reader or assume a tab-limit exemption. When opening a source requires a free slot, use the shared replacement dialog described below. Selection mode does not exceed the configured limit.

Capture the selected book's normal reading position and settings before entering selection mode. Keep selection-mode navigation changes in task state and restore the book's normal position and settings after completion or cancellation. Temporary state belongs to the linking task within the existing reader. When selection needs another source in that pane, temporarily replace its previous item through the normal reader. Preserve the previous item and restore it when selection completes or is cancelled. Remove the source opened solely for selection. Existing source tabs retain their normal configuration.

While choosing a book destination:

- The book is read-only. Selecting a passage chooses a candidate link destination. The originating Document also becomes temporarily read-only, with its highlighted words and insertion context preserved. Completing or cancelling selection restores editing and focus to that Document. Existing pending autosaves retain their normal save/recovery behaviour.
- The usual passage-action popover is replaced by selection controls. Play ayah, ordinary Connections actions, annotations, and other passage commands are unavailable in this mode. Selection does not start or change recitation. Existing playback can continue independently.
- Keep the source's navigation tools available, including the navigation side toolbar, surah and other division controls, reference entry, search, scrolling, and paging. Show only types the chosen source supports.
- Keep navigation, position, filters, and other selection-mode setting changes in temporary task state. They must not update normal source preferences, saved tab configuration, reading-position persistence, or Connections history. Completion saves the chosen link and the originating Document revision; browsing-state changes are discarded.
- Show a persistent **Choose link destination** header, the candidate reference, **Add link**, and **Cancel**, with Suhuf styling and accessible controls. Keep the originating words visibly identified and make the relationship between the two panes understandable on desktop and stacked mobile layouts.
- Confirm the saved destination against the current source and access rules when adding the link. If the originating text or destination changed or disappeared, preserve the draft and require a valid selection before saving.

The earlier proposal for a separate dedicated selection pane is superseded by selection mode within the existing opposite pane. Normal work panes and source tabs resume their saved state after the linking task.

#### Shared replacement flow at open-tab limits

Use one reusable replacement interaction wherever an application reaches an open-tab limit. Each caller supplies the items governed by that limit and uses the foreground app's registered styling. Apply it to opening books and Documents in work panes, opening a created or copied file, and adding or following sources in Connections. Extend the same interaction to other apps' open-tab workflows. This rule concerns opening items; content-size, line-count, and other validation limits retain their own enforcement.

- Activating an already-open item reuses its tab.
- When an opening would exceed the effective limit, show a dialog explaining that slots must be freed and identifying the requested source. Avoid a dead-end limit message or an automatic choice of outgoing item.
- List the currently open items as checked checkboxes. The user unchecks the items to close. Start with every current item checked so there is no preselected replacement.
- Allow unchecking several items, even when only one slot is required. Show the number of tabs that will close and enable **Replace and open** only when enough slots are free.
- Confirming preserves outgoing content and configuration through the normal save/recovery workflow, closes exactly the unchecked tabs, and opens the requested source. Closing a tab preserves the underlying file. If content cannot be saved or needs conflict recovery, preserve the draft and resolve that state before discarding its editor.
- Cancelling leaves the existing open items and their state intact. Recheck current capacity when committing the operation so changes from another device cannot silently exceed the limit.
- For normal opening, including Add to Document from a book, the chosen Document stays active with the cursor after the inserted link so the user can continue writing. The outgoing tabs stay closed until reopened normally.
- For choosing a link destination in selection mode, replacement is temporary. Remember every displaced tab's order, active state, position, and configuration. Finishing or cancelling removes sources opened solely for selection and restores all displaced tabs. Selection navigation changes do not overwrite their normal settings.

#### Confirm actions that interrupt selection

Allow switching or leaving after confirmation. Route any action that would interrupt or discard the pending linking task through one shared guard. This includes changing normal file or book tabs in either work pane, opening another normal file or book, closing either participating source, closing or minimizing the workspace/window when it interrupts the task, switching window apps, and following another application URL. Include browser Back and Forward and other in-app navigation paths. Other actions that replace or remove a participating source also use this guard.

Use an app confirmation dialog:

> **Cancel linking and switch?**
>
> Your link hasn't been added yet.
>
> **Keep selecting** / **Cancel linking and switch**

Adapt the action wording for closing or leaving. Keep selecting dismisses the dialog and preserves the pending task. Confirming clears the pending link, restores normal pane state, and performs the originally requested action once. Keep ordinary Document autosave and unsaved-draft recovery independent of cancelling a pending link.

Reference navigation and search in the book while selection mode is active continue within the task. Browser refresh, tab/window close, and external document navigation use the browser's leave confirmation where supported; its wording and availability are browser-controlled. Application dialogs cannot intercept every browser or operating-system exit. Handle native Android Back and app navigation through the available host navigation integration; unexpected process termination cannot guarantee a confirmation.

Explicit **Cancel** in the selection header immediately ends the task, restores the previous pane state, and resumes editing in the originating Document. It needs no confirmation dialog. Omit Change source. To choose a different source, the user cancels and starts the linking flow again.

#### Discover additional connected sources

Save the personal link to the particular passage the user chose. Resolve that passage's supplied metadata and canonical reference mappings to discover other accessible sources, including the corresponding Arabic ayah, translation, or tafsir passage. The user does not need to add each corresponding source as another manual citation on the same words.

When a passage is selected in a work-pane book, show related sources in the shared Connections popover. Selecting a result opens or activates its source in the bottom panel and jumps to the relevant location inside the full paginated, virtualized reader. Keep the explicitly cited source identifiable and label automatically discovered relationships according to their provenance. Discovery does not silently add citations to the Document or jump the reader before the user chooses a result. Sources without a supplied mapping can yield no additional results.

#### Follow and manage saved links

Use purpose-specific icons in popover tabs and other workspace tabs where they help identify the destination. Reuse the existing Suhuf and shared icon styles, with tooltips and accessible names on icon-bearing tabs. Include a text label where needed for clarity. Apply this to Source and Web address, Books and My Files using icons that match their purpose. Keyboard focus exposes the tooltip; touch users retain clear accessible names and readable labels where needed.

Group long popover lists into meaningful categories wherever practical. Apply this to source pickers, connection results, and replacement dialogs when their item lists need grouping. Reuse Chakra and shared Suhuf components with labelled sections, tabs, or collapsible groups appropriate to the task. Keep overlays height-bounded with scrollable results, and provide search for long source/result lists. Keep grouping clear without adding unnecessary levels to short lists. For example, distinguish Books and My Files in a source picker and group connection matches under their source.

Following a citation or saved source link opens its exact location in the bottom reader. Preserve both work panes and their positions. Opening that source for active study or editing remains an explicit work-pane action. Selecting an existing link exposes its source details and controls for changing or removing it, plus a repair state when the saved location no longer resolves exactly.

Use the common source and connection standard below for source selection, quotations, correspondence, navigation, and reverse lookups. Personal links and notes stay private by default. The current plan uses explicit identities, supplied mappings, and personal references for Connections. AI models, RAG, and semantic similarity matching are outside the agreed phase design.

### 3. Passage chooser

In normal reading mode, selecting an ayah or another supported passage in a work pane opens Suhuf's shared popover, anchored to the selection. During link-destination selection mode, use the selection controls described above. The popover has a maximum height. Its results scroll below the audio action, search field, and category tabs.

- Offer **Add to Document** for a selected book location. Existing book correspondence is discovered from registered mappings. Documents appear through their saved links to the chosen location.
- Show **Play ayah** first when the source has recitation for the selected ayah. Activating it starts playback immediately in the existing sidebar rail using the selected reciter. The first release plays one ayah at a time.
- Use centered **Books** and **Files** tabs in the Connections popover. **Books** opens by default; each tab scrolls its own results.
- Search filters accessible connections for the current selection by source title or file name. The query survives category changes. The first release scopes search to the Connections popover.
- Group results by source and show its match count. Label relationships clearly, for example **Same ayah**, **Referenced by the source**, or **Your note**. Do not show source text in the chooser. A backlink opens the location in an accessible file or book that linked to the selection.
- Selecting a passage, browsing categories, and dismissing the popover preserve both work panes, bottom readers, and playback. Choosing a result moves the bottom reader. Choosing the audio action changes playback.

### 4. Bottom panel (Connections)

Replace the placeholder tabs with up to five source tabs per workspace, counting books and files together. When Connections initializes, choose up to two eligible, accessible books from catalog preferences. Exclude books already open in the work panes. If none qualify, start with an empty tab list and the Add sources action. Save the initial choice once, including an empty list. Users can later add books that are open in their work panes.

Reuse the shared Suhuf popover and the existing multi-select checklist pattern for the source picker. Give the searchable books and files list a maximum height and show which sources already have tabs. Persist the user's ordered tabs, selected tab, expanded state, size, and each source's reading position per workspace. Restore the user's choices, including a deliberately empty tab list.

Choosing a result or following a source link expands Connections, activates the destination tab, and jumps to the verified location. The selected ayah or commentary passage uses the Suhuf brand text color. A Document destination uses the existing active line-number style and keeps its text colors. Store the selected target independently of the current scroll position in workspace configuration so it remains identifiable when returning to the source. If the tab is missing, add it and save the new list. At the limit, a new destination opens the shared replacement dialog with existing source tabs checked. The user unchecks one or more tabs to close. Confirmation closes exactly those tabs and opens the destination. Cancel keeps the original tabs and positions. The same limit applies when adding through the source picker or reopening a source from history. Existing tabs can still be opened directly at the limit.

Each tab always opens a full, independently scrollable, read-only book or Document. Connections behaves like search navigation within that source: a result supplies a jump location, while the entire source remains readable through pagination and virtualization. Reuse the work reader's book rendering, cursor paging, and virtualization so users can read above and below the connected location. Use the shared rich-text rendering for files, including headings, quotations, and citations. Display an ayah's available translation footnotes with their attribution in the bottom reader. Footnotes stay attached to their parent ayah rather than having an independent cross-book mapping system. For Quran sources, a menu at the right end of the global window tab bar toggles a narrow vertical drawer above it with text sizing and a read-only surah and ayah indicator. The drawer starts open and stays in the user's chosen state while switching sources in the workspace. The menu has reserved space beside the horizontally scrollable window tabs and works on desktop and mobile. When the global tab bar is hidden in maximized Connections, the Connections header provides the same menu. The text size buttons have 44-pixel touch targets on mobile. Keep tab and match actions in the panel header. When a source has no match for the current work-pane selection, keep its last content and reading position.

The Connections source picker searches book titles and finds documents or folders by name anywhere in My Files. Choosing a folder opens it for browsing. The standalone search button in the My Files sidebar replaces its heading and actions with a search field. Both searches show each match with its containing folder.

The work panes and Connections each use their own account-wide book text sizes for Arabic and English. A size change applies to books of that language in the current area across Suhuf workspaces. Existing account-wide sizes continue to apply to the work panes. Connections uses its default size until the reader saves a Connections preference. A legacy per-book size still applies in a work pane until the reader saves a main-pane preference for that language.

For multiple matches, open the first in source reading order and show an index such as **1 of 3** in the header. Up and down arrow buttons jump to the previous and next match. Disable them at their respective boundaries. A close icon dismisses match navigation and keeps the current reading position. Prefer recognizable icons for actions and filters, with tooltips, accessible names, and visible states.

Restore positions when users switch tabs or reopen Suhuf. Show **This source is unavailable** in a shared centered panel state only for an unavailable source already in the saved tab config. Allow the user to close that tab. New workspace defaults and the picker list available sources. Reuse the existing collapse and maximize behavior. On mobile, bring the chosen result into view while preserving the work panes and their positions.

### 5. Connections history

Use a full-height Suhuf sidebar view with clickable entries and Back and Forward icon buttons. Record deliberate bottom-reader jumps, including navigation between sources and between matches. Capture the actual reading position just before each jump. For example, opening F at its first match from page 20 in C and then advancing to the second match produces a trail that goes back to the first match in F and then page 20 in C.

Ordinary scrolling updates the source tab's saved position. Back and Forward move through existing checkpoints. A new jump from an earlier checkpoint clears the forward branch. Closing match navigation preserves the current position. Back restores the previous position.

Persist at most **50 private checkpoints per workspace**, shared by Back and Forward. Store lightweight source and reading-position data, including a match reference when needed to reopen it. Drop the oldest checkpoint when adding a jump exceeds the limit. Recheck access and resolve the saved location when replaying an entry. If replay requires a tab replacement, move the history cursor after the user confirms and the destination opens. Back and Forward preserve both work panes and playback.

### 6. Personal reading tools

- Keep private highlights and short comments in the work reader's annotation toolbar. Support an entire passage or selected words, preserve the edition and location, and let the reader edit or remove the annotation.
- Use My Files for longer reflections, research, lessons, and questions for a teacher. The writer can use an existing document or create a separate one. A dedicated question format can build on this file workflow later.
- Replace the reading sidebar's Highlights and Comments placeholders with lists that open the exact annotated location.

## Suhuf document editor

Use Chakra's [Rich Text Editor composition](https://chakra-ui.com/docs/components/rich-text-editor), powered by Tiptap, for document editing. Suhuf owns the composition's styling and toolbar. Tiptap's [custom nodes and marks](https://tiptap.dev/docs/editor/core-concepts/extensions) carry source links and quotations through editing and serialization. Use its [paragraph-level text direction](https://tiptap.dev/docs/editor/api/commands/nodes-and-marks/set-text-direction) for mixed Arabic and left-to-right writing.

Keep a simple writing toolbar and use Suhuf's registered visual styles. Enable only text-based content features compatible with Muminbook's image-free interface. Reuse a rich-text renderer for document reading, full bottom-panel documents, and future publishing previews. Verify Arabic rendering and selection, keyboard navigation, focus handling, and touchscreen editing before finalizing the editor integration.

## Common source and connection standard

### Source registration

Register each supported source kind through a public provider contract. The host composes book and Explorer file providers. Suhuf discovers accessible sources from this registry and the book catalog rather than maintaining a list of specific book IDs. Providers may use different storage formats, reader components, and navigation structures while following the same location and connection contract.

| Provider responsibility         | Required behavior                                                                                                            |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Identity                        | Return a stable source ID, source kind, title, and edition or content revision. Paths, names, and display order can change.  |
| Discovery and access            | Expose currently accessible sources and supported capabilities. Authorize each server request using the current user.        |
| Locations                       | Define the source's passage kinds, stable location IDs, display references, text range conventions, and location validation. |
| Selection                       | Convert a reader or editor selection to one or more stable locations and exact source text.                                  |
| Resolution                      | Resolve a saved location against its source and edition with explicit exact, changed, missing, or unavailable outcomes.      |
| Opening and reading             | Open the resolved location with the provider's own navigation and page the full source.                                      |
| Recitation (optional)           | Resolve a playable ayah for the existing rail when the selected source supports recitation.                                  |
| Correspondence (optional)       | Publish canonical passage identities or explicit edition-to-edition location mappings.                                       |
| Editorial references (optional) | Supply attributable directed references in the standard connection format.                                                   |

The frontend and server share validated, versioned source descriptors, location addresses, connection types, and result shapes. Each provider advertises supported operations such as reading, writing, linking, annotations, recitation, or mapping. A new book registers its metadata, location rules, and provider. A new file format registers its own location and rendering rules. The common editor, bottom panel, source picker, and connection service consume these contracts.

### Locations and relationships

A location address identifies an accessible source, its edition or revision, a provider-defined passage kind, and a stable location ID. A location may represent an ayah, hadith, chapter, paragraph, file block, or another registered passage type. For a text selection, preserve the range in the source text, exact selected text, and nearby context for resolving edits. Store multi-location selections as ordered segments. Stable identities resolve the saved target. Labels, page numbers, and paths help the user identify it.

Connections use a shared relationship model with a stable relationship ID, origin location, destination location, relationship type, provenance, and access rules. Personal links originate in a Document and target a book or Document location. The book popover can create that same document-owned relationship by inserting a reference into the chosen Document. Reverse traversal makes the citing Document visible when selecting the book passage. Cross-book relationships come from supplied mappings or attributable editorial references.

| Relationship           | Meaning and creation rule                                                                                                                                                    |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Personal link          | A user-created reference saved in a Document and pointing to a book or Document location. Either entry point creates this same relationship. The user can edit or delete it. |
| Quotation              | A link from an inserted quotation to its original location, with the exact wording and source edition preserved.                                                             |
| Editorial reference    | A directed citation or cross-reference supplied by an attributable source or verified editorial dataset.                                                                     |
| Edition correspondence | Locations mapped to the same canonical passage identity or through an explicit version-aware alignment. Correspondence can be one-to-many or many-to-many.                   |

Resolve incoming and outgoing connections for a selected location. Return authorized results grouped by source for the chooser, with stable ordering and exact destination addresses for match navigation. Preserve relationship direction for citations and personal links, with reverse traversal presented as a backlink. Highlighting and comments use the same location addresses and remain separate private annotation records.

### Connection rules

1. Every connection has two independently verifiable addresses. Resolve each with its source provider and enforce access at both ends before returning content or metadata.
2. Identity equality is meaningful within its declared source or canonical namespace. Two books having the same page, chapter, or passage number does not establish a relationship.
3. Cross-edition matching requires a canonical namespace shared by those editions or an explicit mapping with provenance. Passage wording, titles, or approximate similarity alone cannot establish a verified correspondence.
4. Preserve the exact edition and quoted wording. A quotation spanning several passages stores their ordered locations. A source update, ambiguous selection, or deleted location must surface its actual status and allow repair when possible.
5. A source without editorial links or mappings is still linkable through user-created connections. The chooser can return an empty result while the bottom reader retains its current content and position.
6. Keep the common connection query, rendering, navigation, access, and repair behavior independent of passage kind. Providers implement source-specific rules and report unsupported operations explicitly.
7. Personal relationships are private and coexist with independently attributable editorial references. Reverse lookups never expose unauthorized material. Renaming or moving a file preserves its identity; trash temporarily hides it; permanent deletion updates affected connections and removes inaccessible content from results.

### Source structures and Quran coverage

Preserve three pieces of information separately: the source and edition, the exact location selected inside that source, and any Quran coverage explicitly supplied for that location. The same Quran ayah can appear as Arabic text, a translated ayah, or part of a larger tafsir passage.

| Source              | Locations to support when supplied by its provider                                                                               |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Quran               | Whole source, surah, juz, manzil, ruku, hizb, rub el hizb, ayah, ayah range, and selected words                                  |
| Quran translation   | Translated ayah, ayah range, corresponding Quran divisions, and selected text; attached footnotes remain available with the ayah |
| A particular Mushaf | Pages tied to that Mushaf's identity and layout, plus supported passage and word locations                                       |
| Tafsir              | Commentary passages, their supplied ayah coverage, sections or introductions where available, and selected text                  |
| Hadith collection   | The supplied collection, book, chapter, hadith, numbering system, language, and selected text                                    |
| Native Document     | Whole file, stable paragraph or heading block, and selected text or cursor location                                              |

Each provider declares its own selectable types, labels, identifiers, boundaries, and navigation controls. Quran divisions can overlap and cross each other's boundaries. Preserve their actual boundaries rather than forcing all types into a single parent-child hierarchy. Titles and coincident numbering never establish a relationship between unrelated books.

Add rub el hizb as an optional Quran navigation choice alongside the existing hizb and other divisions. The importer already stores each ayah's quarter number as `hizbQuarter`, but shared division definitions and navigation do not yet expose it. Support all 240 quarters using provider-supplied boundaries, jump to the selected quarter's starting ayah, and retain free-flow reading without requiring a fixed Mushaf layout. Include the type in shared validation, structure responses, applicable reading preferences, and navigation controls. Keep surah and ayah as the primary navigation choices and expose the additional division through the existing navigation popover.

A user may enter **Surah 2, ayah 1** directly or select that ayah in a reader. Both resolve to a verified location. The resulting Connections can include the Arabic ayah, Saheeh International's corresponding ayah, and a tafsir passage whose supplied range contains it. Open each source at its own relevant location, retain the exact selected wording, and expose the reference or range that explains the relationship. Group multiple matches from a source for navigation.

If a user selects a sentence inside a commentary covering **2:1-5**, retain the sentence's exact location and its supplied section coverage unless a more precise mapping is supplied. Connections always provides the full book or Document through the same paginated, virtualized reader used in work panes. The selection or entered reference supplies the jump location within that full source. For example, ayah 2:3 can jump to its Arabic text, translation, or the containing tafsir passage. The reader remains scrollable before and after that location. Range resolution and match navigation determine positions within the source, rather than reducing the reader to excerpts or a filtered subset. Supplied coverage does not establish a word-for-word alignment for selected commentary text.

Footnotes are attached to their parent ayah. Users can make personal connections from a footnote through Add to Document, preserving enough parent and local identity to return to that footnote. Display available footnotes in the bottom reader. Independent footnote-to-footnote or cross-edition footnote correspondence is outside the design.

The reviewed Quran Foundation documentation exposes Quran divisions, word positions, Mushaf-specific page boundaries, translation footnotes, and tafsir records that can cover multiple ayat. Its hadith endpoints expose collection, book, chapter, hadith, language, and grading information; full-collection availability must be checked when integrating a provider. These capabilities guide the contracts and do not imply that all of them are already imported or readable in Suhuf. See the [field reference](https://api-docs.quran.foundation/docs/api/field-reference/), [page lookups](https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/get-pages-lookup/), [Content Sync guide](https://api-docs.quran.foundation/docs/tutorials/content-sync/getting-started/), and [hadith lookup](https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/hadith-by-urn/).

The repository previously declared 556 ruku while the [Quran Foundation ruku endpoint](https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/verses-by-ruku-number/) accepts 1–558. A read-only check of the current `quran_core:1` snapshot on 2026-12-21 found 6,236 ayat and all 558 ruku numbers in order, without gaps or regressions. Suhuf now uses 558 for this provider and rejects an incomplete or reordered ruku sequence before publishing a generation.

### Initial integrations

The Quran provider can expose a namespaced canonical ayah identity using the existing global ayah UUID. The Indo-Pak Arabic edition and Saheeh International translation register their own edition addresses and map to that identity. The translation's editorial footnotes retain their attribution, wording, and attachment to their parent ayah. A future hadith provider can use a collection-specific stable narration identity and register explicit mappings or editorial references when supplied by its sources. The native document provider uses Explorer resource IDs and stable document blocks.

These examples exercise the common contracts. Acceptance checks must also register a synthetic book with a different passage kind and a file provider, and verify new-source discovery, personal links, editorial references, backlinks, navigation, and an empty result without a cross-source mapping. Adding a compatible provider must require no change to the Suhuf connection engine or bottom-panel implementation.

## File and reference design

### File format and lifecycle

Use one rich **Document** type in My Files for reflections, questions, lessons, and research. Use resource metadata to identify the document type and show its user-chosen title without an app-specific extension.

Store document content as versioned Tiptap JSON. Include a document schema version and stable block identities that retain meaning after text moves. Resource metadata and identity remain in Explorer. A document is available in any workspace through its resource ID. Copying creates an independent resource and its own document content; renaming or moving preserves identity. Trash makes content unavailable until restoration, and permanent deletion cleans up content and private connection records.

Files are native Documents; plain-text creation, viewing, and conversion are not supported. The Export menu offers **Plain text (.txt)** and **Save as PDF**. Plain text includes readable links. The PDF uses the system print dialog and retains the document’s visual formatting. HTML, Markdown, DOCX, and portable citations can follow later.

### Storing document connections

Keep a canonical document reference mark/node carrying its connection ID and target data. Maintain an indexed connection projection for backlinks, filtering, and access checks. Keep personal references inside their originating Documents and derive the backlink index from accepted Document revisions. Book-side creation inserts the reference in a Document. Provider-supplied editorial references and edition mappings retain their independent provenance. Update document-originated connections consistently with the accepted document revision. Store reading annotations independently. Reconcile references after editing or moving text and require explicit repair when the original selected location is ambiguous or gone.

Existing sync generations may change, so verify how the current book pipeline identifies a durable edition/content version before choosing the final persistence representation. Keep the quotation's exact text even when the source edition becomes unavailable. Source access and availability still govern whether the target can be opened.

## Implementation boundaries

- Explorer owns native document file storage and lifecycle. The authenticated resources router exposes `GET /resources/:id/content` and `PATCH /resources/:id/content` with a base revision. Content is stored with the owning resource, so copies get an independent file, trash gates access, and permanent deletion removes the content.
- Suhuf owns the writing components, selection and citation workflow, source tabs, private annotation features, and connection results. Any new reader behavior shared with other apps belongs in the platform reader.
- Suhuf's server owns annotated reading locations and generic connection queries. Define the common source and location contracts in the platform packages appropriate to their runtime; register public provider integrations through the host. Use public service contracts for document references, resource lifecycle, and book resolution. Decide the atomic document/reference write strategy during detailed design.
- Existing book endpoints remain under `/books`. Reuse their page and division APIs for opening a location through the existing cursor and jump mechanism.
- Reuse the saved Connections layout and per-source positions. An unset list initializes defaults, while a saved empty list stays empty. The server already validates the five-source limit. Add bounded history and server validation for the 50-checkpoint limit when implementing replay.
- Keep the pending linking task and selection browsing state in Suhuf-owned transient state. Integrate interruption guards with the host router, window shell, and native navigation through public APIs. Ordinary source preference and position-saving hooks must not persist selection-mode updates.
- Reuse the shared file tree, tab strip, resize handle, popovers, loader, and error states. Register reusable controls and new states with UI Studio. Place new app-specific code in its owning workspace.

### Persistence and access

Validate document JSON and permitted nodes, marks, size, depth, IDs, and references at runtime. Treat pasted and imported content as untrusted. Constrain links and never render arbitrary user HTML directly. Enforce authenticated resource ownership when resolving either end of a link, listing backlinks, fetching content, saving revisions, or exporting a document. Keep trash and permanent-delete behavior consistent with Explorer's existing contracts. Include annotations and connections in account lifecycle and data export handling.

Use debounced revision-aware saves with serialized requests or equivalent concurrency control. A stale save must not overwrite a newer revision on another device. Preserve an unsaved draft when a save fails, provide retry, and allow the user to resolve a conflict without losing their work. Index connections by both source and destination; update indexes atomically with accepted content or use a durable, recoverable consistency mechanism. Keep result limits and cursors explicit so long documents and connection lists stay usable.

When two devices edit the same revision, the first accepted save advances it. The other editor retains its draft in the browser session and lets the writer review the saved version while editing or downloading their draft. An explicit save after review uses the reviewed revision and checks again for newer changes. Draft recovery after a browser restart and simultaneous co-editing are later extensions.

## Delivery sequence

Start with native documents in the existing My Files workflow, then complete the agreed English book-data preparation stage before Phase 2. Verify the completion criteria for each phase before using it as a dependency in the next. Add relevant tests and UI Studio coverage in the phase that introduces the behavior. Maintain CI-owned checks and let CI execute them under the repository's CI-first validation policy.

| Phase                               | Scope                                                                                                                                                                                                                                              | Completion criteria                                                                                                                                                                                                                                                      |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. Native documents                 | Add Explorer-owned document storage and revisions, then integrate creation, editing, and reopening in Suhuf using Chakra and Tiptap. Define stable block addresses. Add document text and PDF export.                                              | A reader can create a document in an existing folder, write and format notes beside a book, and reopen the saved document. Failed and conflicting saves preserve the draft. Copy, rename, move, trash, and restore follow Explorer's lifecycle.                          |
| 1b. English book data               | Retain Saheeh International and add Ibn Kathir — Abridged as tafsir, share editorial Library/reader metadata. Rub el hizb navigation follows on a separate branch. Preserve multilingual resource identities while enabling English study content. | Only validated editions become readable. Tafsir range jumps and full-source paging work; failed updates preserve the active edition; corrections and withdrawals are handled. Empty API descriptions preserve reviewed copy. Deferred API features remain outside scope. |
| 2. Source links and quotations      | Define source structures, locations, and Quran coverage. Register Quran editions and My Files. Add both document-owned link entry points, isolated selection mode, interruption guards, web links, quotations, and backlinks.                      | Document-to-book and Document-to-Document links resolve with reverse lookups and access at both endpoints. Selection mode preserves normal settings and tab limits. A synthetic provider exercises a different passage kind.                                             |
| 3. Passage chooser and Connections  | Extend the existing passage popover and read-only source tabs with grouped relationship results, filters, and within-source match navigation.                                                                                                      | Choosing a result opens its exact location, preserves both work panes, and supports scrolling the full source. Reopening restores tab state and positions. At the tab limit, replacement requires an explicit choice.                                                    |
| 4. History, annotations, and repair | Add Connections history, private highlights and comments, and reference repair. Complete the account export, deletion, and recovery handling for stored study data.                                                                                | Users can replay a jump, reopen an annotation at its exact location, and identify or repair a changed link. Replay and reverse lookups recheck source access.                                                                                                            |
| 5. Release verification             | Run end-to-end, accessibility, visual, and performance checks on desktop and mobile. Review UI Studio coverage and update Android release versioning when required.                                                                                | The acceptance scenarios pass with representative study data, long sources, both color modes, and keyboard and touch input.                                                                                                                                              |
| 6. Example Suhuf                    | Provide one pre-created **Example Study** workspace per account after the study workflows pass release verification. Populate it with a worked study and short instructions that use the shipped tools.                                            | Users can open the example and try each shipped workflow with meaningful data. Provisioning and navigation pass the example-specific acceptance scenarios below.                                                                                                         |

### Example Study workspace

Make **Example Study** available in the Suhuf workspace list on first use after launch for both new and existing accounts. Open it with an Arabic Quran passage and a worked document in the two work panes. Start Connections on a related location with the Saheeh International translation and a supporting document ready to browse. On mobile, open one focused view and let readers switch to the other views with their positions preserved.

Use one coherent study topic across a small sample folder. Include a reflection, a source comparison, and a question to bring to a teacher. Give the main document a brief **Try it** section that points to real controls and gives readers specific actions to take.

- Select an ayah, see its Arabic and English correspondence, and play its recitation. Open the linked notes and the cited passage from either end.
- Follow a quotation and an attributable editorial reference. Show the exact quoted text, edition, and passage details alongside clearly labeled sample reflections and comments.
- Explore multiple matches in a source, move between them, and use Connections history to return to the prior reading position.
- Reopen a saved highlight and comment. Edit and save a sample note, add a link to selected text, and try the shipped file operations on a practice copy. Use that copy to demonstrate reference repair and download without disrupting the worked study.

Label the workspace and its writing, personal connections, and annotations as example material. Use source text and edition metadata from the registered book providers. Check the study copy and its citations before release.

Provision the workspace and its sample files privately per account using stable template identifiers, account-owned resource IDs, and the same validation and access rules as ordinary workspaces. Record completion durably and make retries safe so an interrupted or concurrent first open produces one complete example. Keep sample files together in My Files, preserve edits on later visits, and let users rename or delete the example. Retain the provisioning marker after deletion so the example stays removed. Leave existing users in their chosen workspace and make the example available from the workspace list.

## Acceptance scenarios

- English book discovery distinguishes content language from translated catalog labels, preserves provider/group/resource and edition identities, and excludes deferred tafsir and supporting-resource integrations. Missing or withdrawn resources cannot appear as ready readers merely because a catalog entry exists.
- Ibn Kathir — Abridged opens at the supplied commentary range containing a selected ayah, identifies its edition and coverage, and supports scrolling beyond that range. Missing commentary is distinguished from a failed text load. A failed import or refresh preserves the previous published edition and checkpoint; source withdrawal is handled explicitly.
- Library and Suhuf book information use the same metadata. Empty provider descriptions preserve reviewed editorial copy and its recorded origin, including for Quran, Saheeh International, and Ibn Kathir.
- A reader chooses any of the 240 rub el hizb divisions and reaches its supplied starting ayah in the free-flow reader. Cover the first and last quarters, boundaries within a surah, invalid division numbers, saved navigation preferences, and the existing hizb navigation on desktop and mobile.
- A new user reads an ayah in Arabic, creates a document in a My Files folder, types ordinary formatted notes, adds a link to selected words, and reopens the saved document after a reload.
- A user selects an ayah, searches and switches chooser categories without moving either work pane or the bottom reader, and chooses a translation to open it at the exact location. They can then scroll through the full edition with lazy paging and virtualization. **Play ayah** starts recitation immediately, while dismissing the chooser leaves playback as it was.
- A user links two files, moves one to a different folder, and finds the relationship from either end. A copy can be edited independently.
- A user selects a book passage, chooses Add to Document, and inserts its reference at the chosen Document's remembered cursor position or at its end. The Document becomes active with the cursor after the link. Selecting the book passage later reveals the citing Document. Book-to-book results come from registered mappings or editorial references.
- A newly registered source with a different passage kind appears in the source picker and works with the same connection and navigation flow. Identical passage numbers in unrelated books produce no correspondence without a registered mapping.
- A quotation retains exact source wording and edition identity. An altered or removed target is surfaced for repair. Editorial translation footnotes remain distinguishable from personal citations.
- A user highlights part of an ayah and adds a private comment, then restores the highlight and location after reopening the workspace.
- A new workspace starts with up to two eligible books outside its work panes, or no tabs when none qualify. User-chosen tabs and reading positions survive reopening, including when the user previously closed every tab. A saved unavailable source shows the dedicated state and is absent from new defaults.
- At the tab limit, an open source still accepts a jump. Opening another source shows checked existing items and asks the user to uncheck one or more. Confirmation closes exactly the chosen items, reports the closing count, and opens the source. Cancel preserves the workspace.
- A file with three matches shows the count in the chooser and opens at **1 of 3**. Arrow controls move through matches, the close icon keeps the reader in place, and Back returns to the actual position before a jump. Reopening restores the private history, capped at 50 checkpoints, and replay rechecks access.
- A user creates a Document without an app-specific extension, downloads readable `.txt` with citations, and exports PDF with formatting.
- Chooser search, selection, formatting, icon tooltips, and link navigation work on desktop and mobile in both color modes. Pending and error states fill their panels.
- Two concurrent edits, a failed save, trash/restore, permanent deletion, and an attempt to access another user's file have deterministic outcomes and preserve privacy.
- A new account and an existing account each receive one private Example Study workspace with working citations, reciprocal links, connected sources, match navigation, history, a highlight, and a comment. Every saved example location resolves to its expected text on desktop and mobile.
- A user follows the example instructions using the live controls and can return to the same reading and writing positions. An interrupted or concurrent provisioning attempt converges on one complete example. Revisiting preserves edits and deleting the example keeps it removed.

Add relevant workspace tests, coverage, Playwright behaviour and visual checks, and performance fixtures for paging, saving, and connection queries. Format changes locally and let CI execute its lint, formatting checks, type checks, builds, and test suites according to AGENTS.md. Review available visual results before accepting changed baselines. Preserve the Quran reader's ordered, complete edition text and existing chapter-decoration safeguards.

## Later extensions

The native document and reference model can support structured questions, scholarly footnotes, numbered bibliographies, citation styles, document outlines, structured comparison tables, teacher review, revision history, collaboration, and cited publication formats. Other later features include workspace-wide search and playback of a selected ayah range. Other Islamic books can integrate by registering providers conforming to the same source and connection standard.

## Phase 2 acceptance scenarios

- A user opens Link for highlighted writing and sees Ayah selected in Chakra Tabs. Entering valid Surah and Ayah numbers saves an edition-independent reference. Switching between Ayah, Source and Web address preserves the selected words. The user can save a URL and follow it through normal browser navigation. Source references retain their separate source identities and access checks.
- A user starts from a book's normal passage popover, chooses an open, existing, or new Document, and receives a source link at the remembered insertion position or the end. Focus and the cursor move to the Document after the link.
- Starting from a Document enters a visibly identified book selection mode. Selecting a passage chooses only the destination. Navigation by surah, other supported types, reference entry, search, and paging remains usable. Playback, annotation, and ordinary Connections actions cannot be triggered through that selection.
- Enter selection mode on an already-open book and verify that it reuses the existing reader and tab. Complete or cancel and restore normal book settings and reading position. At the saved-tab limit, choosing another book or Document in an empty opposite pane remains possible because the preview does not create or replace a saved tab; confirm that all five tabs remain unchanged after cancellation.
- Browse a different surah, change filters or settings, and scroll during selection. No normal preference, position, tab, or history update is persisted. Complete or cancel and verify restoration of the original reading state.
- Exercise ordinary file/book switching, opening another source, closing a participating source, closing the workspace/window, switching apps, URL navigation, and Back/Forward during selection. Keep selecting retains the task. Confirming cancellation restores normal state and executes the requested action once. Cover the supported browser-leave and Android navigation paths.
- A matching ayah selected in Arabic and Saheeh International resolves to edition-specific text under the same canonical ayah. A tafsir result opens its own supplied commentary passage and exposes its covered range. Identical identifiers in unrelated sources do not produce a correspondence.
- A footnote remains attached to its parent ayah, can be used through the Document-link workflow, and appears with the ayah in the bottom reader. No independent cross-book footnote mapping is needed.
- A Document-to-Document selection uses the shared opposite-pane controls and a searchable Document dropdown. Both the note and destination are read-only. Whole Document is the default. Specific location defaults its column to 1, supports text highlighting or line/column input in the full reader, and saves a resource/block address that survives rename and move. Resizing works during book and file selection without changing the saved layout. Confirming or cancelling restores the original pane. Display coordinates do not silently retarget the link.
- The originating Document remains read-only while a book destination is being chosen. Explicit Cancel exits immediately, restores the pane state, and resumes editing. There is no Change source control.
- Following a connection jumps within a full source reader. Scroll beyond the matching passage and load further pages using the main reader's pagination and virtualization behaviour.
- Inserting a quotation retains the exact original wording with its citation. Editing shows Edited quotation; comparison and restoration use the preserved original, and undoing the edit restores exact-quotation status.
- Selecting a translation passage in a work-pane book discovers explicitly mapped Arabic and tafsir sources in the shared Connections popover. Selecting a result jumps within its full reader and leaves any Document citation intact.
- A target changing, entering Trash, being deleted, or becoming inaccessible before confirmation cannot produce an apparently valid saved link. A conflicting Document save preserves its draft and keeps the backlink index consistent with accepted content.

## Decisions to review

The user approved implementing the Phase 2 workflow on `feature/suhuf-citation-placement`. The agreed material above supersedes earlier manual book-to-book creation proposals. Temporary opposite-pane previews are now the selection behavior, including at the saved-tab limit.

- Verify durable book edition/content identities, the imported ruku boundaries, and the atomic or durably recoverable Document/backlink write strategy before finalising persistence.

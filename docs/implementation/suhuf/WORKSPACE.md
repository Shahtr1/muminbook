# Suhuf study workspace

Status: phased implementation plan

## Purpose

Complete the study workflow for books and personal files through a common source and connection standard. A reader should be able to read, select a passage, write a private note in My Files, connect sources, and revisit those connections later. Students, teachers, and scholars can build on the same workflow as their research grows. The Arabic Qur'an (Indo-Pak) and Saheeh International English translation are the first book integrations and acceptance fixtures.

The experience should feel familiar to a person using a word processor or reading an article. Users can write and format text visually without learning Markdown syntax. The interface should reveal advanced tools as the user needs them.

## Current implementation

- The reading adapters support `indopak` and `sahih`. Sahih al-Bukhari and Sahih Muslim are catalog entries without working reading adapters.
- Suhuf already has two resizable work panes, tabs, book navigation, paginated readers, saved reading positions, and a shared My Files tree.
- **New file** in Suhuf creates an editable Document in the selected My Files folder and opens it with revision-aware autosave. Existing text files open in the read-only preview and can be converted into a Document copy.
- Explorer owns file and folder identities, creation, renaming, copying, moving, trash, and restoration. Both Explorer and Suhuf create native Documents using the same resource lifecycle without an extension.
- Trashing a file or folder updates My Files and hides any affected open file tabs, including files in nested folders. Restoring those files makes their saved tabs available again when their slots are still free. Opening a file or book can reuse a slot from Trash while preserving the former tab's saved position.
- Moving a file preserves its open tab and editing position. Copying a file from Suhuf opens the new copy when the workspace has room for another tab. The copy is saved to its destination when the tab limit is reached.
- The bottom panel contains placeholder Debug, Terminal, and Code tabs. Search, Highlights, and Comments also need working content.
- Existing Surah, ayah, and division navigation and Saheeh International editorial footnotes provide a starting point for source connections.

## Proposed product experience

### 1. Read and write

Start with one book open and the bottom panel collapsed with a small set of compatible book tabs, selected from configurable catalog defaults. Keep the existing resizable workspace and Suhuf's appearance.

1. Open a book through Library and navigate using that book's existing controls.
2. Use **New file** in My Files to create a blank document. Ask for a file name and use the current folder when one is selected.
   Documents and folders share one name space within a folder. Creation, renaming, and moving reject a name already used by either kind of active item. Copying and individual restoration choose a numbered name when needed. Items in Trash do not reserve active folder names.
3. Open the document in the other pane when a book is already open. The reader and document can exchange pane positions. Preserve both tabs and their reading or editing positions when the user changes focus, switches tabs, or reopens Suhuf.
4. Provide a compact toolbar with common formatting, font family and size, lists, find and replace, Go to line, text alignment and direction, and undo/redo. Collapse complete tool groups in priority order as space narrows. Show line numbers at 80% of the row text size (minimum 10px), emphasize the caret's line using the theme's primary text color, and show subtle alternating rows by default. View controls toggle numbers and shading. The status bar shows the caret’s line and column.

5. Limit each document to 300 logical lines by default. The database-backed **Admin → Config** setting determines this limit for both editor and save validation. Visual wrapping depends on the pane width and does not consume additional stored lines. Seven product limits are administered there; settings changes are audited and use revision checks to prevent concurrent overwrites. Lowering a limit preserves existing data and tabs; open clients receive updated limits on reload.
6. Save changes automatically and show saving, saved, and retry states. Show a clear way to rename a document and locate it in My Files.

On desktop, the panes sit left and right. On mobile, the split orientation is top and bottom, with one focused reading or writing view available at a time. Returning to the other view restores its position. The touch selection, keyboard, and formatting controls must work on mobile and Android.

### 2. Link and quote sources

Writing remains free-form. The reader can select a passage, words within it, or text in a supported file. The writer can select their own text to choose a source at any time.

- **Add link** connects a selected location in a book or file to a location in any supported book or file. Use a selected passage from an open source, or choose another source and then its location. Links originating in an immutable book are stored as separate private connection records.
- **Insert quotation** copies the exact selected source wording into the document with a citation to the original. Keep the source edition and location available to inspect.
- Following a citation or saved source link opens its exact location in the bottom reader. Both work panes keep their tabs and positions. Opening a source for active study or editing remains an explicit work-pane action.
- Selecting a link shows its source details, supports changing or removing the link, and surfaces a warning when it needs repair.

Use the common source and connection standard below for all selection, quotation, linking, and navigation actions. The Quran source adapter can map its existing global ayah identities to shared passage identities. Every quotation and annotation retains its exact edition and original location.

Users should be able to distinguish a quotation, the translation of a quotation, an editorial footnote, and their own commentary. Personal notes and links remain private by default.

### 3. Passage chooser

Selecting an ayah or another supported passage in a work pane opens Suhuf's shared popover, anchored to the selection. The popover has a maximum height. Its results scroll below the audio action, search field, and category tabs.

- Show **Play ayah** first when the source has recitation for the selected ayah. Activating it starts playback immediately in the existing sidebar rail using the selected reciter. The first release plays one ayah at a time.
- Place Chakra Tabs inside the shared popover. Use grid, book, and folder icons for All connections, Books, and My Files. All opens by default and groups results by source kind. Give each icon a tooltip, accessible name, and visible selected state.
- Search filters accessible connections for the current selection by source title, file name, or excerpt. The query survives category changes. The first release scopes search to the Connections popover.
- Group results by source and show its match count. Include excerpts and label the relationships clearly, for example **Same ayah**, **Referenced by the source**, or **Your note**. A backlink opens the location in an accessible file or book that linked to the selection.
- Selecting a passage, browsing categories, and dismissing the popover preserve both work panes, bottom readers, and playback. Choosing a result moves the bottom reader. Choosing the audio action changes playback.

### 4. Bottom panel (Connections)

Replace the placeholder tabs with up to five source tabs per workspace, counting books and files together. When Connections initializes, choose up to two eligible, accessible books from catalog preferences. Exclude books already open in the work panes. If none qualify, start with an empty tab list and the Add sources action. Save the initial choice once, including an empty list. Users can later add books that are open in their work panes.

Reuse the shared Suhuf popover and the existing multi-select checklist pattern for the source picker. Give the searchable books and files list a maximum height and show which sources already have tabs. Persist the user's ordered tabs, selected tab, expanded state, size, and each source's reading position per workspace. Restore the user's choices, including a deliberately empty tab list.

Choosing a result or following a source link expands Connections, activates the destination tab, and jumps to the verified location. If the tab is missing, add it and save the new list. At five tabs, a new destination opens a replacement chooser listing the five current tabs as radio options. Begin with no option selected. Replace the chosen tab after confirmation. Cancel keeps the original tabs and positions. The same limit applies when adding through the source picker or reopening a source from history. Existing tabs can still be opened directly at the limit.

Each tab opens a full, independently scrollable, read-only reader. Reuse the work reader's book rendering, cursor paging, and virtualization so users can read above and below the connected location. Use the shared rich-text rendering for files, including headings, quotations, and citations. The reading surface has no toolbar, passage-selection actions, or editing controls. Keep tab and match actions in the panel header. When a source has no match for the current work-pane selection, keep its last content and reading position.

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
| Opening and reading             | Open the resolved location with the provider's own navigation, return an excerpt for the chooser, and page the full source.  |
| Recitation (optional)           | Resolve a playable ayah for the existing rail when the selected source supports recitation.                                  |
| Correspondence (optional)       | Publish canonical passage identities or explicit edition-to-edition location mappings.                                       |
| Editorial references (optional) | Supply attributable directed references in the standard connection format.                                                   |

The frontend and server share validated, versioned source descriptors, location addresses, connection types, and result shapes. Each provider advertises supported operations such as reading, writing, linking, annotations, recitation, or mapping. A new book registers its metadata, location rules, and provider. A new file format registers its own location and rendering rules. The common editor, bottom panel, source picker, and connection service consume these contracts.

### Locations and relationships

A location address identifies an accessible source, its edition or revision, a provider-defined passage kind, and a stable location ID. A location may represent an ayah, hadith, chapter, paragraph, file block, or another registered passage type. For a text selection, preserve the range in the source text, exact selected text, and nearby context for resolving edits. Store multi-location selections as ordered segments. Stable identities resolve the saved target. Labels, page numbers, and paths help the user identify it.

All connections use one logical model with a stable relationship ID, origin location, destination location, relationship type, provenance, and access rules. Support book-to-book, book-to-file, file-to-book, and file-to-file connections, including locations in the same source. A provider may supply connections as data or resolve them through a validated mapping, and personal connections are stored as user-owned records.

| Relationship           | Meaning and creation rule                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Personal link          | A user-created relationship between two locations. The user can edit or delete it.                                                                         |
| Quotation              | A link from an inserted quotation to its original location, with the exact wording and source edition preserved.                                           |
| Editorial reference    | A directed citation or cross-reference supplied by an attributable source or verified editorial dataset.                                                   |
| Edition correspondence | Locations mapped to the same canonical passage identity or through an explicit version-aware alignment. Correspondence can be one-to-many or many-to-many. |

Resolve incoming and outgoing connections for a selected location. Return authorized results grouped by source for the chooser, with stable ordering and exact destination addresses for match navigation. Preserve relationship direction for citations and personal links, with reverse traversal presented as a backlink. Highlighting and comments use the same location addresses and remain separate private annotation records.

### Connection rules

1. Every connection has two independently verifiable addresses. Resolve each with its source provider and enforce access at both ends before returning content or metadata.
2. Identity equality is meaningful within its declared source or canonical namespace. Two books having the same page, chapter, or passage number does not establish a relationship.
3. Cross-edition matching requires a canonical namespace shared by those editions or an explicit mapping with provenance. Passage wording, titles, or approximate similarity alone cannot establish a verified correspondence.
4. Preserve the exact edition and quoted wording. A quotation spanning several passages stores their ordered locations. A source update, ambiguous selection, or deleted location must surface its actual status and allow repair when possible.
5. A source without editorial links or mappings is still linkable through user-created connections. The chooser can return an empty result while the bottom reader retains its current content and position.
6. Keep the common connection query, rendering, navigation, access, and repair behavior independent of passage kind. Providers implement source-specific rules and report unsupported operations explicitly.
7. Personal relationships are private and coexist with independently attributable editorial references. Reverse lookups never expose unauthorized material. Renaming or moving a file preserves its identity; trash temporarily hides it; permanent deletion updates affected connections and removes inaccessible content from results.

### Initial integrations

The Quran provider can expose a namespaced canonical ayah identity using the existing global ayah UUID. The Indo-Pak Arabic edition and Saheeh International translation register their own edition addresses and map to that identity. The translation's editorial footnotes retain their attribution and wording. A future hadith provider can use a collection-specific stable narration identity and register explicit mappings or editorial references when supplied by its sources. The native document provider uses Explorer resource IDs and stable document blocks.

These examples exercise the common contracts. Acceptance checks must also register a synthetic book with a different passage kind and a file provider, and verify new-source discovery, personal links, editorial references, backlinks, navigation, and an empty result without a cross-source mapping. Adding a compatible provider must require no change to the Suhuf connection engine or bottom-panel implementation.

## File and reference design

### File format and lifecycle

Use one rich **Document** type in My Files for reflections, questions, lessons, and research. Use resource metadata to identify the document type and show its user-chosen title without an app-specific extension.

Store document content as versioned Tiptap JSON. Include a document schema version and stable block identities that retain meaning after text moves. Resource metadata and identity remain in Explorer. A document is available in any workspace through its resource ID. Copying creates an independent resource and its own document content; renaming or moving preserves identity. Trash makes content unavailable until restoration, and permanent deletion cleans up content and private connection records.

Files are native Documents; plain-text creation, viewing, and conversion are not supported. The Export menu offers **Plain text (.txt)** and **Save as PDF**. Plain text includes readable links. The PDF uses the system print dialog and retains the document’s visual formatting. HTML, Markdown, DOCX, and portable citations can follow later.

### Storing document connections

Keep a canonical document reference mark/node carrying its connection ID and target data. Maintain an indexed connection projection for backlinks, filtering, and access checks. Store personal connections originating from books or other immutable sources independently of document content. Update document-originated connections consistently with the accepted document revision. Store reading annotations independently. Reconcile references after editing or moving text and require explicit repair when the original selected location is ambiguous or gone.

Existing sync generations may change, so verify how the current book pipeline identifies a durable edition/content version before choosing the final persistence representation. Keep the quotation's exact text even when the source edition becomes unavailable. Source access and availability still govern whether the target can be opened.

## Implementation boundaries

- Explorer owns native document file storage and lifecycle. The authenticated resources router exposes `GET /resources/:id/content` and `PATCH /resources/:id/content` with a base revision. Content is stored with the owning resource, so copies get an independent file, trash gates access, and permanent deletion removes the content.
- Suhuf owns the writing components, selection and citation workflow, source tabs, private annotation features, and connection results. Any new reader behavior shared with other apps belongs in the platform reader.
- Suhuf's server owns annotated reading locations and generic connection queries. Define the common source and location contracts in the platform packages appropriate to their runtime; register public provider integrations through the host. Use public service contracts for document references, resource lifecycle, and book resolution. Decide the atomic document/reference write strategy during detailed design.
- Existing book endpoints remain under `/books`. Reuse their page and division APIs for opening a location through the existing cursor and jump mechanism.
- Extend Suhuf's saved layout schema and default config to persist source tabs by stable registered source identity, per-tab reading positions, and bounded history. Initialize eligible defaults when no Connections config exists, including for old placeholder tabs. Store an explicit initialized state so an empty saved list stays empty. Validate the five-tab and 50-checkpoint limits on the server.
- Reuse the shared file tree, tab strip, resize handle, popovers, loader, and error states. Register reusable controls and new states with UI Studio. Place new app-specific code in its owning workspace.

### Persistence and access

Validate document JSON and permitted nodes, marks, size, depth, IDs, and references at runtime. Treat pasted and imported content as untrusted. Constrain links and never render arbitrary user HTML directly. Enforce authenticated resource ownership when resolving either end of a link, listing backlinks, fetching content, saving revisions, or exporting a document. Keep trash and permanent-delete behavior consistent with Explorer's existing contracts. Include annotations and connections in account lifecycle and data export handling.

Use debounced revision-aware saves with serialized requests or equivalent concurrency control. A stale save must not overwrite a newer revision on another device. Preserve an unsaved draft when a save fails, provide retry, and allow the user to resolve a conflict without losing their work. Index connections by both source and destination; update indexes atomically with accepted content or use a durable, recoverable consistency mechanism. Keep result limits and cursors explicit so long documents and connection lists stay usable.

When two devices edit the same revision, the first accepted save advances it. The other editor retains its draft in the browser session and lets the writer review the saved version while editing or downloading their draft. An explicit save after review uses the reviewed revision and checks again for newer changes. Draft recovery after a browser restart and simultaneous co-editing are later extensions.

## Delivery sequence

Start with native documents in the existing My Files workflow. Verify the completion criteria for each phase before using it as a dependency in the next. Add relevant tests and UI Studio coverage in the phase that introduces the behavior.

| Phase                               | Scope                                                                                                                                                                                                   | Completion criteria                                                                                                                                                                                                                             |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Native documents                 | Add Explorer-owned document storage and revisions, then integrate creation, editing, and reopening in Suhuf using Chakra and Tiptap. Define stable block addresses. Add document text and PDF export.   | A reader can create a document in an existing folder, write and format notes beside a book, and reopen the saved document. Failed and conflicting saves preserve the draft. Copy, rename, move, trash, and restore follow Explorer's lifecycle. |
| 2. Source links and quotations      | Define the source and location contracts, register the existing Quran editions and My Files, and add link creation, exact quotations, and backlinks.                                                    | All supported book and file pairings resolve in both directions with access enforced at each endpoint. A synthetic provider exercises a different passage kind through the same contracts.                                                      |
| 3. Passage chooser and Connections  | Add grouped results, filters, scoped search, and ayah playback. Replace placeholder tabs with persistent, paged read-only source tabs and match navigation.                                             | Choosing a result opens its exact location, preserves both work panes, and supports scrolling the full source. Reopening restores tab state and positions. At the tab limit, replacement requires an explicit choice.                           |
| 4. History, annotations, and repair | Add Connections history, private highlights and comments, and reference repair. Complete the account export, deletion, and recovery handling for stored study data.                                     | Users can replay a jump, reopen an annotation at its exact location, and identify or repair a changed link. Replay and reverse lookups recheck source access.                                                                                   |
| 5. Release verification             | Run end-to-end, accessibility, visual, and performance checks on desktop and mobile. Review UI Studio coverage and update Android release versioning when required.                                     | The acceptance scenarios pass with representative study data, long sources, both color modes, and keyboard and touch input.                                                                                                                     |
| 6. Example Suhuf                    | Provide one pre-created **Example Study** workspace per account after the study workflows pass release verification. Populate it with a worked study and short instructions that use the shipped tools. | Users can open the example and try each shipped workflow with meaningful data. Provisioning and navigation pass the example-specific acceptance scenarios below.                                                                                |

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

- A new user reads an ayah in Arabic, creates a document in a My Files folder, types ordinary formatted notes, adds a link to selected words, and reopens the saved document after a reload.
- A user selects an ayah, searches and switches chooser categories without moving either work pane or the bottom reader, and chooses a translation to open it at the exact location. They can then scroll through the full edition with lazy paging and virtualization. **Play ayah** starts recitation immediately, while dismissing the chooser leaves playback as it was.
- A user links two files, moves one to a different folder, and finds the relationship from either end. A copy can be edited independently.
- A user connects a passage in one book directly to another book or to a file, then follows the relationship from either endpoint. The original book text remains intact.
- A newly registered source with a different passage kind appears in the source picker and works with the same connection and navigation flow. Identical passage numbers in unrelated books produce no correspondence without a registered mapping.
- A quotation retains exact source wording and edition identity. An altered or removed target is surfaced for repair. Editorial translation footnotes remain distinguishable from personal citations.
- A user highlights part of an ayah and adds a private comment, then restores the highlight and location after reopening the workspace.
- A new workspace starts with up to two eligible books outside its work panes, or no tabs when none qualify. User-chosen tabs and reading positions survive reopening, including when the user previously closed every tab. A saved unavailable source shows the dedicated state and is absent from new defaults.
- At five tabs, an open source still accepts a jump. Opening a sixth prompts for a single replacement. Confirm replaces exactly the chosen tab and persists the result. Cancel leaves the workspace as it was.
- A file with three matches shows the count in the chooser and opens at **1 of 3**. Arrow controls move through matches, the close icon keeps the reader in place, and Back returns to the actual position before a jump. Reopening restores the private history, capped at 50 checkpoints, and replay rechecks access.
- A user creates a Document without an app-specific extension, downloads readable `.txt` with citations, and exports PDF with formatting.
- Chooser search, selection, formatting, icon tooltips, and link navigation work on desktop and mobile in both color modes. Pending and error states fill their panels.
- Two concurrent edits, a failed save, trash/restore, permanent deletion, and an attempt to access another user's file have deterministic outcomes and preserve privacy.
- A new account and an existing account each receive one private Example Study workspace with working citations, reciprocal links, connected sources, match navigation, history, a highlight, and a comment. Every saved example location resolves to its expected text on desktop and mobile.
- A user follows the example instructions using the live controls and can return to the same reading and writing positions. An interrupted or concurrent provisioning attempt converges on one complete example. Revisiting preserves edits and deleting the example keeps it removed.

Add relevant workspace tests, coverage, Playwright behavior and visual checks, and local performance fixtures for paging, saving and connection queries. Run repository formatting, lint, type checks and relevant builds when implementing. Preserve the Quran reader's ordered, complete edition text and existing chapter-decoration safeguards.

## Later extensions

The native document and reference model can support structured questions, scholarly footnotes, numbered bibliographies, citation styles, document outlines, structured comparison tables, teacher review, revision history, collaboration, and cited publication formats. Other later features include workspace-wide search and playback of a selected ayah range. Other Islamic books can integrate by registering providers conforming to the same source and connection standard.

## Decisions to review

- If we add a shortcut to create a new document from a selection, should it start blank or offer to insert a link or quotation? The proposed writing flow lets the user add a link or quotation from inside the document.

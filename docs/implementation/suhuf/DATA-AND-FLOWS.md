# Suhuf database and connection flows

[Implementation plan](README.md) · [Workspace design](WORKSPACE.md) · [Books and admin](BOOKS-AND-ADMIN.md)

This design covers the parts of Muminbook that Suhuf uses to read sources, write personal documents, open links, and recover a workspace. The existing collections and the proposed additions are identified below. The first delivery keeps the current Quran and translation data and adds editable notes, links, and a read-only connections panel.

## What MongoDB holds today

| Existing storage                        | What it holds                                                                                        | Role in Suhuf                                                                                           |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Explorer resources                      | Owners, folders, files, names, parent IDs, trash state, and optional file URLs                       | The existing resource ID identifies a file, whether it appears in Explorer or Suhuf.                    |
| `Suhuf` and Quran reading preferences   | Saved workspaces, active tabs, layout, and reading preferences                                       | Restore the workspace and reading experience.                                                           |
| `readings`                              | The catalog behind `/books`, including cover and description                                         | The existing `uuid` identifies the selectable book or edition. Some entries have catalog metadata only. |
| `quran_synced_ayat`                     | Quran Foundation Arabic text, ordered words, divisions, recitation URLs, and available audio timings | The Arabic reader uses the published import.                                                            |
| `quran_sync_state` and `quran_sync_run` | The published generation and sync checkpoint, plus operation and verification status                 | The first import, refresh, withdrawal, and Admin workflow.                                              |
| `surahs` and `juz`                      | Division names and catalog identities                                                                | Navigation labels and existing book API responses.                                                      |
| `quran_content`                         | Aligned Quran content. The current seeded text is Sahih International, stored by source and ayah ID  | Serve a translation of the same ayah from its own edition.                                              |

The current file preview reads text from a file URL. The model below adds a place to save and revise Suhuf-native notes while keeping their existing Explorer identity. [Resource model](../../../packages/explorer/server/models/resource.model.ts) · [Current file preview](../../../packages/suhuf/src/components/workspace/FilePreview.tsx) · [Book catalog model](../../../packages/backend/src/features/books/models/book.model.ts) · [Quran sync model](../../../packages/backend/src/features/books/models/quran-sync.model.ts)

## Proposed relationships

Solid edges show the main read and write relationships. A note link record and its text are embedded in the same study document. The planned entries and editorial references are introduced when their sources are ready.

```mermaid
flowchart LR
  subgraph Personal[Personal study]
    User[Account] -->|owns| Resource[Explorer resource]
    User -->|owns| Workspace[Suhuf workspace]
    Workspace -->|remembers open file IDs| Resource
    Resource -->|one editable document for a note| Document[Study document]
    Document -->|embeds| Block[Ordered blocks with stable IDs]
    Document -->|embeds| Link[Links with stable IDs]
    Block -->|inline mark points to link ID| Link
  end
  subgraph Library[Published sources]
    Catalog[Readings catalog] --> Arabic[Quran synced ayat]
    Catalog --> Translation[Aligned Quran translations]
    Catalog --> Entries[Tafsir and hadith entries]
    Catalog --> Sections[Book contents and sections]
    Sync[Quran sync state] -->|active generation| Arabic
    SyncRun[Quran sync run] -.->|shares sync identity| Sync
    Sections -->|start at a readable item| Entries
    SurahJuz[Surah and Juz catalogs] -->|label Quran divisions| Arabic
    Editorial[Editorial references] -->|citations or coverage| Entries
  end
  Workspace -->|remembers open edition IDs| Catalog
  Link -->|book destination| BookTarget[Edition and location]
  BookTarget --> Catalog
  BookTarget -->|map to shared meaning| Passage[Stable passage reference]
  Arabic -->|same ayah IDs| Passage
  Translation -->|same ayah IDs| Passage
  Editorial -->|relates to a passage or ayah range| Passage
  Link -->|file destination| FileTarget[Resource ID and optional block ID]
  FileTarget --> Resource
  FileTarget -.->|optional location| Block
```

### Collections, fields, and ownership

| Record                     | Key fields                                                                                                                  | Owner and delivery                                                                                                                                                            |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Explorer resource**      | `_id`, `userId`, `parent`, `name`, `type`, `path`, `deleted`, `fileUrl`, `contentType`                                      | Explorer already owns the folder tree and file access. Add a way to distinguish native study documents from file URLs. A rename or move preserves `_id`.                      |
| **Study document**         | `_id` equal to the resource ID, `ownerId`, `schemaVersion`, `revision`, `blocks`, `links`, `updatedAt`                      | Proposed Explorer storage for editable files. The server assigns `ownerId` from the resource. Suhuf supplies editing and link interactions through the public file interface. |
| **Document block**         | `id`, `type`, ordered inline content, and supported formatting                                                              | Embedded in the study document. Headings and paragraphs have stable IDs. Text marks can carry a `linkId`.                                                                     |
| **Note link**              | `id`, `anchorType`, typed `target`, server-derived `targetKey`, optional supported citation details                         | Embedded in the study document. A link on selected text is associated with its inline mark. A whole-file link uses the same target shape and has no text selection.           |
| **Workspace state**        | `userId`, title, work-pane tabs and sizes, saved positions, Connections tabs, and active tab                                | Existing Suhuf storage. Extend it with selected and pinned sources. A workspace stores references to files and books.                                                         |
| **Catalog edition**        | Existing `uuid`, label and cover, plus proposed content kind, language, attribution, and availability                       | Books backend. Each selectable edition has its own stable ID. An Arabic Quran verse and an English translation entry can share the same passage reference.                    |
| **Book section and entry** | Proposed `editionId`, `sectionId`, `parentSectionId`, `entryId`, sort order, supplied citation, content                     | Books backend when adding tafsir and hadith. Order and IDs come from the supplied edition. Sections can nest and point to their first readable entry.                         |
| **Editorial reference**    | Proposed source and destination reference, relation type, attribution, supplied citation, and optional inclusive ayah range | Books backend. A tafsir entry covering a range or a hadith cross-reference is curated and published with its provenance. Personal links remain in personal documents.         |

Keep the Arabic Quran, recitation, and Sahih International paths intact in the first delivery. The Books backend can resolve new content types through the same reader-facing operations for contents, location resolution, and reading pages. Tafsir and hadith entries can share the common fields above while retaining source-specific details, such as a hadith citation and numbering scheme.

Add personal reading annotations in a later delivery. An annotation records its owner, edition, and passage, plus a range and selected quote for marks on specific words. It can carry a highlight, a comment, or both. The reader uses the saved location to reopen the annotation and displays it over the published text. Inline links in personal files stay in the study document that owns them.

### Which ID to use

An inline link needs both the **destination to open** and a **reference to match**. For example, a link created in the Arabic reader opens that edition at Quran 2:142. Its reference also lets Suhuf find a Sahih translation, a tafsir entry covering the ayah, and notes linked directly to it. The import generation determines the text currently published. The user's reference survives a later import.

| Selected target                  | Destination saved with the link                                                                          | Matching key example                |
| -------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Ayah                             | Chosen Quran edition and stable ayah reference. The reader resolves the numeric ayah ID used for paging. | `quran:ayah:2:142`                  |
| Surah or Juz                     | Chosen Quran edition and the division type and number. The reader resolves its opening ayah.             | `quran:surah:2` or `quran:juz:2`    |
| Hadith, tafsir entry, or chapter | Edition and stable entry or section ID, with the supplied citation when available                        | `book:<editionId>:entry:<entryId>`  |
| Whole file                       | Explorer resource ID                                                                                     | `file:<resourceId>`                 |
| Heading or paragraph             | Explorer resource ID and stable block ID                                                                 | `file:<resourceId>:block:<blockId>` |

Exact quotations can also carry a source edition, citation, and text location where applicable. A link into a paragraph uses the paragraph ID. An exact word selection inside a destination paragraph can later include a range and quote tied to that revision. A wrapped visual line changes with screen width, so it does not serve as a saved address.

### Example of one saved link

In this illustration, the note contains the words **look up this passage** and the user linked those words to Al-Baqarah 2:142 while reading the Arabic Quran. `uthmani` is the existing catalog source key used by the reader. The example block shows a link mark and its matching embedded record.

```json
{
  "_id": "file-study-note",
  "ownerId": "user-1",
  "schemaVersion": 1,
  "revision": 8,
  "blocks": [
    {
      "id": "paragraph-3",
      "type": "paragraph",
      "content": [
        { "text": "I want to " },
        { "text": "look up this passage", "linkId": "link-1" },
        { "text": " before the next lesson." }
      ]
    }
  ],
  "links": [
    {
      "id": "link-1",
      "anchorType": "inline",
      "targetKey": "quran:ayah:2:142",
      "target": {
        "type": "book",
        "editionId": "uthmani",
        "reference": { "type": "ayah", "surah": 2, "ayah": 142 }
      }
    }
  ]
}
```

## Flow 1. Write a note and attach a source

```mermaid
sequenceDiagram
  actor Reader
  participant Editor as Pane with the note
  participant Source as Other pane with the source
  participant API as Application backend
  participant DB as MongoDB
  Reader->>Editor: Select words and choose Add link
  Editor->>Source: Suggest the currently open book or file
  opt Reader chooses another source
    Reader->>Source: Pick an accessible book or file
    Source->>API: Open source and obtain its contents
    API->>DB: Read authorized file or published source
    DB-->>API: Source data
    API-->>Source: Source opens beside the note
  end
  Reader->>Source: Inspect and confirm an ayah, division, entry, or file location
  Source-->>Editor: Return chosen destination
  Editor->>API: Save blocks and links with the expected revision
  API->>DB: Check owner and target, then save one new revision
  alt Revision is current
    DB-->>API: Updated document
    API-->>Editor: Updated revision and link
  else Document changed elsewhere
    DB-->>API: No revision match
    API-->>Editor: Conflict with current revision
    Editor-->>Reader: Preserve draft and offer review
  end
```

1. A user can start writing with an empty file. Adding a link preserves their selected words and draft. They can use a source already open in the other pane, or pick a different book or file. The note and source panes are left and right on desktop or top and bottom on mobile, with the note in either position.
2. Each source supplies its own navigator. A Quran source can select an ayah, Surah, or Juz. Tafsir and hadith can supply their own contents. A file can link to the whole file, a heading, or a paragraph.
3. The link is saved as part of the note revision. Validate that each inline link ID resolves, that the destination is valid and readable, and that source-file access allows editing. A retry of the same save should recognize its existing revision or return the current revision while retaining the draft. Reusing the link ID avoids duplicate entries.
4. Keep the chosen source in its pane after confirming the link. The user can continue checking the source and writing. Save the link when the user confirms the destination.

## Flow 2. Follow a link or find connections from a book

```mermaid
sequenceDiagram
  actor Reader
  participant Pane as Work pane with a book or note
  participant Panel as Read-only Connections panel
  participant API as Application backend
  participant DB as MongoDB
  alt Reader clicks an inline link
    Reader->>Pane: Follow saved link
    Pane->>Panel: Open or reuse the specific destination tab
    Panel->>API: Resolve destination and load around its anchor
    API->>DB: Read published edition or authorized file
    DB-->>API: Authorized content
    API-->>Panel: Window, anchor, and page cursors
  else Reader selects an ayah or other source location
    Reader->>Pane: Select passage
    Pane->>Panel: Show connections for the passage reference
  end
  Panel->>API: Request first page of related results
  API->>DB: Find exact targets and applicable broader scopes
  API->>DB: Check file permissions and published sources
  DB-->>API: Accessible candidates
  API-->>Panel: Visible results and a result cursor
  opt Reader scrolls the open destination
    Panel->>API: Request earlier or later content
    API-->>Panel: Ordered page for the same document or edition revision
  end
```

**Direct link.** A saved link to Arabic Quran 2:142 resolves to the edition chosen by the writer and opens around ayah ID `149`. The Connections panel can use the existing `atUuid` entry point and fetch more with `beforeUuid` and `afterUuid`. Keep the original note and book in their work panes. If the destination is a file, show the saved block in read-only form and provide an explicit action to open it in an editor. [Current reading pagination](../../../packages/platform/web/src/reading/api/readingPagesOptions.ts)

**Connections.** Selecting 2:142 asks for visible links to the exact reference. The proposed default shows exact notes first and offers related notes under the containing Surah and Juz. Aligned translations can resolve the same ayah ID directly. Tafsir coverage and other published references appear with their relationship and citation. The results list can show a closed book or file without opening it. A click on a result opens that destination.

**Tabs and scrolling.** Give a new workspace one or two default book tabs. Each source tab identifies an opened book or file. Users can close the defaults, re-add them, or add more books and files. Save their chosen tabs so the defaults are offered only on initial setup. A single temporary destination tab is the proposed default for repeated link clicks. The reader underneath the tab is a full source, with its own scroll position and paging. The connections list has a separate cursor. Book virtualization renders visible content and nearby rows. For a long note, load an ordered block window around the anchor and keep its visible text position stable when older blocks prepend. Tie file cursors to a document revision. If it changes, resolve the same block in the new revision and reload from that location. Use the same principle for a book publication change.

### API responsibilities

| Operation                       | Request and response                                                                                                                                                                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Save a note in Explorer         | Receive the resource ID, expected revision, blocks, and link records. Validate and save the new revision. Return the current revision on conflict so the editor can keep the draft available.                                            |
| Open a linked file in the panel | Receive the resource ID and optional block anchor. Validate read access and return the title, relevant blocks, document revision, and page cursors. Use the file's normal writable view if the user explicitly opens it in a work pane.  |
| Open a linked book in the panel | Receive the edition ID and passage or section reference. Resolve its opening location and return ordered content plus cursors. Use the existing Books API for Quran navigation.                                                          |
| List connections in Suhuf       | Receive a typed passage or file target and a result cursor. Validate the target and return visible notes, editorial references, and aligned editions with their scope and relationship labels. Fetch a source's full text when it opens. |

Explorer owns file access and content persistence, Books resolves published locations, and Suhuf owns the study context and bottom-panel actions. The host composes their public interfaces. The browser receives display-ready references and uses the same reference type when opening a source from Contents or from a note.

## How a link is found in both directions

Save the note text and its link records in one revisioned document at first. The inline link mark stores the link ID. The embedded link record stores the destination and the target key. This gives the database one place to check which links exist after a save, edit, or removal.

| Lookup                               | Starting record and index                                                                                                                                                                                                                                                  |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open or save a note                  | Study document `_id`, scoped by the owner and the resource access check. Update with the expected revision.                                                                                                                                                                |
| Resolve an inline link               | Find the accessible study document by file ID, then its embedded link by ID.                                                                                                                                                                                               |
| Find personal links to a reference   | Use a candidate compound index on `ownerId`, `links.targetKey`, and `_id` in the private-only first delivery. Verify the query plan on representative data. Return one result per note with the matching links available in that result. Page the notes in a stable order. |
| Resolve a published book location    | Use the existing edition and Quran indexes. For later tafsir and hadith, index stable entry identity and ordering within an edition.                                                                                                                                       |
| Find a tafsir entry covering an ayah | Match the ayah's ordered ID against the start and end of a published coverage range. A range stays as one record, even if it applies to many ayat.                                                                                                                         |

Use Explorer to validate access to both the source file and any file destination before returning a result. Exact and broader matches can hit the same note. Group them by file and retain their distinct labels. Check access before returning titles, excerpts, or counts. A cached owner value can narrow candidate records. Explorer remains authoritative for permissions and trash state.

Use a bounded document size for the first version, with a clear save limit and draft preservation. That version can page an individual note to the client even while storing it as one MongoDB document. If long manuscripts or shared research make that storage shape a bottleneck, introduce ordered block storage or a derived link lookup measured against those workloads. Keep existing file, block, and link IDs so navigation can carry forward.

### Edits, deletion, and source changes

| Event                                     | Expected outcome                                                                                                                                                                                                     |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rename or move a file                     | Its Explorer ID stays the same. Existing links resolve to the same file.                                                                                                                                             |
| Remove linked words or delete a link      | The saved note revision removes the inline link and its reverse lookup entry together.                                                                                                                               |
| Move a heading or paragraph               | Keep its block ID so incoming links still land on it.                                                                                                                                                                |
| Delete a linked paragraph                 | Keep the incoming link identifiable and offer repair. Open the authorized file when available and explain that the original location is missing.                                                                     |
| Move a file to Trash or restore it        | Hide trashed files from connection results. Restore the links when the file becomes visible again.                                                                                                                   |
| Permanently delete a file                 | Remove its saved body and outgoing links as part of deletion cleanup. Links from other files can be repaired by their owners when the target is unavailable. Include study documents in account export and deletion. |
| Arabic Quran refresh or source withdrawal | Resolve the same stable reference in the current publication. An unavailable source shows a clear state and preserves the original citation for later resolution.                                                    |

## What we can remove or consolidate

| Candidate                                        | What is present today                                                                                                                                                            | Removal point                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Debug, Terminal, and Code placeholder tabs       | Sample content in the bottom pane                                                                                                                                                | Replace the sample tab labels and content with book and file tabs. Reuse the panel frame, resize behavior, and tab controls. [Bottom panel](../../../packages/suhuf/src/components/workspace/BottomPanelWithHeader.tsx)                                                                                                                                                                                           |
| Label-only Comments and Highlights views         | The current components display only the words Comments and Highlights                                                                                                            | Replace the placeholder views with working annotations. Readers can highlight selected text and attach a private comment to the highlight or passage. [Reading sidebar](../../../packages/suhuf/src/components/sidebar/ReadingSidebarPanel.tsx)                                                                                                                                                                   |
| Label-only Search view                           | The Search entry displays a label without an input or results                                                                                                                    | Build working search across readable sources and personal files. Keep the existing book contents, division filter, and Explorer file tree available. [Search view](../../../packages/suhuf/src/components/sidebar/SearchSidebarContent.tsx)                                                                                                                                                                       |
| Old Sahih and standalone Quran audio model files | A repository reference check found their model declarations and exports only. Sahih reads use `quran_content`, and current recitation comes from the synced Arabic ayah records. | Verify build and real reading and audio coverage, then remove the unused model files in a cleanup change. Database collection retirement is a separate operation after checking deployed usage and stored data. [Old Sahih model](../../../packages/backend/src/features/books/models/sahih-international.model.ts) · [Old audio model](../../../packages/backend/src/features/books/models/quran-audio.model.ts) |
| Read action for catalog-only books               | Bukhari and Muslim have metadata and cover records. The current reading service serves the Quran and aligned content.                                                            | Show only usable sources in the reference picker. Expose full book reading when its text, contents, and paging have been published. [Catalog seed](../../../packages/backend/src/features/books/seed/booksCatalog.ts)                                                                                                                                                                                             |

Keep the Quran sync, Arabic words and audio, Sahih International text and footnotes, Contents and division navigation, Explorer's file tree, saved positions, split view, and the virtual reader. Keep the existing text-file preview, including its plain-text editor surface, while a new editor is evaluated for native study documents. Reuse the published reading path in the work panes and the Connections panel.

The bundled Arabic JSON and the legacy Quran structure model were already removed from the application. A previously deployed database may still contain old Quran collections. Inventory and back them up before deciding whether to retire them. The proposed Suhuf migration does not require dropping those collections.

## Delivery and verification

1. **Create and save a note.** Add editable study documents on Explorer IDs. Verify Arabic and English writing, reload, move, trash and restore, and concurrent saves.
2. **Link a note.** Start in the note, open a source beside it, select 2:142, and save. Reopen the workspace and confirm that the link and wording are intact. Verify links to a division and a file paragraph too.
3. **Open the connection in the panel.** Start with the source closed in the Connections panel. Follow a note link, land on the exact ayah, page earlier and later, and confirm both work panes keep their positions. Select the ayah from the pane with the book and open the same study note from Connections. Test access denial without leaking note details.
4. **Add source types.** Import a tafsir with range coverage and a hadith collection with its own contents and numbering. Verify exact citations, comparison and backwards links with the real data. Retire the placeholder and unused surfaces at their replacement points.

The still-open UI decisions are temporary versus persistent destination tabs, the first supported level of file-to-file selection, and the grouping of broader passage matches. The storage model supports whole-file and block-level destinations, exact passage keys, and clearly labeled broader scopes regardless of those choices.

# Suhuf workspace design

[Implementation plan](README.md) · [Books and admin](BOOKS-AND-ADMIN.md) · [Database and connection flows](DATA-AND-FLOWS.md)

## Product direction

Suhuf should support steady learning in Islam and grow with a reader into serious study, teaching, and writing. A first-time reader can open the Quran, read a translation, and save a question. A student can trace how a tafsir explains a passage and bring a sourced question to a teacher. A researcher can collect evidence, compare interpretations, and produce a draft another person can check against its sources.

Muminbook gives people a clear way to resume study. Suhuf is where they read, compare, and write. Explorer is where they organize the same files they work on in Suhuf. A study workspace can gather the books and files for a project and reopen them together.

Let users start with a book or with a file. A file is a free-form document. Users can write anything and turn a few selected words into a link when they want to connect that thought to a source or another file. They read and write in the work panes. The Connections panel is a read-only place to follow those links and explore what connects to the selected passage.

```mermaid
flowchart LR
  A[Write a note in one pane] --> B[Inspect the source in the other pane]
  B --> G[Link selected words to a reference]
  G --> C[Click the saved link in the note]
  D[Select a passage in an open book] --> E[See connections in the bottom panel]
  C --> E
  C --> F[Open the linked source at that location]
  E --> F
```

## What users keep in My Files

| File           | What it contains                                                                                                | How users create or open it                                                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Note**       | A free-form reflection, question, excerpt, or study summary with optional links                                 | Create a note in My Files. Add a link to selected words while writing, or use **Add note** from a passage.              |
| **Document**   | A longer lesson plan, outline, research draft, or manuscript with the same editing and citation tools as a note | Start a document in My Files or expand a note as the work grows. Notes and documents use the same editable file format. |
| **Attachment** | An uploaded reference such as a PDF or image, with its own file identity                                        | Add supporting material to My Files. Plan for PDF page references when the PDF reader is ready.                         |

Use Explorer's file and folder model. Users can start with a blank file, give it any title, and write without picking a topic, book, or reference. A note created from a passage can start with a link already attached and go to a default location in My Files. Users can move it or work with it in any Suhuf workspace. A workspace remembers open books, files, and reading positions. A folder organizes the files themselves.

### Proposed document format

Offer a simple rich-text editor with paragraphs, headings, lists, quotations, and links. Users type normally and use familiar formatting controls. Keep Monaco available for existing plain-text files while evaluating a rich-text editor for new study notes. Test writing, selection, and link activation with Arabic and English together, touch input, and the keyboard.

Save the note as structured content, such as JSON with paragraphs, inline formatting, and link references. The editing pane and the read-only viewer can render that same content. The viewer can produce HTML through supported rendering components. Markdown is an export option. Define how exported links keep enough source and location information to remain identifiable outside Suhuf.

Give headings and paragraphs stable IDs so links can land there after edits, when paragraphs move, or when a different screen wraps the text differently. For an exact selection inside a paragraph, save its range and the selected quote against a document revision. Show a link that needs repair if the original text cannot be recovered unambiguously.

## What the reader sees

Restore the last reading or editing position. Users can start in Library with a book or in My Files with a document. The book's **Contents** is still available for browsing. A link in a file provides a second way to reach the same location in a book, with the linked passage ready to read when the bottom panel opens. On a phone, give that panel enough space to read and provide a clear way back to the same passage or editing position.

| Decision                 | Tool or surface                                                                                                                                                                                                |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Keep**                 | Library, My Files, Contents, the last reading position, font size, and recitation where available. Keep split view as an action when the user wants it.                                                        |
| **Bring together**       | Show source references and links back to notes in the bottom panel for the selected destination. In the reader, let a highlight stand on its own or carry a comment.                                           |
| **Reveal when needed**   | Put **Add link** on an editor selection and **Copy citation** on an open source. Start the bottom panel with a small set of books the user can add to or pin.                                                  |
| **Replace placeholders** | Use the Debug, Terminal, and Code tab area for book and file tabs. Build reading annotations in place of the label-only Comments and Highlights views. Give the Search entry a working source and note search. |

Identify whether a result is an aligned translation, commentary covering a range, an editorial cross-reference with a citation, or a personal link. Show links to the selected reference in the results, including ones whose books or files are closed. Load more results as the user browses.

## From reading to research

1. **Read and capture.** Open Quran 2:255, view its translation, and save a question to bring to a teacher. Return to the question from My Files or from the passage.
2. **Compare and check.** Open a tafsir that covers the ayah. Pin a second source if helpful. Show the author, edition, and exact section for each source. Follow a hadith cross-reference only when its connection is recorded with a source. Where there are different interpretations, show each with its attribution.
3. **Write and share deliberately.** Add an exact quote with its citation to a lesson or manuscript. Keep quotations and personal conclusions visually distinct. Let the author open each citation for review, then export the work or share a draft with a teacher or reviewer. Give recipients access to the chosen document and its cited sources under their own access rules. Personal files and links start private.

The first delivery should prove the loop from a free-form file to a book and back. A user should be able to write a sentence, attach an ayah or division, follow it in the bottom panel, scroll in the linked book, then select that passage in the reader and find their note. Expand study and research tools after that loop works with real sources and editable files.

## Panes and linked book tabs

The workspace has two work panes when split. While writing with a reference, keep the note in one pane and the source in the other. On desktop they sit left and right. On mobile they stack top and bottom. Either position can hold the note. Each pane keeps its selected tab and as many complete tabs as will fit, aligned to the left. Extra tabs appear in the pane's overflow menu. The Connections panel uses the same tab pattern. A new document opens in the selected pane. Opening a document that is already open focuses and selects it. Move a document to the other pane from its header, or maximize the reading area or Connections panel and restore the previous layout afterward. The book toolbars and split divider stay usable in the maximized reading area, and the workspace keeps that split size on restore.

The centered chevron hides or reveals the workspace name and the split and restore actions. When collapsed, the chevron floats over the top edge of the reading area.

Suhuf saves the sidebar widths, split ratios, bottom panel height, pane selection, tab order, and source positions in the account's workspace. Positions apply to both books and text files, keyed by their stable source identity (and, for books, the selected division), so each Suhuf workspace keeps its own location even when the same source is open in another workspace. Divider drags preview locally and save at release.

**Position save policy.** Keep the latest position for each open source in memory while the user scrolls. Do not send workspace config updates during scrolling. Save a source's latest position when the user switches away from its tab or closes it; flush positions for open sources when the page is hidden or closed as a best effort. A browser crash or power loss can still lose positions changed since the last save point; crash-proof position recovery is not required. This is a design decision for the position-save implementation; the current hook still debounces config updates after scroll activity and must be changed to follow this policy.

### Read-only connections panel

| Action                                                    | What opens in Connections                                                                                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Click an ayah, hadith, or another reference in the reader | Show its published connections and visible links from files. Keep the books the user has chosen available.                                        |
| Click a book link in a note                               | Open or reuse that specific book, jump to the saved location, and show the connections for that reference. This works for a book that was closed. |
| Click a link to another file                              | Open or reuse that file as a read-only tab and jump to the linked heading or paragraph. Offer to edit it in a work pane.                          |
| Choose **Add source** in the panel                        | Let the user select and keep an additional book or file for comparison or review.                                                                 |

A new workspace starts with one or two default book tabs in the panel. Each source tab represents an open book or file. Users can close a default tab, add it again, or add other books and files. Reopening the workspace restores their chosen tabs, including an empty set if they closed them all. Other matches appear as connection results. A specific link can open its destination directly. Following a link in the Connections panel keeps the reading and editing positions of both work panes in place. Typing, selecting text to write, and scrolling should leave the current connection view steady.

Keep **Connections** available when a destination is open so the user can return to the results for the selected reference. A narrow panel can switch between the list and the reader. Each opened target remains read-only, with an explicit action to edit a file in a work pane.

A book tab should show a full scrollable reader. Jump directly to the saved location, load nearby text, and paginate in both directions. Use virtualization so long sources render the visible area and nearby material. Preserve the visible position when earlier pages load and retry a failed page from its cursor. The existing Quran reader already supports jumping to an ayah and paging around it. [Quran reading pages](../../../packages/platform/web/src/reading/api/readingPagesOptions.ts)

Use the stable section identity as the link target for a Surah, Juz, or chapter. Open the associated anchor in the reader and keep surrounding content scrollable. For long linked files, plan to load blocks around the target heading or paragraph and render the visible region efficiently. Paginate the connections list independently of the open book or file.

## Navigation and annotation details

The open book supplies its **Contents**. Quran editions can share Surah and Juz navigation. Tafsir can use Surahs where its source follows that structure. Bukhari can show books and chapters with navigation to individual hadith. Suhuf exposes source-specific actions where they are useful, such as playing recitation for an edition with audio.

When users read in a work pane, let them select words and choose **Highlight** or **Add comment**. A comment can attach to a highlight or to a whole passage, such as an ayah or hadith. Selecting the highlight or comment marker takes the user back to the marked text and shows their comment. Preserve the source text and render the mark over it. Keep these annotations private by default.

Store the edition, stable passage, and text range when an annotation points to specific words. A comment on a whole ayah or other passage follows that passage's identity. Keep an annotation tied to the reader independently of the user's optional links to longer files. Apply the source and annotation access rules when showing either kind of connection.

The Suhuf Search entry currently displays a label only. Its planned job is to find text across accessible Library sources and personal files and open the result at its location. The existing Contents filter still finds a Surah, Juz, or other division within the Quran. [Search view](../../../packages/suhuf/src/components/sidebar/SearchSidebarContent.tsx) · [Reading sidebar](../../../packages/suhuf/src/components/sidebar/ReadingSidebarPanel.tsx)

## Creating and saving a link

1. Select words in an Explorer file and choose **Add link**. The selected words become the link label. A whole-file link can also be attached from the file's menu.
2. Let the user use a source that is already open or pick any accessible book or file. If the other pane has a source open, suggest its current passage or selection. Keep the picker available whichever source is open.
3. Open a newly chosen book or file in the other pane and preserve the original note, its selected words, and any existing tabs. Let the user scroll, navigate, and inspect the source while continuing to write. On mobile, keep both stacked panes available and preserve each position.
4. Let the user confirm a destination from the source. A Quran reference can be an ayah, Surah, or Juz. A hadith collection can offer a hadith, chapter, or larger division. Tafsir can offer its own entry and section structure. For a file, offer the whole file or a location inside it. Save the link with the note and keep the source open alongside it. Following that saved link later opens its destination in the read-only bottom panel.

Store connections independently of the workspace that displayed them. Use a stable link ID in the note and a lookup from the target back to its authorized source files. Keep those records consistent with the saved document revision so editing or deleting a link is reflected in both directions. Check file access when showing a connection result and when opening its destination.

## Questions for the next design discussion

- Should direct links reuse a temporary bottom tab until the user pins one, or stay open as individual tabs by default?
- What precision should the first file-to-file links support when landing inside the destination file? Whole files, headings, and paragraphs cover the initial design. Exact word selections would also let the reader highlight a specific quote.
- How should links to a whole Surah or Juz appear when an individual ayah is selected? Show exact ayah links first and group broad links by their scope, or show the results together with scope labels.

## Feature boundaries

| Owner        | Responsibility                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Reading**  | Resolve a book or passage, supply the table of contents and available book actions, and render the text. Report a selected passage to the caller. |
| **Suhuf**    | Manage panes, tabs, the current selection, shared annotations, and note links. Route a selection to each linked reader.                           |
| **Explorer** | Browse books, folders, and files, and report an open-item request to the host.                                                                    |
| **Backend**  | Serve published sources and references, enforce access to files and annotations, and persist workspace state and user links.                      |
| **Host app** | Connect these features to navigation, sign-in, and API clients. The host can be Muminbook or a standalone Suhuf app.                              |

Give these features small public interfaces inside the existing frontend first. In particular, the reader should be able to render and emit selections through its inputs and callbacks, with Suhuf handling workspace state. The host handles what opening an item means in each screen. See the [standalone phase](README.md#5-reuse-the-workspaces-in-the-standalone-app).

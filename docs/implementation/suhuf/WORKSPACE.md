# Suhuf workspace design

[Implementation plan](README.md) · [Books and admin](BOOKS-AND-ADMIN.md)

## Panes and linked book tabs

The upper workspace has one pane or a single split with two panes. Desktop shows the panes side by side and mobile stacks them. Each pane keeps its selected tab and as many complete tabs as will fit, aligned to the left. Extra tabs appear in the pane's overflow menu. The bottom panel uses the same pattern. A new document opens in the selected pane. Opening a document that is already open focuses and selects it. Move a document to the other pane from its header, or maximize the reading area or bottom panel and restore the previous layout afterward. The book toolbars and split divider stay usable in the maximized reading area, and the workspace keeps that split size on restore.

The centered chevron hides or reveals the workspace name and the split and restore actions. When collapsed, the chevron floats over the top edge of the reading area.

Suhuf saves the sidebar widths, split ratios, bottom panel height, pane selection, tab order, and reading positions in the account's workspace. Divider drags preview locally and save at release. The frontend combines recent scroll positions with the next workspace update when it can.

### Planned linked tabs

The bottom pane holds books the user adds as reader tabs. Each tab renders its own edition or collection so the user can switch between them and keep reading. For example, open the Arabic Quran and a study note above, then add two translations and a tafsir below. Selecting Ayah 2:255 in the Quran updates the matching passage in each translation and any tafsir entries mapped to it. Selecting a linked sentence in the note updates the tabs from that link.

- Follow the latest deliberate selection from either upper pane. An update inside a bottom tab should leave the upper panes in place.
- Keep the source tabs open as the selection changes. The active tab shows its own text or related references and can indicate when that source has no published connection. A note linked to several passages lets the user choose which reference to follow.
- Use an exact passage match for aligned Quran editions. Show recorded references for connections to other books. A hadith tab can show several related entries if several references point to the selected ayah.
- Save the bottom tab order, active tab, open or closed state, and follow setting with the workspace. Support opening older workspace records with defaults for the new settings.

## Shared sidebar and right-hand actions

Suhuf provides the **List**, **Comments**, and **Highlights** tabs. The open book supplies the List contents. For example, Quran editions can share surah and juz navigation, tafsir can use surahs where its source follows that structure, and Bukhari can show books and chapters with navigation to individual hadith.

Comments and Highlights use the same UI and editing actions across books. Store the passage identity and the source edition or text range where it matters, so a highlight can reopen at the correct words. Scope the annotations shown in a pane to the open source and the user's access.

Suhuf also owns the right-hand toolbar. It can show actions such as **Compare translations**, **View related passages**, **Copy reference**, **Highlight**, or **Link to note** when they apply. Book-specific actions come from what the source supports, such as **Play recitation** for an edition with audio or **Jump to hadith number** for a hadith collection.

## Notes in Monaco

Explorer reports which file the user wants to open. Suhuf opens it in a pane and supplies Monaco with the file contents. Monaco reports a text selection and Suhuf provides **Link to passage** with a passage picker. Show saved references as clickable decorations, on hover, or in the pane's actions. Saving and resolving the links belongs to Suhuf and the backend.

Store the file identity, passage reference, and enough information to find the selected text after edits. For plain text, use a tracked range while editing and persist the document revision, range, and selected quote. If the range cannot be recovered unambiguously after an edit, surface the saved link for repair. A saved connection can be found from either end even when the note is closed, subject to the user's permission to read the file.

Monaco can support the initial workflow with custom editor actions and decorations. Use a dedicated rich-text editor if notes need visual formatting or embedded content. Either editor can report selections and render links from the same saved records. [Monaco documentation](https://github.com/microsoft/monaco-editor#documentation)

## Feature boundaries

| Owner        | Responsibility                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Reading**  | Resolve a book or passage, supply the table of contents and available book actions, and render the text. Report a selected passage to the caller. |
| **Suhuf**    | Manage panes, tabs, the current selection, shared annotations, and note links. Route a selection to each linked reader.                           |
| **Explorer** | Browse books, folders, and files, and report an open-item request to the host.                                                                    |
| **Backend**  | Serve published sources and references, enforce access to files and annotations, and persist workspace state and user links.                      |
| **Host app** | Connect these features to navigation, sign-in, and API clients. The host can be Muminbook or a standalone Suhuf app.                              |

Give these features small public interfaces inside the existing frontend first. In particular, the reader should be able to render and emit selections through its inputs and callbacks, with Suhuf handling workspace state. The host handles what opening an item means in each screen. See the [extraction phase](README.md#6-prove-the-standalone-app-and-extract-workspaces).

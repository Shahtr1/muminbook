# Suhuf books and admin

[Implementation plan](README.md) · [Workspace design](WORKSPACE.md)

## One passage identity across books and notes

The reader, note editor, and admin tools should agree on which passage a reference identifies. The first version can reuse the canonical ayah ID in the existing Quran model and display the surah and ayah number to users. Quran editions and translations map their text to that ID. Tafsir can map an entry to one or more ayahs when the edition provides that structure. [Quran model](../../../packages/backend/src/features/reading/models/quran.model.ts) · [Quran content importer](../../../packages/backend/src/features/reading/seed/initContentLayer.ts)

Each hadith collection should provide a stable identity for each entry and a display citation from its source. Keep the source or numbering scheme with the citation so a displayed number remains meaningful across editions. A book supplies its table of contents, text, and available actions as data. Bukhari's table of contents can show Revelation, Belief, and Knowledge, then expand each book to show its chapters. The reader can jump to a chapter or a specific narration. [Sahih al-Bukhari index](https://sunnah.com/bukhari)

## Where connections come from

| Connection                       | How it is created                                                                                                                        | Example                                                    |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Same passage across editions     | Match their canonical passage IDs during import.                                                                                         | Quran 2:255 in the Arabic text and an English translation. |
| Published reference across books | Import a reference supplied by a source or have an admin add it with its citation.                                                       | An ayah linked to a tafsir entry or a related hadith.      |
| User note link                   | Select text in an Explorer file and choose **Link to passage** in Suhuf. Save a single connection that can be looked up from either end. | A sentence in a study note linked to Quran 2:255.          |

When a bottom tab resolves a selection, it can show the matching text or the available references for that book. Retain the type and source of a reference so the UI can explain why it appeared. Apply the file's access rules when resolving user links, including links viewed from a published book.

## Admin Books workflow

Today the backend seeds catalog metadata on an empty database and imports Quran content through a separate seed. Add **Admin → Books** to manage sources through an authenticated admin workflow. Reuse the existing source identifiers where they are already used by open workspaces. [Catalog initialization](../../../packages/backend/src/features/reading/seed/initReadings.ts) · [Book model](../../../packages/backend/src/features/reading/models/reading.model.ts)

1. **Create or select a catalog entry.** Set the title, author, cover, source type, edition, language, and source attribution. Use the existing Bukhari catalog entry for the first hadith import.
2. **Import the text and structure.** Accept a source file with stable passage IDs, ordered table-of-contents entries, text, and any supplied references. Quran editions map to the shared ayah records. Hadith collections supply books, chapters, and narrations.
3. **Validate and preview.** Show problems such as duplicate IDs, missing passages required by the source, or references with unknown targets. Preview the table of contents and sample passages in the same reader Suhuf uses.
4. **Review a passage.** Let an admin find an ayah or hadith, view its existing connections, and add or edit a reference with its target and citation. Use bulk import for the source structure and known mappings so an admin can focus on individual corrections and curated links.
5. **Publish the source and references.** Keep draft imports separate from the public catalog until validation and review succeed. Retrying an import should avoid duplicates and preserve links to passages that retain their IDs.

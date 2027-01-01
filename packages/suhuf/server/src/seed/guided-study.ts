import { createHash } from 'node:crypto';
import {
  bookAnnotationText,
  documentSourceLink,
  maxSuhufFileTabs,
  QuranDivisionType,
  type DocumentCitation,
  type DocumentNode,
  type HadithCollection,
  type NativeDocument,
} from '@muminbook/core';
import Direction from '../direction.js';
import FileType from '../fileType.js';
import type { SuhufDocument } from '../models/suhuf.model.js';
import { suhufConfigSchema } from '../schemas/suhuf-config.schema.js';

export const studyTitle = 'The Nearness of Allah — A Study of Ibn Kathir';
export const studyFolderName = 'The Nearness of Allah';
export const studyFileNames = [
  studyFolderName,
  'Supplication in the Sunnah',
  'Questions for a Teacher',
  'Reflection and Practice',
  'Teaching Outline',
  'Citation Practice',
  'Practice Source',
] as const;

const alBaqarah186 = 193;

// Hadith IDs are HadeethEnc passage IDs, not collection numbering.
export const studyPassageIds = {
  indopak: alBaqarah186,
  sahih: alBaqarah186,
  'ibn-kathir': alBaqarah186,
  'sahih-bukhari': 3232,
  'sahih-muslim': 3232,
  'sunan-abi-dawud': 5496,
  'jami-al-tirmidhi': 5496,
  'sunan-al-nasai': 5479,
  'sunan-ibn-majah': 5496,
} satisfies Record<
  HadithCollection | 'indopak' | 'sahih' | 'ibn-kathir',
  number
>;

export type StudyPassage = {
  citation: DocumentCitation;
  uuid: number;
  title: string;
  quotationText?: string;
};
export type StudySources = Record<keyof typeof studyPassageIds, StudyPassage>;
function blockId(file: string, index: number) {
  const bytes = createHash('sha256').update(`${file}:${index}`).digest();
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = bytes.subarray(0, 16).toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const text = (value: string): DocumentNode => ({ type: 'text', text: value });
const bold = (value: string): DocumentNode => ({
  ...text(value),
  marks: [{ type: 'bold' }],
});
const linkedText = (
  label: string,
  citation: DocumentCitation
): DocumentNode => ({
  ...text(label),
  marks: [{ type: documentSourceLink, attrs: { ...citation } }],
});
const citation = (source: DocumentCitation): DocumentNode => ({
  type: 'citation',
  attrs: { ...source, dir: 'auto' },
});
const webLink = (label: string, href: string): DocumentNode => ({
  ...text(label),
  marks: [
    {
      type: 'link',
      attrs: { href, target: '_blank', rel: 'noopener noreferrer nofollow' },
    },
  ],
});

function documentBuilder(file: string) {
  const content: DocumentNode[] = [];
  let index = 0;
  const paragraph = (...parts: (string | DocumentNode)[]) => ({
    type: 'paragraph',
    attrs: { id: blockId(file, index++) },
    content: parts.map((part) =>
      typeof part === 'string' ? text(part) : part
    ),
  });
  return {
    heading(value: string, level = 2) {
      content.push({
        type: 'heading',
        attrs: { id: blockId(file, index++), level },
        content: [text(value)],
      });
    },
    paragraph(...parts: (string | DocumentNode)[]) {
      content.push(paragraph(...parts));
    },
    list(items: (string | DocumentNode)[][]) {
      content.push({
        type: 'bulletList',
        content: items.map((parts) => ({
          type: 'listItem',
          content: [paragraph(...parts)],
        })),
      });
    },
    quote(source: StudyPassage, shortened = false) {
      const address = source.citation.address;
      if (!('edition' in address) || !source.quotationText)
        throw new Error('Study quotation unavailable');
      const original = bookAnnotationText(source.quotationText, address.kind);
      const wording = shortened
        ? original.split(' ').slice(0, 3).join(' ')
        : original;
      content.push({
        type: 'quotation',
        attrs: { ...source.citation, original, dir: 'auto' },
        content: [paragraph(wording)],
      });
    },
    draft(): NativeDocument {
      return {
        schemaVersion: 1,
        revision: 0,
        content: { type: 'doc', content },
      };
    },
  };
}

export function buildStudyDocuments(ids: string[], sources: StudySources) {
  const fileRef = (index: number): DocumentCitation => ({
    address: { kind: 'document', fileId: ids[index] },
    label: studyFileNames[index],
  });
  const fileLink = (index: number) =>
    linkedText(studyFileNames[index], fileRef(index));
  const fileLocation = (
    index: number,
    block: number,
    after: string
  ): DocumentCitation => ({
    address: {
      kind: 'document',
      fileId: ids[index],
      location: {
        blockId: blockId(ids[index], block),
        offset: 0,
        before: '',
        after,
      },
    },
    label: studyFileNames[index],
  });
  const quran = sources.indopak;
  const translation = sources.sahih;
  const tafsir = sources['ibn-kathir'];
  const bukhari = sources['sahih-bukhari'];
  const muslim = sources['sahih-muslim'];
  const abuDawud = sources['sunan-abi-dawud'];
  const tirmidhi = sources['jami-al-tirmidhi'];
  const nasai = sources['sunan-al-nasai'];
  const ibnMajah = sources['sunan-ibn-majah'];
  const ghafir60: DocumentCitation = {
    address: { kind: 'quran-reference', surah: 40, ayah: 60 },
    label: 'Quran · 40:60',
  };

  const main = documentBuilder(ids[0]);
  main.heading(studyTitle, 1);
  main.paragraph(
    'A guided study of duʿāʾ (supplication) across the Quran, its English translation, Ibn Kathir’s tafsir and the six hadith collections in Suhuf. The reflections and questions are prompts for your own study.'
  );
  main.heading('Allah hears those who call upon Him');
  main.quote(quran);
  main.quote(translation);
  main.paragraph(
    bold('Reading prompt. '),
    'Read Al-Baqarah 2:186 aloud. What does Allah tell His servants about calling upon Him? What does He ask of them in the second half of the ayah?'
  );
  main.paragraph(
    bold('Tafsir summary. '),
    'Ibn Kathir brings together narrations on how Allah hears and answers supplication. He cites the narration of Abu Hurayrah on haste, including Muslim’s wording about giving up after seeing no response. Compare the evidence in the tafsir with the hadith reader. ',
    citation(tafsir.citation),
    ' ',
    citation(muslim.citation)
  );
  main.heading('Continue the study');
  main.list([
    [
      linkedText(
        studyFileNames[1],
        fileLocation(1, 2, 'Keep calling upon Allah')
      ),
      '. Compare three authentic narrations across all six collections.',
    ],
    [fileLink(2), '. Bring a question and its references to your next lesson.'],
    [fileLink(3), '. Record a personal observation and a practical step.'],
    [
      fileLink(4),
      '. Prepare a short reading session for review with a teacher.',
    ],
    [fileLink(5), '. Work with links, quotations, formatting and exports.'],
  ]);
  main.heading('Try the workspace');
  main.list([
    [
      'Browse books in Library. Use the Quran reader’s surah list or ayah navigation to find Al-Baqarah 2:186. Select the ayah and use Play ayah. Try following recitation and adjusting the text size or reading toolbars. In the translation reader, open a translator footnote where available.',
    ],
    [
      'Select 2:186 in the English translation and open Supplication in the Sunnah from Files. Use the match arrows to move between the two references in that file. Use History to go back and forward. Try filtering the passage chooser and adding, closing or reopening a source tab.',
    ],
    [
      'Open the Arabic reader’s Bookmarks and Highlights and the translation’s Comments. Follow a saved location, edit the sample comment or highlight words and add your own.',
    ],
    [
      'Open a citation in the study to jump to its edition and passage. From a book passage, use Add to Document to insert a citation in Citation Practice, then find that file again from the passage’s Files results.',
    ],
    [
      'Try switching the active pane, resizing the split and focusing the reader. On a small screen, switch between the reader, document and Connections. Reopen this Suhuf to pick up at your saved location.',
    ],
    [
      'On Android, open Offline while connected so the Quran and English translation can be saved. Open the saved Quran, find Al-Baqarah 2:186 and try an offline bookmark.',
    ],
  ]);

  const comparison = documentBuilder(ids[1]);
  comparison.heading(studyFileNames[1], 1);
  comparison.paragraph(
    'HadeethEnc grades the three narrations below sahih. A narration may appear in multiple collections, and the imported entry can include more than one wording. Use each collection link to open the indexed passage.'
  );
  comparison.heading('Keep calling upon Allah');
  comparison.quote(bukhari);
  comparison.paragraph(
    'Read the entry in ',
    citation(muslim.citation),
    '. Notice how Muslim’s wording describes the point at which haste leads someone to give up supplicating. Ibn Kathir cites these reports when explaining ',
    citation(translation.citation),
    '. See the ',
    webLink(
      'HadeethEnc explanation',
      'https://hadeethenc.com/en/browse/hadith/3232'
    ),
    '.'
  );
  comparison.heading('Supplication is worship');
  comparison.quote(abuDawud);
  comparison.paragraph(
    'Open the same narration in ',
    citation(tirmidhi.citation),
    ' and ',
    citation(ibnMajah.citation),
    '. Follow the ayah the Prophet ﷺ recited in this narration, ',
    citation(ghafir60),
    '. Read the ',
    webLink(
      'HadeethEnc grading and explanation',
      'https://hadeethenc.com/en/browse/hadith/5496'
    ),
    '.'
  );
  comparison.heading('Between the adhan and iqamah');
  comparison.quote(nasai);
  comparison.paragraph(
    'Read the hadith with its explanation and references. In the hadith reader, try English and Arabic where available, search within a collection, and use the grade filter to browse sahih reports. ',
    webLink(
      'HadeethEnc grading and explanation',
      'https://hadeethenc.com/en/browse/hadith/5479'
    ),
    '.'
  );
  comparison.paragraph(
    'Compare this occasion for duʿāʾ with the general invitation to call upon Allah in ',
    citation(translation.citation),
    '.'
  );
  comparison.paragraph('Return to ', fileLink(0), '.');

  const questions = documentBuilder(ids[2]);
  questions.heading(studyFileNames[2], 1);
  questions.list([
    [
      'How does the second half of Al-Baqarah 2:186 shape our understanding of the first half? ',
      citation(quran.citation),
      ' ',
      citation(tafsir.citation),
    ],
    [
      'How can a reader explain the different ways a supplication may be answered using the narrations Ibn Kathir cites? ',
      citation(tafsir.citation),
      ' ',
      citation(muslim.citation),
    ],
    [
      'What is the relationship between duʿāʾ as worship and duʿāʾ as asking Allah for something? ',
      citation(abuDawud.citation),
      ' ',
      citation(ghafir60),
    ],
  ]);
  questions.paragraph(
    'After the lesson, record your teacher’s explanation and the source for it. Review ',
    fileLink(1),
    ' before sharing your notes.'
  );

  const reflection = documentBuilder(ids[3]);
  reflection.heading(studyFileNames[3], 1);
  reflection.heading('Personal reflection');
  reflection.paragraph(
    'When an answer seems delayed, I can return to Al-Baqarah 2:186 and make time to ask Allah again. ',
    citation(translation.citation),
    ' ',
    citation(muslim.citation)
  );
  reflection.heading('A step to try');
  reflection.paragraph(
    'Before the next congregational prayer, set aside part of the time between the adhan and iqamah to supplicate. Afterward, note what helped you focus. ',
    citation(nasai.citation)
  );
  reflection.paragraph(
    'Write your own reflection here. Add unresolved questions to ',
    fileLink(2),
    '.'
  );

  const teaching = documentBuilder(ids[4]);
  teaching.heading(studyFileNames[4], 1);
  teaching.list([
    [
      'Read and listen to Al-Baqarah 2:186, then compare the Arabic and the English rendering. ',
      citation(quran.citation),
      ' ',
      citation(translation.citation),
    ],
    [
      'Read Ibn Kathir’s discussion of the response to supplication. Ask learners to locate the narration about haste in ',
      fileLink(1),
      '.',
    ],
    [
      'Close by reading the narration about the time between the adhan and iqamah. Invite learners to choose an occasion to make duʿāʾ this week. ',
      citation(nasai.citation),
    ],
  ]);
  teaching.paragraph(
    'Review the source wording and ask a teacher to check the outline before presenting it. Download a text copy with citations or export a formatted PDF from the document tools.'
  );

  const practice = documentBuilder(ids[5]);
  practice.heading(studyFileNames[5], 1);
  practice.heading('Compare and restore a quotation');
  practice.paragraph(
    'This exercise shows a shortened quotation alongside its saved original. Use Compare quotation to inspect the difference and restore the full wording.'
  );
  practice.quote(translation, true);
  practice.heading('Create and repair links');
  practice.paragraph(
    'Follow ',
    linkedText('the practice paragraph', fileLocation(6, 1, 'I set aside')),
    '. In Practice Source, replace the whole practice paragraph with your own sentence. Return here, open the changed link and repair it by selecting the updated location.'
  );
  practice.paragraph(
    'Select words in this document and use Link to try an Ayah, Source or Web address. Add a quotation from an open reader or choose another source. Try both work panes and check that the note stays open when you follow the link.'
  );
  practice.heading('Write, save and organize');
  practice.paragraph(
    'Add a heading, a list and a formatted note. Use Find and replace to change a phrase, then reopen the saved document. In My Files, create a folder and a Document, copy this practice file, rename the copy, move it, and try Trash and Restore on it. Download text and export PDF from the practice document.'
  );
  practice.paragraph('Return to ', fileLink(0), '.');

  const practiceSource = documentBuilder(ids[6]);
  practiceSource.heading(studyFileNames[6], 1);
  practiceSource.paragraph(
    'I set aside a quiet moment for supplication after reading Al-Baqarah 2:186.'
  );
  practiceSource.paragraph(
    'Return to ',
    fileLink(5),
    ' after editing the paragraph above.'
  );

  return [
    main,
    comparison,
    questions,
    reflection,
    teaching,
    practice,
    practiceSource,
  ].map((builder, index) => ({
    name: studyFileNames[index],
    draft: builder.draft(),
  }));
}

const key = (...identity: (string | number)[]) =>
  Buffer.from(JSON.stringify(identity)).toString('hex');
const position = (uuid: number) => ({
  id: `ayah-${uuid}`,
  uuid,
  word: 0,
  offset: 0,
});

export function buildStudyConfig(
  folder: string,
  ids: string[],
  sources: StudySources
): SuhufDocument['config'] {
  const division = { divisionType: QuranDivisionType.Surah, divisionNumber: 2 };
  const book = {
    id: 'book:indopak',
    fileType: FileType.Reading as const,
    source: 'indopak',
    name: sources.indopak.title,
    division,
  };
  const files = ids
    .slice(0, Math.min(2, maxSuhufFileTabs - 1))
    .map((source, index) => ({
      id: `file:${source}`,
      source,
      name: studyFileNames[index],
      fileType: FileType.User as const,
    }));
  const translation = {
    kind: 'book' as const,
    source: 'sahih',
    name: sources.sahih.title,
  };
  const commentary = {
    kind: 'book' as const,
    source: 'ibn-kathir',
    name: sources['ibn-kathir'].title,
  };
  const support = {
    kind: 'file' as const,
    source: ids[1],
    name: studyFileNames[1],
  };
  const hadith = {
    kind: 'book' as const,
    source: 'sahih-bukhari',
    name: sources['sahih-bukhari'].title,
  };
  const commentaryPosition = position(sources['ibn-kathir'].uuid);
  const translationPosition = position(sources.sahih.uuid);
  const config: SuhufDocument['config'] = {
    panels: [
      {
        active: true,
        direction: Direction.Left,
        fileType: FileType.Reading,
        source: 'indopak',
        division,
        tabs: [book],
        activeTabId: book.id,
      },
      {
        active: false,
        direction: Direction.Right,
        fileType: files.length ? FileType.User : FileType.None,
        source: files[0]?.source,
        tabs: files,
        activeTabId: files[0]?.id ?? null,
      },
    ],
    layout: {
      isSplit: files.length > 0,
      splitRatio: [50, 50],
      mobileSplitRatio: [50, 50],
      isLeftTabOpen: false,
      isBottomTabOpen: true,
      bottomTab: 'book:sahih',
      bottomPanelSize: 30,
      connectionTabs: [translation, commentary, hadith, support],
    },
    fileTreeFolders: { [folder]: true },
    positions: {
      [key('reading', 'indopak', 'surah', 2)]: position(sources.indopak.uuid),
      [key('connections', 'book', 'sahih')]: translationPosition,
    },
    connectionTargets: {
      [key('connections', 'book', 'sahih')]: {
        kind: 'book',
        uuid: sources.sahih.uuid,
      },
      [key('connections', 'book', 'ibn-kathir')]: {
        kind: 'book',
        uuid: commentaryPosition.uuid,
      },
      [key('connections', 'book', 'sahih-bukhari')]: {
        kind: 'book',
        uuid: sources['sahih-bukhari'].uuid,
      },
      [key('connections', 'file', ids[1])]: {
        kind: 'file',
        blockId: blockId(ids[1], 2),
        offset: 0,
      },
    },
    connectionHistory: {
      entries: [
        { source: commentary, position: commentaryPosition },
        { source: translation, position: translationPosition },
      ],
      cursor: 1,
    },
  };
  suhufConfigSchema.parse(config);
  return config;
}

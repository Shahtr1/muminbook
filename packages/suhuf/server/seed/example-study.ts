import { createHash } from 'node:crypto';
import {
  bookAnnotationText,
  documentSourceLink,
  maxSuhufFileTabs,
  QuranDivisionType,
  type DocumentCitation,
  type DocumentNode,
  type NativeDocument,
} from '@muminbook/core';
import Direction from '../direction.js';
import FileType from '../fileType.js';
import type { SuhufDocument } from '../models/suhuf.model.js';
import { suhufConfigSchema } from '../schemas/suhuf-config.schema.js';

export const exampleTitle = 'Example Study - Al-Fatihah';
export const studyFileNames = [
  'Al-Fatihah - Worship and Guidance',
  'Source Comparison - Ayat 5-7',
  'Questions for a Teacher',
  'Reflection Journal',
  'Teaching Outline',
  'Practice Document',
] as const;

export type StudyPassage = {
  citation: DocumentCitation;
  uuid: number;
  title: string;
  quotationText?: string;
};
export type StudySources = {
  arabic: StudyPassage;
  worship: StudyPassage;
  guidance: StudyPassage;
  path: StudyPassage;
  commentary: StudyPassage;
  guidanceCommentary: StudyPassage;
};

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
        throw new Error('Example quotation unavailable');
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

export function buildExampleDocuments(ids: string[], sources: StudySources) {
  const { arabic, worship, guidance, path, commentary, guidanceCommentary } =
    sources;
  const fileRef = (index: number): DocumentCitation => ({
    address: { kind: 'document', fileId: ids[index] },
    label: studyFileNames[index],
  });
  const main = documentBuilder(ids[0]);
  main.heading('Al-Fatihah — Worship and Guidance', 1);
  main.paragraph(
    bold('Example Study'),
    ' • A research notebook for reading, reflection and discussion. The quotations below come from the registered editions. All reflections and questions are example study notes.'
  );
  main.heading('1. The foundation of worship');
  main.quote(arabic);
  main.quote(worship);
  main.paragraph(
    'Study observation: ayah 5 brings worship and seeking help together. Read the Arabic, then compare the translation. Consider how the two clauses relate to each other. ',
    citation(commentary.citation)
  );
  main.paragraph(
    'Tafsir summary — Ibn Kathir explains worship in terms of love, humility and fear before Allah. He relates the two clauses to sincere devotion and seeking Allah’s assistance in our affairs. Review his explanation and the narrations he cites. ',
    citation(commentary.citation)
  );
  main.heading('2. Asking for guidance');
  main.quote(guidance);
  main.paragraph(
    'Read the following ayah together with this supplication. Record what the wording adds to your understanding of the request. ',
    citation(path.citation)
  );
  main.paragraph(
    'Tafsir summary — Ibn Kathir discusses why a believer continues to ask for guidance. His explanation includes the need for Allah’s help to remain steadfast and increase in guidance throughout life. ',
    citation(guidanceCommentary.citation)
  );
  main.heading('3. Evidence from the Sunnah');
  main.paragraph(
    'Abu Hurayrah narrated a hadith qudsi in which Allah describes the divisions of Al-Fatihah in prayer, including the servant’s request. Ibn Kathir cites this narration in his commentary on ayah 5. Read the complete narration in ',
    webLink('Sahih Muslim 395a', 'https://sunnah.com/muslim:395a'),
    ' alongside the ',
    citation(commentary.citation),
    '.'
  );
  main.paragraph(
    'Canonical reference: ',
    citation({
      address: { kind: 'quran-reference', surah: 1, ayah: 6 },
      label: 'Quran · 1:6',
    })
  );
  main.heading('4. Research notebook');
  main.paragraph(
    'Compare the sources in ',
    linkedText('Source Comparison', {
      address: {
        kind: 'document',
        fileId: ids[1],
        location: {
          blockId: blockId(ids[1], 2),
          offset: 0,
          before: '',
          after: 'Ayah 5',
        },
      },
      label: studyFileNames[1],
    }),
    '. Continue with ',
    linkedText('Questions for a Teacher', fileRef(2)),
    ', ',
    linkedText('Reflection Journal', fileRef(3)),
    ' and ',
    linkedText('Teaching Outline', fileRef(4)),
    '.'
  );
  main.heading('Try it');
  main.list([
    [
      bold('Read and compare. '),
      'Select ayah 5 in the Quran, choose the translation or commentary in Connections, and play the ayah.',
    ],
    [
      bold('Follow the evidence. '),
      'Open a quotation to its source, then select that passage again and open the citing Documents in Files.',
    ],
    [
      bold('Revisit a location. '),
      'Open the History sidebar. In the translation reader, use Highlights and Comments to find the example annotations. Edit a comment or add one of your own.',
    ],
    [
      bold('Practice. '),
      'Use ',
      linkedText('Practice Document', fileRef(5)),
      ' to create links, edit a quotation, compare its wording, restore the original, repair a reference, or export your work. Copy it before practicing file deletion.',
    ],
  ]);

  const compare = documentBuilder(ids[1]);
  compare.heading('Source Comparison — Ayat 5–7', 1);
  compare.paragraph(
    'Example Study • Keep a distinction between the revealed Arabic text, an English rendering of its meaning, commentary and your own observations.'
  );
  compare.heading('Ayah 5');
  compare.quote(worship);
  compare.paragraph(
    'Arabic source: ',
    citation(arabic.citation),
    ' Commentary: ',
    citation(commentary.citation)
  );
  compare.heading('Ayat 6–7');
  compare.quote(guidance);
  compare.quote(path);
  compare.paragraph(
    'Compare how the request for guidance is followed by a description of the path. Consult the commentary for its explanations and evidence. Record questions separately.'
  );
  compare.paragraph(
    'Ibn Kathir’s discussion of guidance includes the believer’s need for continued firmness. Read the full commentary before drawing a lesson for practice. ',
    citation(guidanceCommentary.citation)
  );
  compare.heading('Cross-references cited in the commentary');
  compare.list([
    [
      bold('Servitude and revelation. '),
      'In his discussion of ayah 5, Ibn Kathir refers to Allah describing His Messenger as His servant when mentioning the revelation of the Book. Read ',
      citation({
        address: { kind: 'quran-reference', surah: 18, ayah: 1 },
        label: 'Quran · 18:1',
      }),
      '.',
    ],
    [
      bold('Continuity in faith. '),
      'In his explanation of ayah 6, Ibn Kathir refers to the instruction to believers to believe in Allah and His Messenger. Compare the wording of ',
      citation({
        address: { kind: 'quran-reference', surah: 4, ayah: 136 },
        label: 'Quran · 4:136',
      }),
      ' with the request for guidance.',
    ],
  ]);
  compare.paragraph(
    'Return to ',
    linkedText('the main study', fileRef(0)),
    '.'
  );

  const questions = documentBuilder(ids[2]);
  questions.heading('Questions for a Teacher', 1);
  questions.paragraph(
    'Example Study • Bring the original sources to the discussion. Keep these as questions until you have checked the answers with a qualified teacher.'
  );
  questions.heading('Worship and reliance');
  questions.paragraph(
    'How does the order of the two clauses in ayah 5 help us understand their relationship? What distinctions should be made when discussing reliance and taking ordinary means? ',
    citation(worship.citation)
  );
  questions.heading('Guidance');
  questions.paragraph(
    'How should a student understand the continuing request for guidance in prayer? How does ayah 7 explain ayah 6? ',
    citation(guidance.citation),
    ' ',
    citation(path.citation)
  );
  questions.paragraph(
    'Read ',
    linkedText('the source comparison', fileRef(1)),
    ' before the discussion. Return to ',
    linkedText('the main study', fileRef(0)),
    '.'
  );

  const reflection = documentBuilder(ids[3]);
  reflection.heading('Reflection Journal', 1);
  reflection.paragraph(
    'Example Study • Personal reflections, separate from tafsir.'
  );
  reflection.heading('Before reading');
  reflection.paragraph(
    'I want to pay closer attention to what I ask Allah for when reciting Al-Fatihah.'
  );
  reflection.heading('After reading');
  reflection.paragraph(
    'Reading ayat 5 and 6 together prompts me to reflect on my own worship and the need to seek guidance. ',
    citation(worship.citation),
    ' ',
    citation(guidance.citation)
  );
  reflection.heading('Next steps');
  reflection.paragraph(
    'Read the commentary carefully, note unfamiliar terms and bring unresolved questions to a teacher. ',
    linkedText('Questions for a Teacher', fileRef(2)),
    '.'
  );

  const teaching = documentBuilder(ids[4]);
  teaching.heading('Teaching Outline', 1);
  teaching.paragraph(
    'Example Study • A proposed discussion outline for review with a teacher before teaching.'
  );
  teaching.heading('Opening — read the source');
  teaching.paragraph(
    'Recite ayat 5–7 and listen to the recitation. Read the Saheeh International translation with the Arabic. ',
    citation(arabic.citation),
    ' ',
    citation(path.citation)
  );
  teaching.heading('Discussion — compare and ask');
  teaching.paragraph(
    'Read the relevant commentary passage. Ask students to identify what the ayat explicitly say and what needs further explanation. ',
    citation(commentary.citation)
  );
  teaching.heading('Review and preparation');
  teaching.paragraph(
    'Summarize the discussion, check quotations against the sources and revisit ',
    linkedText('the main study', fileRef(0)),
    '.'
  );
  teaching.paragraph(
    'External reading reference: ',
    webLink('Quran.com — Al-Fatihah 5–7', 'https://quran.com/1/5-7'),
    '. Read the narration cited in the study at ',
    webLink('Sahih Muslim 395a', 'https://sunnah.com/muslim:395a'),
    '.'
  );

  const practice = documentBuilder(ids[5]);
  practice.heading('Practice Document', 1);
  practice.paragraph(
    'Example Study • Use this file for experiments. The quotation is genuine and can be edited, compared and restored.'
  );
  practice.quote(worship);
  practice.heading('Quotation comparison exercise');
  practice.paragraph(
    'The following quotation is deliberately shortened for practice. Open Compare quotation and restore its original wording.'
  );
  practice.quote(worship, true);
  practice.paragraph(
    'Select words in this sentence to create a new source link. Try this existing link to ',
    linkedText('the main study', fileRef(0)),
    '.'
  );
  practice.paragraph(
    'Add a note here, change its formatting and save it. Use a copy to practice repairing references and file operations.'
  );
  return [main, compare, questions, reflection, teaching, practice].map(
    (builder, index) => ({
      name: studyFileNames[index],
      draft: builder.draft(),
    })
  );
}

const key = (...identity: (string | number)[]) =>
  Buffer.from(JSON.stringify(identity)).toString('hex');
const position = (uuid: number) => ({
  id: `ayah-${uuid}`,
  uuid,
  word: 0,
  offset: 0,
});

export function buildExampleConfig(
  folder: string,
  ids: string[],
  sources: StudySources
): SuhufDocument['config'] {
  const division = { divisionType: QuranDivisionType.Surah, divisionNumber: 1 };
  const book = {
    id: 'book:indopak',
    fileType: FileType.Reading as const,
    source: 'indopak',
    name: sources.arabic.title,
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
    name: sources.worship.title,
  };
  const commentary = {
    kind: 'book' as const,
    source: 'ibn-kathir',
    name: sources.commentary.title,
  };
  const support = {
    kind: 'file' as const,
    source: ids[1],
    name: studyFileNames[1],
  };
  const now = new Date().toISOString();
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
      reading: [],
      connectionTabs: [translation, commentary, support],
    },
    fileTreeFolders: { [folder]: true },
    positions: {
      [key('reading', 'indopak', 'surah', 1)]: position(5),
      [key('connections', 'book', 'sahih')]: position(5),
    },
    connectionTargets: {
      [key('connections', 'book', 'sahih')]: { kind: 'book', uuid: 5 },
      [key('connections', 'book', 'ibn-kathir')]: {
        kind: 'book',
        uuid: sources.commentary.uuid,
      },
    },
    connectionHistory: {
      entries: [
        {
          source: translation,
          position: position(6),
          matches: [position(5), position(6), position(7)],
          visitedAt: now,
        },
        {
          source: translation,
          position: position(5),
          matches: [position(5), position(6), position(7)],
          visitedAt: now,
        },
      ],
      cursor: 1,
    },
  };
  suhufConfigSchema.parse(config);
  return config;
}

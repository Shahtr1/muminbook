import type { DocumentNode, NativeDocument } from '@muminbook/core';

export const studyLines = 240;
export const studyAnnotations = 250;
export const studyMatches = 41;
export const studyFileFolders = 120;
export const studyHistoryEntries = 50;
export const studySource = 'sahih';
export const studyEdition = 'benchmark-edition';

export function studyPassageText(uuid: number) {
  return (
    `Study fixture passage ${uuid}. ` +
    'Reading and comparison fixture. '.repeat(5).trimEnd()
  );
}

function studyBlockId(index: number) {
  return `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
}

export function studyCitation(uuid: number, selectedEdition = studyEdition) {
  return {
    address: {
      source: studySource,
      edition: selectedEdition,
      kind: 'ayah',
      passage: String(uuid),
    },
    label: `Study translation · ${uuid}`,
  };
}

export function studyDocument(): NativeDocument {
  const content: DocumentNode[] = Array.from(
    { length: studyLines },
    (_, index) => ({
      type: 'paragraph',
      attrs: { id: studyBlockId(index + 1) },
      content: [
        {
          type: 'text',
          text: `Study entry ${index + 1}. Compare the source and record a private reflection for later review.`,
        },
      ],
    })
  );
  for (const [index, uuid, version] of [
    [0, 30, studyEdition],
    [1, 150, studyEdition],
    [2, 30, 'retired-edition'],
  ] as const) {
    const citation = studyCitation(uuid, version);
    if (version === 'retired-edition')
      citation.label = 'Retired study translation';
    content[index].content!.push({ type: 'citation', attrs: citation });
  }
  for (let index = 3; index < studyMatches + 2; index++)
    content[index].content!.push({
      type: 'citation',
      attrs: studyCitation(30),
    });
  return { schemaVersion: 1, revision: 0, content: { type: 'doc', content } };
}

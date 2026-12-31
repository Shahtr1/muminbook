import { hadithCollections } from '@muminbook/core';

function normalizeTitle(title: string) {
  return title
    .normalize('NFKC')
    .replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670]/gu, '')
    .replace(/[أإآٱ]/gu, 'ا')
    .replace(/\s+/gu, ' ')
    .trim();
}

const referenceTitles = new Map(
  [
    ...Object.values(hadithCollections).map(
      ({ title, arabicTitle }) => [arabicTitle, title] as const
    ),
    [
      'إرشاد الساري لشرح صحيح البخاري',
      'Irshad al-Sari (commentary on Sahih al-Bukhari)',
    ],
    [
      'عمدة القاري شرح صحيح البخاري',
      'Umdat al-Qari (commentary on Sahih al-Bukhari)',
    ],
  ].map(([arabic, english]) => [normalizeTitle(arabic), english] as const)
);

export function englishHadithReferences(reference: string) {
  return reference.split('\n').flatMap((line) => {
    const opening = line.indexOf('(');
    if (opening < 0) return [];
    const title = referenceTitles.get(normalizeTitle(line.slice(0, opening)));
    const location =
      /^\(\s*([0-9٠-٩۰-۹]+)\s*\/\s*([0-9٠-٩۰-۹]+)\s*\)(?:\s*\(\s*([0-9٠-٩۰-۹]+[a-z]?)\s*\))?\s*\.?\s*$/iu.exec(
        line.slice(opening)
      );
    if (!title || !location) return [];
    const [, volume, page, number] = location.map((part) =>
      part?.replace(/[٠-٩۰-۹]/g, (digit) =>
        String('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(digit) % 10)
      )
    );
    return [
      `${title} · Vol. ${volume}, p. ${page}${number ? `, hadith ${number}` : ''}`,
    ];
  });
}

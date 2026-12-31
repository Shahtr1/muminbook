import { normalizeSearchText } from '../nameSearch.js';

const surahAliases: Partial<Record<number, readonly string[]>> = {
  1: ['Al-Fatiha', 'Al-Fatihah'],
  2: ['Al-Baqara', 'Al-Baqarah'],
  6: ['Anaam', 'Al Anaam', "Al-An'am", 'الأنعام'],
  36: ['Yasin', 'Ya Sin', 'Yaseen'],
  112: ['Al-Ikhlas', 'Al-Ihlas'],
};

export function getSurahSearchAliases(surah: number) {
  return surahAliases[surah] ?? [];
}

const reciterAliases = [
  {
    names: ['alafasy', 'alafasi'],
    aliases: [
      'Mishary Rashid Alafasy',
      'Mishari Rashid Al-Afasi',
      'مشاري راشد العفاسي',
    ],
  },
  {
    names: ['abdulbasit', 'abdulbaset', 'abdelbaset', 'abdelbasset'],
    aliases: [
      'Abdul Basit',
      'Abdul Baset',
      'Abdel Basset',
      'عبد الباسط عبد الصمد',
    ],
  },
  {
    names: ['alhusary', 'alhusari', 'alhussary', 'alhussari'],
    aliases: ['Mahmoud Khalil Al-Husary', 'Al-Hussary', 'محمود خليل الحصري'],
  },
  {
    names: ['alminshawi', 'alminshawy', 'elminshawy'],
    aliases: [
      'Muhammad Siddiq Al-Minshawi',
      'El-Minshawy',
      'محمد صديق المنشاوي',
    ],
  },
  {
    names: ['almuaiqly', 'almuaiqili', 'almeaqli'],
    aliases: ['Maher Al-Muaiqly', 'Maher Al-Muaiqili', 'ماهر المعيقلي'],
  },
  {
    names: ['aldussary', 'addussary', 'aldosari'],
    aliases: ['Yasser Al-Dussary', 'Yasir Al-Dosari', 'ياسر الدوسري'],
  },
];

export function getReciterSearchAliases(name: string) {
  const compact = normalizeSearchText(name).replace(/ /g, '');
  return (
    reciterAliases.find(({ names }) =>
      names.some((key) => compact.includes(key))
    )?.aliases ?? []
  );
}

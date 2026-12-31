import type { BookDocument } from '../models/book.model.js';

import {
  hadithCollectionIds,
  hadithCollections,
  IBN_KATHIR_RESOURCE_ID,
  IBN_KATHIR_SOURCE,
} from '@muminbook/core';

export const booksCatalog = [
  {
    uuid: 'indopak',
    sourceMetadata: {
      provider: 'quran-foundation',
      resourceGroup: 'quran_core',
      resourceId: 1,
      language: 'ar',
      direction: 'rtl',
    },
    descriptionOrigin: 'editorial',
    label: "The Holy Qur'an",
    coverColor: '#0d2019',
    image: 'quran-cover.jpg',
    pageText:
      'ٱللَّهُ لَآ إِلَـٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ ۚ لَا تَأْخُذُهُۥ سِنَةٌۭ وَلَا نَوْمٌۭ ۚ لَّهُۥ مَا فِى ٱلسَّمَـٰوَٰتِ وَمَا فِى ٱلْأَرْضِ ۗ مَن ذَا ٱلَّذِى يَشْفَعُ عِندَهُۥٓ إِلَّا بِإِذْنِهِۦ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَىْءٍۢ مِّنْ عِلْمِهِۦٓ إِلَّا بِمَا شَآءَ ۚ وَسِعَ كُرْسِيُّهُ ٱلسَّمَـٰوَٰتِ وَٱلْأَرْضَ ۖ وَلَا يَـُٔودُهُۥ حِفْظُهُمَا ۚ وَهُوَ ٱلْعَلِىُّ ٱلْعَظِيمُ',
    description:
      'Read the Quran in its original Arabic, displayed in IndoPak Nastaleeq. Browse by surah or ayah and follow along with recitation. The Arabic text and font are provided by Quran Foundation.',
    author: 'Allah SWT',
  },
  {
    uuid: 'sahih',
    sourceMetadata: {
      provider: 'quran-foundation',
      resourceGroup: 'translations',
      resourceId: 20,
      language: 'en',
      direction: 'ltr',
    },
    label: 'Saheeh International',
    image: 'sahih-int-cover.jpg',
    coverColor: '#112642',
    pageText: '',
    description:
      'An English translation of the meanings of the Quran by Saheeh International. Read ayah by ayah alongside the Arabic Quran and open the accompanying translator footnotes where available.',
    descriptionOrigin: 'editorial',
    author: 'Saheeh International',
  },
  {
    uuid: IBN_KATHIR_SOURCE,
    label: 'Ibn Kathir — Abridged',
    coverColor: '#9b773c',
    image: 'ibn-kathir-cover.png',
    pageText: '',
    author: 'Hafiz Ibn Kathir',
    description:
      'An English abridgment of Ibn Kathir’s commentary on the Quran. Follow explanations by ayah or read the commentary in order. Text provided by Quran Foundation.',
    descriptionOrigin: 'editorial',
    sourceMetadata: {
      provider: 'quran-foundation',
      resourceGroup: 'tafsirs',
      resourceId: IBN_KATHIR_RESOURCE_ID,
      language: 'en',
      direction: 'ltr',
    },
  },
  {
    uuid: 'sahih-bukhari',
    descriptionOrigin: 'editorial',
    label: 'Sahih al-Bukhari',
    image: 'sahih-bukhari-cover.jpg',
    coverColor: '#18271b',
    pageText:
      'In the name of Allah, the Most Merciful, the Especially Merciful.\n\n' +
      'Sahih al-Bukhari is among the most authentic and respected collections of Hadith in Islamic tradition. Compiled by Imam Muhammad ibn Ismail al-Bukhari after years of travel, study, and rigorous verification, this work preserves the sayings, actions, and approvals of the Prophet Muhammad ﷺ with unmatched precision and care.\n\n' +
      'Imam al-Bukhari examined hundreds of thousands of narrations, applying strict conditions to ensure authenticity. Only narrations with reliable chains of transmission and sound content were accepted, making this collection a foundational source for understanding Islamic belief, worship, character, and law.\n\n' +
      'Within its chapters are timeless teachings — intentions define actions, honesty elevates a believer, mercy softens hearts, and sincerity brings one closer to Allah. The Hadith gathered here illuminate daily life: from prayer and fasting to family relations, business ethics, leadership, and spiritual refinement.\n\n' +
      'This collection is not merely a historical record but a living guide, connecting readers directly to the prophetic example. Through these narrations, generations of scholars and students have sought clarity, guidance, and a deeper understanding of faith.\n\n' +
      'To study Sahih al-Bukhari is to sit in the company of the Messenger ﷺ through authentic narration — learning from his wisdom, observing his character, and striving to embody the values he taught.',
    description:
      'Compiled by Imam al-Bukhari. The Arabic hadiths, available English translations, and explanations in Suhuf are provided by HadeethEnc.',
    author: 'Imam Muhammad ibn Ismail al-Bukhari',
  },
  {
    uuid: 'sahih-muslim',
    descriptionOrigin: 'editorial',
    label: 'Sahih Muslim',
    image: 'sahih-muslim-cover.jpg',
    coverColor: '#093826',
    pageText:
      'In the name of Allah, the Most Merciful, the Especially Merciful.\n\n' +
      'Sahih Muslim is one of the most authentic and revered collections of Hadith in Islam, compiled by Imam Muslim ibn al-Hajjaj after years of dedicated scholarship and careful verification. Alongside Sahih al-Bukhari, it forms a cornerstone of prophetic tradition, preserving the words, actions, and guidance of the Messenger of Allah ﷺ with precision and integrity.\n\n' +
      'Imam Muslim devoted his life to gathering narrations from trustworthy transmitters, organizing them with remarkable clarity and structure. His methodology emphasizes consistency in chains of narration and careful grouping of related reports, allowing readers to understand teachings in a clear and systematic manner.\n\n' +
      'Within these pages are narrations that illuminate faith, worship, character, and daily conduct. The collection explores sincerity in intention, excellence in worship, compassion toward others, and the pursuit of knowledge and righteousness. Each Hadith serves as a window into the prophetic example — a guide for both the heart and the mind.\n\n' +
      'The strength of Sahih Muslim lies not only in authenticity but also in its ability to present the teachings of the Prophet ﷺ with clarity and depth. Through its chapters, readers encounter reminders that nurture faith, refine character, and strengthen one’s connection with Allah.\n\n' +
      'Studying Sahih Muslim is an invitation to reflect deeply upon the prophetic tradition — to learn, to understand, and to strive toward a life shaped by wisdom, mercy, and sincere devotion.',
    description:
      'Compiled by Imam Muslim ibn al-Hajjaj. The Arabic hadiths, available English translations, and explanations in Suhuf are provided by HadeethEnc.',
    author: 'Imam Muslim ibn al-Hajjaj',
  },
  ...hadithCollectionIds
    .filter((source) => source !== 'sahih-bukhari' && source !== 'sahih-muslim')
    .map((uuid) => {
      const book = hadithCollections[uuid];
      return {
        uuid,
        label: book.title,
        author: book.compiler,
        image: book.cover,
        coverColor: book.color,
        pageText: '',
        description: `Arabic hadiths and available English translations from ${book.title}, provided by HadeethEnc.`,
        descriptionOrigin: 'editorial' as const,
      };
    }),
] satisfies Partial<BookDocument>[];

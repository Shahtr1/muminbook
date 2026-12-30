type QuranReference = {
  kind: 'Quran';
  surah: number;
  ayah: number;
  lastAyah?: number;
};

type CommentaryReference = {
  kind: 'Tafsir' | 'Hadith';
  title: string;
  url: string;
};

export interface FamilyTreeReferenceEntry {
  id: string;
  name: string;
  arabic: string;
  alias?: string;
  description: string;
  sources: readonly (QuranReference | CommentaryReference)[];
}

const quran = (
  surah: number,
  ayah: number,
  lastAyah?: number
): QuranReference => ({ kind: 'Quran', surah, ayah, lastAyah });

export const prophetReferences: readonly FamilyTreeReferenceEntry[] = [
  {
    id: 'adam',
    name: 'Adam',
    arabic: 'آدم',
    description:
      'Allah taught Adam the names. After Adam slipped, Allah accepted his repentance and promised guidance to those who follow it.',
    sources: [quran(2, 30, 39)],
  },
  {
    id: 'idris',
    name: 'Idris',
    arabic: 'إدريس',
    description:
      'The Quran describes Idris as a truthful prophet whom Allah raised to a high station.',
    sources: [quran(19, 56, 57)],
  },
  {
    id: 'nuh',
    name: 'Nuh',
    arabic: 'نوح',
    alias: 'Noah',
    description:
      'Nuh called his people to worship Allah alone. He built the Ark under Allah’s instruction and was saved with those who believed.',
    sources: [quran(11, 25, 49)],
  },
  {
    id: 'hud',
    name: 'Hud',
    arabic: 'هود',
    description:
      'Hud called the people of ʿAd to worship Allah and seek His forgiveness. Allah saved him and those who believed with him.',
    sources: [quran(11, 50, 60)],
  },
  {
    id: 'saleh',
    name: 'Salih',
    arabic: 'صالح',
    alias: 'Saleh',
    description:
      'Salih called Thamud to worship Allah alone. He told them to leave the she-camel, a sign from Allah, unharmed.',
    sources: [quran(11, 61, 68)],
  },
  {
    id: 'ibrahim',
    name: 'Ibrahim',
    arabic: 'إبراهيم',
    alias: 'Abraham',
    description:
      'Ibrahim challenged his people’s worship of idols. When they tried to burn him, Allah commanded the fire to be cool and safe for him.',
    sources: [
      quran(21, 51, 70),
      {
        kind: 'Tafsir',
        title: 'Ibn Kathir (abridged), Al-Anbiya 21:69',
        url: 'https://quran.com/al-anbiya/69/tafsirs/en-tafisr-ibn-kathir',
      },
    ],
  },
  {
    id: 'lut',
    name: 'Lut',
    arabic: 'لوط',
    alias: 'Lot',
    description:
      'When the messengers came to Lut, they reassured him that his people could not reach him and told him to leave with his family during the night.',
    sources: [quran(11, 77, 83)],
  },
  {
    id: 'ismail',
    name: 'Ismail',
    arabic: 'إسماعيل',
    alias: 'Ishmael',
    description:
      'Ismail kept his promises and urged his household to pray and give zakah. The Quran calls him a messenger and a prophet.',
    sources: [quran(19, 54, 55), quran(2, 127)],
  },
  {
    id: 'ishaq',
    name: 'Ishaq',
    arabic: 'إسحاق',
    alias: 'Isaac',
    description:
      'Allah’s messengers brought Ibrahim’s wife good news of Ishaq and of Yaqub after him. The Quran also describes Ishaq as a righteous prophet.',
    sources: [quran(11, 69, 73), quran(37, 112)],
  },
  {
    id: 'yaqub',
    name: 'Yaqub',
    arabic: 'يعقوب',
    alias: 'Jacob',
    description:
      'In his grief over Yusuf, Yaqub turned to Allah. He sent his sons to look for Yusuf and his brother and told them to keep hope in Allah.',
    sources: [quran(12, 83, 87)],
  },
  {
    id: 'yusuf',
    name: 'Yusuf',
    arabic: 'يوسف',
    alias: 'Joseph',
    description:
      'Yusuf told his father about a dream in which eleven stars, the sun and the moon bowed to him. At their reunion, Yusuf recognized the fulfilment of that dream.',
    sources: [quran(12, 4, 6), quran(12, 99, 100)],
  },
  {
    id: 'ayyub',
    name: 'Ayyub',
    arabic: 'أيوب',
    alias: 'Job',
    description:
      'Ayyub called on Allah in his suffering. Allah removed his distress and restored his family, making his story a reminder for worshippers.',
    sources: [quran(21, 83, 84)],
  },
  {
    id: 'shuayb',
    name: 'Shuayb',
    arabic: 'شعيب',
    description:
      'Shuayb called the people of Madyan to worship Allah alone and to deal honestly when measuring and weighing goods.',
    sources: [quran(11, 84, 95)],
  },
  {
    id: 'musa',
    name: 'Musa',
    arabic: 'موسى',
    alias: 'Moses',
    description:
      'Allah spoke to Musa and sent him to Pharaoh. Musa prayed for ease in his task and asked that his brother Harun support him.',
    sources: [quran(20, 9, 36), quran(4, 164)],
  },
  {
    id: 'harun',
    name: 'Harun',
    arabic: 'هارون',
    alias: 'Aaron',
    description:
      'Harun was Musa’s brother and helped him in his mission. When the people turned to the calf, Harun urged them to follow him and obey Allah.',
    sources: [quran(20, 29, 36), quran(20, 90, 94)],
  },
  {
    id: 'dhulalkifl',
    name: 'Dhul-Kifl',
    arabic: 'ذو الكفل',
    description:
      'The Quran praises Dhul-Kifl for patience and righteousness. Ibn Kathir understood him to be a prophet, a matter on which commentators report differing views.',
    sources: [
      quran(21, 85, 86),
      quran(38, 48),
      {
        kind: 'Tafsir',
        title: 'Ma’arif al-Qur’an, Al-Anbiya 21:85',
        url: 'https://quran.com/al-anbiya/85/tafsirs/en-tafsir-maarif-ul-quran',
      },
    ],
  },
  {
    id: 'dawud',
    name: 'Dawud',
    arabic: 'داود',
    alias: 'David',
    description:
      'Allah gave Dawud the Zabur. The Quran also recounts his judgment in a dispute about a field and says Allah taught him to make protective armour.',
    sources: [quran(4, 163), quran(21, 78, 80)],
  },
  {
    id: 'sulayman',
    name: 'Sulayman',
    arabic: 'سليمان',
    alias: 'Solomon',
    description:
      'Sulayman inherited from Dawud. Allah taught him the speech of birds, and when he heard an ant, he prayed for help to be grateful and do good.',
    sources: [quran(27, 15, 19)],
  },
  {
    id: 'ilyas',
    name: 'Ilyas',
    arabic: 'إلياس',
    alias: 'Elijah',
    description:
      'Ilyas was a messenger who challenged his people for calling on Baʿl and neglecting worship of Allah, their Creator and Lord.',
    sources: [quran(37, 123, 132)],
  },
  {
    id: 'alyasa',
    name: 'Al-Yasa',
    arabic: 'اليسع',
    alias: 'Elisha',
    description:
      'The Quran counts Al-Yasa among those Allah guided and favoured, and includes him among the excellent.',
    sources: [quran(6, 86), quran(38, 48)],
  },
  {
    id: 'yunus',
    name: 'Yunus',
    arabic: 'يونس',
    alias: 'Jonah',
    description:
      'Yunus called on Allah from the darkness, acknowledged his wrongdoing, and was delivered from his distress.',
    sources: [quran(21, 87, 88), quran(37, 139, 148)],
  },
  {
    id: 'zakariya',
    name: 'Zakariya',
    arabic: 'زكريا',
    alias: 'Zechariah',
    description:
      'Zakariya prayed privately for a child. Allah gave him news of Yahya despite his old age and his wife’s inability to bear children.',
    sources: [quran(19, 2, 11)],
  },
  {
    id: 'yahya',
    name: 'Yahya',
    arabic: 'يحيى',
    alias: 'John',
    description:
      'Allah gave Yahya judgment while he was still a child. The Quran describes him as compassionate, devout, and kind to his parents.',
    sources: [quran(19, 12, 15)],
  },
  {
    id: 'isa',
    name: 'Isa',
    arabic: 'عيسى',
    alias: 'Jesus',
    description:
      'Isa, son of Maryam, spoke as an infant. He declared that he was Allah’s servant and that Allah had given him scripture and made him a prophet.',
    sources: [quran(19, 29, 36)],
  },
  {
    id: 'muhammad',
    name: 'Muhammad ﷺ',
    arabic: 'محمد',
    description:
      'The Quran describes Muhammad ﷺ as Allah’s messenger and the seal of the prophets. Allah sent him as a mercy to the worlds.',
    sources: [quran(33, 40), quran(21, 107)],
  },
];

export const otherNameReferences: readonly FamilyTreeReferenceEntry[] = [
  {
    id: 'azar',
    name: 'Azar',
    arabic: 'آزر',
    description:
      'The Quran identifies Azar as Ibrahim’s father in a passage where Ibrahim challenges the worship of idols.',
    sources: [quran(6, 74)],
  },
  {
    id: 'abu-lahab',
    name: 'Abu Lahab',
    arabic: 'أبو لهب',
    description:
      'Surah Al-Masad condemns Abu Lahab and says his wealth and gains will be of no avail.',
    sources: [quran(111, 1, 5)],
  },
  {
    id: 'as-samiri',
    name: 'As-Samiri',
    arabic: 'السامري',
    description:
      'As-Samiri led people astray with the calf during Musa’s absence. Musa questioned him when he returned.',
    sources: [quran(20, 85, 97)],
  },
  {
    id: 'dhul-qarnayn',
    name: 'Dhul-Qarnayn',
    arabic: 'ذو القرنين',
    description:
      'Dhul-Qarnayn helped a people build a barrier against Ya’juj and Ma’juj. He described the barrier as a mercy from his Lord.',
    sources: [quran(18, 83, 98)],
  },
  {
    id: 'firawn',
    name: 'Firʿawn',
    arabic: 'فرعون',
    alias: 'Pharaoh',
    description:
      'Firʿawn oppressed the people of Musa. The Quran recounts how Allah parted the sea and saved Musa and those with him.',
    sources: [quran(28, 3, 6), quran(26, 60, 68)],
  },
  {
    id: 'haman',
    name: 'Haman',
    arabic: 'هامان',
    description:
      'Firʿawn instructed Haman to fire clay and build a tower so he could look for the God of Musa.',
    sources: [quran(28, 38)],
  },
  {
    id: 'harut-marut',
    name: 'Harut and Marut',
    arabic: 'هاروت وماروت',
    description:
      'The Quran names Harut and Marut as two angels in Babylon who warned people that they were a trial.',
    sources: [quran(2, 102)],
  },
  {
    id: 'iblis',
    name: 'Iblis',
    arabic: 'إبليس',
    description:
      'Iblis refused to prostrate to Adam when commanded. The Quran identifies him as one of the jinn.',
    sources: [quran(2, 34), quran(18, 50)],
  },
  {
    id: 'jalut',
    name: 'Jalut',
    arabic: 'جالوت',
    alias: 'Goliath',
    description:
      'Jalut led opposing forces in the battle in which Dawud killed him.',
    sources: [quran(2, 249, 251)],
  },
  {
    id: 'jibril',
    name: 'Jibril',
    arabic: 'جبريل',
    alias: 'Gabriel',
    description:
      'Jibril brought the revelation to the heart of Muhammad ﷺ by Allah’s permission.',
    sources: [quran(2, 97, 98)],
  },
  {
    id: 'luqman',
    name: 'Luqman',
    arabic: 'لقمان',
    description:
      'Allah gave Luqman wisdom. Luqman advised his son on worshipping Allah alone, prayer, patience, and humility.',
    sources: [quran(31, 12, 19)],
  },
  {
    id: 'malik-keeper',
    name: 'Malik',
    arabic: 'مالك',
    description:
      'The people in Hell call on Malik and ask that his Lord put an end to them. He replies that they will remain.',
    sources: [quran(43, 77)],
  },
  {
    id: 'maryam_2',
    name: 'Maryam',
    arabic: 'مريم',
    alias: 'Mary',
    description:
      'Maryam received news that she would bear a son. When she brought Isa to her people, he spoke as an infant.',
    sources: [quran(19, 16, 36)],
  },
  {
    id: 'mikal',
    name: 'Mikal',
    arabic: 'ميكال',
    alias: 'Mikail Michael',
    description:
      'The Quran names Mikal alongside Jibril in a passage warning against hostility toward Allah, His angels, and His messengers.',
    sources: [quran(2, 98)],
  },
  {
    id: 'munkar-nakir',
    name: 'Munkar and Nakir',
    arabic: 'منكر ونكير',
    description:
      'A hadith narrated by Abu Hurayrah names Munkar and Nakir as the two angels who question the deceased after burial.',
    sources: [
      {
        kind: 'Hadith',
        title: 'Jamiʿ at-Tirmidhi 1071 (Hasan, Darussalam)',
        url: 'https://sunnah.com/tirmidhi:1071',
      },
    ],
  },
  {
    id: 'qarun',
    name: 'Qarun',
    arabic: 'قارون',
    description:
      'Qarun was from the people of Musa and was given great wealth. He boasted about it, and Allah caused the earth to swallow him and his home.',
    sources: [quran(28, 76, 82)],
  },
  {
    id: 'talut',
    name: 'Talut',
    arabic: 'طالوت',
    alias: 'Saul',
    description:
      'Allah appointed Talut as king for the Children of Israel. Talut tested his army at a river before they met Jalut’s forces.',
    sources: [quran(2, 246, 251)],
  },
  {
    id: 'zayd',
    name: 'Zayd',
    arabic: 'زيد',
    description:
      'Zayd is named in a passage about adoption and marriage. Muhammad ﷺ had advised him to keep his wife and be mindful of Allah.',
    sources: [quran(33, 37)],
  },
];

export const prophetIds = new Set(prophetReferences.map(({ id }) => id));

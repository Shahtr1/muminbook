import fs from 'fs';

const API_URL = 'http://api.alquran.cloud/v1/surah';

const RevelationPlace = {
  Meccan: 'RevelationPlace.Mecca',
  Medinan: 'RevelationPlace.Medina',
};

interface SurahApiResponse {
  code: number;
  data: {
    number: number;
    name: string;
    englishName: string;
    englishNameTranslation: string;
    revelationType: keyof typeof RevelationPlace;
    numberOfAyahs: number;
  }[];
}

async function generate() {
  const response = await fetch(API_URL);
  const json = (await response.json()) as SurahApiResponse;

  if (!json || json.code !== 200 || !json.data) {
    throw new Error('Invalid API response');
  }

  const transformed = json.data.map((surah) => ({
    uuid: surah.number,
    name: surah.name,
    transliteration: surah.englishName,
    meaning: surah.englishNameTranslation,
    revelationPlace:
      RevelationPlace[surah.revelationType] || 'RevelationPlace.Mecca',
    totalAyat: surah.numberOfAyahs,
  }));

  const fileContent = `export const surahs = ${JSON.stringify(
    transformed,
    null,
    2
  )};\n`;

  fs.writeFileSync('./surahs.ts', fileContent);

  console.log('surahs.ts generated successfully.');
}

generate();

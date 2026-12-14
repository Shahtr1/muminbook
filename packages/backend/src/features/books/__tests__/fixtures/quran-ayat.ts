import { surahsApi } from '../../seed/surahsApi.js';

export const quranAyat = surahsApi.flatMap(
  ({ uuid: surahId, totalAyat }, _, surahs) => {
    const offset = surahs
      .slice(0, surahId - 1)
      .reduce((sum, surah) => sum + surah.totalAyat, 0);
    return Array.from({ length: totalAyat }, (_, index) => {
      const uuid = offset + index + 1;
      return {
        uuid,
        sno: index + 1,
        surahId,
        juzId:
          uuid < 149 ? 1 : Math.min(30, 2 + Math.floor((uuid - 149) / 211)),
        manzil: uuid < 670 ? 1 : 2,
        ruku: uuid < 8 ? 1 : uuid < 149 ? 2 : 18,
        hizbQuarter: uuid < 33 ? 1 : uuid < 82 ? 2 : uuid < 149 ? 5 : 9,
        surahStart: index === 0,
        sajda: null,
        ayah: 'Arabic fixture ' + uuid,
        words: [],
      };
    });
  }
);

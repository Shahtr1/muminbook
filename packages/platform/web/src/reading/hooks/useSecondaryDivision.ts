import type { QuranStructure } from '@muminbook/core';
import { useMemo } from 'react';

/**
 * Manzil (7 sections)
 */
export const useManzil = (structureManzils: QuranStructure['manzil'] = []) => {
  return useMemo(() => {
    const map = new Map(structureManzils.map((m) => [m.manzil, m.totalAyat]));

    return {
      manzils: Array.from({ length: 7 }, (_, i) => {
        const number = i + 1;

        return {
          uuid: number,
          number,
          label: `Manzil ${number}`,
          totalAyat: map.get(number) ?? 0,
        };
      }),
    };
  }, [structureManzils]);
};

/**
 * Hizb (60 sections)
 */
export const useHizb = (structureHizbs: QuranStructure['hizb'] = []) => {
  return useMemo(() => {
    const map = new Map(structureHizbs.map((h) => [h.hizb, h.totalAyat]));

    return {
      hizbs: Array.from({ length: 60 }, (_, i) => {
        const number = i + 1;

        return {
          uuid: number,
          number,
          label: `Hizb ${number}`,
          totalAyat: map.get(number) ?? 0,
        };
      }),
    };
  }, [structureHizbs]);
};

/**
 * Ruku
 */
export const useRuku = (structureRukus: QuranStructure['ruku'] = []) => {
  return useMemo(() => {
    return {
      rukus: structureRukus.map(({ ruku, totalAyat }) => ({
        uuid: ruku,
        number: ruku,
        label: `Ruku ${ruku}`,
        totalAyat,
      })),
    };
  }, [structureRukus]);
};

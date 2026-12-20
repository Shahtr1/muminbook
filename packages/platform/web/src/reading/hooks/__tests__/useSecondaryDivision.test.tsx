import { renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { QuranStructure } from '@muminbook/core';
import { useHizb, useManzil, useRuku } from '../useSecondaryDivision';

type Secondary = Pick<QuranStructure, 'manzil' | 'hizb' | 'ruku'>;

it('preserves real Quran division identities when a workspace receives updated structure data', () => {
  const { result, rerender } = renderHook(
    (structure: Partial<Secondary>) => ({
      ...useManzil(structure.manzil),
      ...useHizb(structure.hizb),
      ...useRuku(structure.ruku),
    }),
    { initialProps: {} as Partial<Secondary> }
  );
  expect(result.current.rukus).toEqual([]);
  rerender({
    manzil: [{ manzil: 7, totalAyat: 5 }],
    hizb: [{ hizb: 60, totalAyat: 21 }],
    ruku: [
      { ruku: 557, totalAyat: 4 },
      { ruku: 558, totalAyat: 6 },
    ],
  });
  expect(result.current.manzils).toHaveLength(7);
  expect(result.current.manzils[6]).toMatchObject({ uuid: 7, totalAyat: 5 });
  expect(result.current.hizbs).toHaveLength(60);
  expect(result.current.hizbs[59]).toMatchObject({ uuid: 60, totalAyat: 21 });
  expect(result.current.rukus).toEqual([
    { uuid: 557, number: 557, label: 'Ruku 557', totalAyat: 4 },
    { uuid: 558, number: 558, label: 'Ruku 558', totalAyat: 6 },
  ]);
});

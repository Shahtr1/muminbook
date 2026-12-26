import { expect, it } from 'vitest';
import { getQiblaBearing, headingDifference } from '../dashboardDirection';

it.each([
  [{ latitude: 51.5072, longitude: -0.1276 }, 119],
  [{ latitude: 12.97, longitude: 77.59 }, 289],
])(
  'computes the initial bearing from true north for %o',
  (location, bearing) => {
    expect(Math.round(getQiblaBearing(location)!)).toBe(bearing);
  }
);

it('distinguishes left and right across north and omits an undefined bearing', () => {
  expect(headingDifference(5, 355)).toBe(10);
  expect(headingDifference(355, 5)).toBe(-10);
  expect(
    getQiblaBearing({ latitude: 21.4225241, longitude: 39.8261818 })
  ).toBeUndefined();
});

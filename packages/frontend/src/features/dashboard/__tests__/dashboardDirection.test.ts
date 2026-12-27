import { expect, it } from 'vitest';
import { getQiblaDirection, headingDifference } from '../dashboardDirection';

it.each([
  [{ latitude: 51.5, longitude: -0.1 }, 119, 4792],
  [{ latitude: 12.97, longitude: 77.59 }, 289, 4109],
])(
  'computes the bearing and approximate distance to the Kaaba for %o',
  (location, bearing, distanceKm) => {
    const direction = getQiblaDirection(location);
    expect(Math.round(direction.bearing!)).toBe(bearing);
    expect(Math.round(direction.distanceKm)).toBe(distanceKm);
  }
);

it('distinguishes left and right across north and omits an undefined bearing', () => {
  expect(headingDifference(5, 355)).toBe(10);
  expect(headingDifference(355, 5)).toBe(-10);
  const atKaaba = getQiblaDirection({
    latitude: 21.4225241,
    longitude: 39.8261818,
  });
  expect(atKaaba.bearing).toBeUndefined();
  expect(atKaaba.distanceKm).toBeCloseTo(0);
  const antipode = getQiblaDirection({
    latitude: -21.4225241,
    longitude: -140.1738182,
  });
  expect(antipode.bearing).toBeUndefined();
  expect(antipode.distanceKm).toBeCloseTo(20015, 0);
});

import { afterEach, expect, it, vi } from 'vitest';
import { getBookCover, preloadBookCovers } from '../bookCovers';

afterEach(() => vi.unstubAllGlobals());

it('preloads the rendered cover URLs once and retries only the failed download', () => {
  const requests: MockImage[] = [];
  class MockImage {
    src = '';
    onerror?: () => void;
    constructor() {
      requests.push(this);
    }
  }
  vi.stubGlobal('Image', MockImage);
  const covers = [
    'quran-cover.jpg',
    'sahih-bukhari-cover.jpg',
    'sahih-int-cover.jpg',
    'sahih-muslim-cover.jpg',
    'sunan-abi-dawud-cover.jpg',
    'jami-al-tirmidhi-cover.jpg',
    'sunan-al-nasai-cover.jpg',
    'sunan-ibn-majah-cover.jpg',
    'ibn-kathir-cover.png',
  ].map(getBookCover);
  expect(covers.every(Boolean)).toBe(true);
  expect(getBookCover('unknown.jpg')).toBeUndefined();

  preloadBookCovers();
  expect(requests.map(({ src }) => src)).toEqual(
    expect.arrayContaining(covers)
  );
  expect(requests).toHaveLength(covers.length);
  preloadBookCovers();
  expect(requests).toHaveLength(covers.length);

  const failed = requests[0];
  failed.onerror?.();
  preloadBookCovers();
  expect(requests).toHaveLength(covers.length + 1);
  expect(requests.at(-1)?.src).toBe(failed.src);
});

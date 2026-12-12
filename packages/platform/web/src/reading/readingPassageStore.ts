import type { QuranPassage } from '@muminbook/core';

export type ReadingPassageStore = ReturnType<typeof createReadingPassageStore>;

export function createReadingPassageStore() {
  let passage: QuranPassage | undefined;
  const listeners = new Set<() => void>();

  return {
    getPassage: () => passage,
    setPassage(next: QuranPassage | undefined) {
      if (passage === next) return;
      passage = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

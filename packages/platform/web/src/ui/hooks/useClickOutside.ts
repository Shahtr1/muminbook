import { useEffect, type RefObject } from 'react';

/**
 * useClickOutside
 *
 * @param {Array<React.RefObject>} refs - refs considered "inside"
 * @param {Function} handler - called when click happens outside all refs
 */
export const useClickOutside = (
  refs: RefObject<HTMLElement | null>[] = [],
  handler: (event: MouseEvent | TouchEvent) => void
) => {
  useEffect(() => {
    const listener = (event: MouseEvent | TouchEvent) => {
      const isInside = refs.some(
        (ref) =>
          ref.current && ref.current.contains(event.target as Node | null)
      );

      if (!isInside) {
        handler(event);
      }
    };

    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);

    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [refs, handler]);
};

import { Box, chakra } from '@chakra-ui/react';
import { useEffect, useRef, useState } from 'react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { LibraryArrowIcon } from './icons/LibraryArrowIcon';

export function LibraryScrollCue({ itemCount }: { itemCount: number }) {
  const marker = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLElement | null>(null);
  const [more, setMore] = useState(false);
  const { surface, text, border } = useSemanticColors();
  useEffect(() => {
    let parent = marker.current?.parentElement;
    while (parent && !/(auto|scroll)/.test(getComputedStyle(parent).overflowY))
      parent = parent.parentElement;
    const target = parent ?? document.documentElement;
    scroller.current = target;
    const update = () =>
      setMore(
        target.scrollHeight - target.clientHeight - target.scrollTop > 40
      );
    const events = target === document.documentElement ? window : target;
    events.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const observer = new ResizeObserver(update);
    observer.observe(target);
    if (marker.current?.parentElement)
      observer.observe(marker.current.parentElement);
    update();
    return () => {
      events.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      observer.disconnect();
    };
  }, [itemCount]);
  return (
    <Box
      ref={marker}
      position="sticky"
      bottom="5"
      h="0"
      display="flex"
      justifyContent="center"
      zIndex={2}
    >
      {more && (
        <Tooltip content="More books below">
          <chakra.button
            type="button"
            aria-label="Scroll to more books"
            w="10"
            h="10"
            mt="-12"
            borderRadius="full"
            borderWidth="1px"
            borderColor={border.default}
            bg={surface.content}
            color={text.primary}
            boxShadow="0 4px 18px rgb(0 0 0 / 14%)"
            display="grid"
            placeItems="center"
            cursor="pointer"
            focusVisibleRing="outside"
            onClick={() =>
              scroller.current?.scrollBy({
                top: scroller.current.clientHeight * 0.7,
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'instant'
                  : 'smooth',
              })
            }
            css={{
              '& svg': {
                animation: 'library-arrow-drift 2s ease-in-out infinite',
              },
              '@keyframes library-arrow-drift': {
                '0%, 100%': { transform: 'translateY(-2px)' },
                '50%': { transform: 'translateY(2px)' },
              },
              '@media (prefers-reduced-motion: reduce)': {
                '& svg': { animation: 'none' },
              },
            }}
          >
            <LibraryArrowIcon aria-hidden="true" size={17} />
          </chakra.button>
        </Tooltip>
      )}
    </Box>
  );
}

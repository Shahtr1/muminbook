import { Box, Button, Text } from '@chakra-ui/react';
import { useEffect, useRef, useState } from 'react';
import { LuChevronDown } from 'react-icons/lu';

export function DailyPassageText({
  ayat,
}: {
  ayat: { uuid: number; text: string; translation: string }[];
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const translation = useRef<HTMLDivElement>(null);
  const [translationBelow, setTranslationBelow] = useState(false);

  useEffect(() => {
    const root = viewport.current;
    const target = translation.current;
    if (!root || !target) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const bounds = entry.rootBounds;
        setTranslationBelow(
          Boolean(
            bounds &&
            bounds.height > 0 &&
            !entry.isIntersecting &&
            entry.boundingClientRect.top >= bounds.bottom
          )
        );
      },
      { root }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  function scrollToTranslation() {
    const scroller = viewport.current;
    const target = translation.current;
    if (!scroller || !target) return;

    scroller.focus({ preventScroll: true });
    scroller.scrollBy({
      top:
        target.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top,
    });
  }

  return (
    <Box className="dashboard-ayah-scroll-area">
      <Box
        className="dashboard-ayah-text"
        ref={viewport}
        tabIndex={0}
        data-dashboard-scroll
        role="region"
        aria-label="Quran passage and translation"
      >
        <Box className="dashboard-ayah-arabic" lang="ar" dir="rtl">
          {ayat.map(({ uuid, text }) => (
            <Text key={uuid}>{text}</Text>
          ))}
        </Box>
        <Box className="dashboard-ayah-translation" ref={translation} lang="en">
          {ayat.map(({ uuid, translation }) => (
            <Text key={uuid}>{translation}</Text>
          ))}
        </Box>
      </Box>
      {translationBelow && (
        <Button
          className="dashboard-pill dashboard-ayah-scroll-cue"
          variant="plain"
          onClick={scrollToTranslation}
        >
          Scroll to translation
          <LuChevronDown aria-hidden="true" />
        </Button>
      )}
    </Box>
  );
}

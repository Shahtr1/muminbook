import { useLayoutEffect, useRef } from 'react';
import {
  useSadaNowPlayingAyah,
  type SadaAyah,
} from '../hooks/useSadaNowPlayingAyah';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';

export function SadaNowPlayingAyat({
  recordingSetId,
  surah,
}: {
  recordingSetId: string;
  surah: number;
}) {
  const { current, passages, loading, unavailable, retry } =
    useSadaNowPlayingAyah(recordingSetId, surah);
  if (unavailable) {
    return (
      <div className="sada-ayat-message">
        <p>Synchronized ayah text is unavailable for this recitation.</p>
      </div>
    );
  }
  if (loading || retry || !current || !passages) {
    return (
      <div className="sada-ayat-message">
        {retry ? (
          <SomethingWentWrong onRetry={retry} />
        ) : loading ? (
          <Loader role="status" aria-label="Loading recitation text" />
        ) : (
          <p>Waiting for the recited ayah.</p>
        )}
      </div>
    );
  }
  return (
    <SadaAyahOverlay surah={surah} current={current} passages={passages} />
  );
}

function Passage({ passage }: { passage: SadaAyah }) {
  return (
    <>
      <p className="sada-ayah-arabic" lang="ar" dir="rtl" translate="no">
        {passage.arabic}
      </p>
      <p className="sada-ayah-translation" lang="en" dir="ltr" translate="no">
        {passage.translation}
      </p>
    </>
  );
}

export function SadaAyahOverlay({
  surah,
  current,
  passages,
}: {
  surah: number;
  current: number;
  passages: readonly SadaAyah[];
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const beforeContext = useRef<HTMLDivElement>(null);
  const afterContext = useRef<HTMLDivElement>(null);
  const index = passages.findIndex(({ number }) => number === current);
  const passage = passages[index];
  const before = passages[index - 1];
  const after = passages[index + 1];

  useLayoutEffect(() => {
    const area = viewport.current;
    const content = text.current;
    if (!area || !content) return;
    function fit() {
      if (!area || !content) return;
      for (const scale of [1, 0.9, 0.8]) {
        content.style.setProperty('--sada-ayah-scale', String(scale));
        if (content.scrollHeight <= area.clientHeight) break;
      }
      for (const neighbor of [beforeContext.current, afterContext.current]) {
        const pair = neighbor?.firstElementChild;
        if (!neighbor || !pair) continue;
        const bounds = neighbor.getBoundingClientRect();
        const pairBounds = pair.getBoundingClientRect();
        neighbor.toggleAttribute(
          'data-fits',
          pairBounds.top >= bounds.top && pairBounds.bottom <= bounds.bottom
        );
      }
    }
    let mounted = true;
    const observer = new ResizeObserver(fit);
    observer.observe(area.parentElement ?? area);
    fit();
    void document.fonts.ready.then(() => {
      if (mounted) fit();
    });
    area.scrollTop = 0;
    return () => {
      mounted = false;
      observer.disconnect();
    };
  }, [current, surah, passage, before, after]);

  if (!passage) return null;
  return (
    <section className="sada-ayat-overlay" aria-label="Recitation text">
      <div
        className="sada-ayah-neighbor"
        ref={beforeContext}
        data-neighbor="before"
        aria-hidden="true"
      >
        {before && (
          <div>
            <Passage passage={before} />
          </div>
        )}
      </div>
      <div
        className="sada-ayah-active sada-scroll"
        aria-label={`Surah ${surah}, ayah ${current}`}
        role="region"
        tabIndex={0}
        ref={viewport}
      >
        <div className="sada-ayah-pair" ref={text}>
          <span className="sada-ayah-reference">
            {surah}:{current}
          </span>
          <Passage passage={passage} />
        </div>
      </div>
      <div
        className="sada-ayah-neighbor"
        ref={afterContext}
        data-neighbor="after"
        aria-hidden="true"
      >
        {after && (
          <div>
            <Passage passage={after} />
          </div>
        )}
      </div>
      <p className="sada-ayat-credit">
        Saheeh International · Quran Foundation
      </p>
    </section>
  );
}

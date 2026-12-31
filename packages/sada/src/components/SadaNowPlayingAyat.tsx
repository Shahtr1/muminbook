import { useLayoutEffect, useRef } from 'react';
import {
  useSadaNowPlayingAyah,
  type SadaAyah,
  type OfflineSadaText,
} from '../playback/hooks/useSadaNowPlayingAyah';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';

export function SadaNowPlayingAyat({
  recordingSetId,
  surah,
  offlineText,
  allowOnlineText,
  offlineEditionKey,
}: {
  recordingSetId: string;
  surah: number;
  offlineText?: OfflineSadaText;
  allowOnlineText?: boolean;
  offlineEditionKey?: string;
}) {
  const { current, passages, loading, unavailable, retry } =
    useSadaNowPlayingAyah(
      recordingSetId,
      surah,
      offlineText,
      allowOnlineText,
      offlineEditionKey
    );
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
          <SomethingWentWrong retryTarget="page" onRetry={retry} />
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

type PassageFrame = {
  number: number;
  node: HTMLDivElement;
  left: number;
  top: number;
  width: number;
  height: number;
  fontSize: number;
  active: boolean;
};

export function SadaAyahOverlay({
  surah,
  current,
  passages,
}: {
  surah: number;
  current: number;
  passages: readonly SadaAyah[];
}) {
  const overlay = useRef<HTMLElement>(null);
  const transitionLayer = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const beforeContext = useRef<HTMLDivElement>(null);
  const afterContext = useRef<HTMLDivElement>(null);
  const previous = useRef<{
    surah: number;
    current: number;
    frames: PassageFrame[];
    scrollable: boolean;
  }>(undefined);
  const index = passages.findIndex(({ number }) => number === current);
  const passage = passages[index];
  const before = passages[index - 1];
  const after = passages[index + 1];

  useLayoutEffect(() => {
    const root = overlay.current;
    const layer = transitionLayer.current;
    const area = viewport.current;
    const content = text.current;
    if (!root || !layer || !area || !content) return;
    const previousAyah = previous.current;
    const animations: Animation[] = [];
    let mounted = true;

    function finish() {
      animations.forEach((animation) => animation.cancel());
      animations.length = 0;
      layer?.replaceChildren();
      root?.removeAttribute('data-sliding');
    }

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

    function snapshot() {
      const bounds = root!.getBoundingClientRect();
      const frames: PassageFrame[] = [];
      for (const { number, node, active } of [
        {
          number: before?.number,
          node: beforeContext.current?.hasAttribute('data-fits')
            ? beforeContext.current.firstElementChild
            : null,
          active: false,
        },
        { number: current, node: content, active: true },
        {
          number: after?.number,
          node: afterContext.current?.hasAttribute('data-fits')
            ? afterContext.current.firstElementChild
            : null,
          active: false,
        },
      ]) {
        if (!number || !(node instanceof HTMLDivElement)) continue;
        const rect = node.getBoundingClientRect();
        const arabic = node.querySelector('.sada-ayah-arabic');
        frames.push({
          number,
          node: node.cloneNode(true) as HTMLDivElement,
          left: rect.left - bounds.left,
          top: rect.top - bounds.top,
          width: rect.width,
          height: rect.height,
          fontSize: arabic ? parseFloat(getComputedStyle(arabic).fontSize) : 1,
          active,
        });
      }
      return {
        surah,
        current,
        frames,
        scrollable: area!.scrollHeight > area!.clientHeight + 1,
      };
    }

    const refit = () => {
      finish();
      fit();
      previous.current = snapshot();
    };
    area.scrollTop = 0;
    fit();
    const next = snapshot();
    previous.current = next;
    if (
      previousAyah?.surah === surah &&
      Math.abs(current - previousAyah.current) === 1 &&
      !previousAyah.scrollable &&
      !next.scrollable &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const direction = Math.sign(current - previousAyah.current);
      const timing = { duration: 350, easing: 'ease-in-out' };
      const firstByNumber = new Map(
        previousAyah.frames.map((frame) => [frame.number, frame])
      );
      const lastByNumber = new Map(
        next.frames.map((frame) => [frame.number, frame])
      );
      const numbers = new Set([
        ...firstByNumber.keys(),
        ...lastByNumber.keys(),
      ]);
      root.setAttribute('data-sliding', '');
      for (const number of numbers) {
        const first = firstByNumber.get(number);
        const last = lastByNumber.get(number);
        const frame = last ?? first!;
        const node = frame.node;
        node.classList.add('sada-ayah-transition-item');
        node.dataset.ayahTransition = `${surah}:${number}`;
        node.dataset.ayahTone = frame.active ? 'active' : 'neighbor';
        Object.assign(node.style, {
          left: `${frame.left}px`,
          top: `${frame.top}px`,
          width: `${frame.width}px`,
        });
        layer.append(node);
        const opacity = (item?: PassageFrame) =>
          item ? (item.active ? 1 : 0.58) : 0;
        const center = (item: PassageFrame) => item.top + item.height / 2;
        const origin = first
          ? center(first)
          : direction > 0
            ? layer.clientHeight + frame.height / 2
            : -frame.height / 2;
        const destination = last
          ? center(last)
          : direction > 0
            ? -frame.height / 2
            : layer.clientHeight + frame.height / 2;
        const offsetX =
          first && last
            ? first.left + first.width / 2 - (last.left + last.width / 2)
            : 0;
        const startScale = first && last ? first.fontSize / last.fontSize : 1;
        const transform = (x: number, y: number, scale: number) =>
          `translate(${x}px, ${y}px) scale(${scale})`;
        animations.push(
          node.animate(
            [
              {
                transform: transform(
                  offsetX,
                  origin - center(frame),
                  startScale
                ),
                opacity: opacity(first),
              },
              {
                transform: transform(0, destination - center(frame), 1),
                opacity: opacity(last),
              },
            ],
            timing
          )
        );
      }
      animations.at(-1)!.onfinish = refit;
    }
    const observer = new ResizeObserver(() => {
      // The first notification is expected immediately after observation.
      // Only refit when the available content area actually changes.
      const bounds = root.getBoundingClientRect();
      if (bounds.width !== observedWidth || bounds.height !== observedHeight) {
        observedWidth = bounds.width;
        observedHeight = bounds.height;
        refit();
      }
    });
    let { width: observedWidth, height: observedHeight } =
      root.getBoundingClientRect();
    observer.observe(root);
    void document.fonts.ready.then(() => {
      if (mounted && !animations.length) refit();
    });
    return () => {
      mounted = false;
      observer.disconnect();
      finish();
    };
  }, [current, surah, passage, before, after]);

  if (!passage) return null;
  return (
    <section
      ref={overlay}
      className="sada-ayat-overlay"
      aria-label="Recitation text"
    >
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
      <div
        ref={transitionLayer}
        className="sada-ayah-transition-layer"
        aria-hidden="true"
      />
      <p className="sada-ayat-credit">
        Saheeh International · Quran Foundation
      </p>
    </section>
  );
}

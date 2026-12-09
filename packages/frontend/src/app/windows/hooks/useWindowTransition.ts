import { useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

function canAnimate(frame: HTMLDivElement | null): frame is HTMLDivElement {
  return Boolean(
    frame?.animate &&
    !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

const fullSize = {
  opacity: 1,
  transform: 'none',
  borderRadius: '0px',
  boxShadow: 'none',
};
const movingFrame = {
  borderRadius: '12px',
  boxShadow:
    '0 18px 44px rgba(0, 0, 0, .38), 0 0 0 1px rgba(100, 116, 139, .65)',
};

export const windowEntrance = {
  duration: 290,
  easing: 'cubic-bezier(.2, .7, .25, 1)',
};

function getTabKeyframes(frame: HTMLDivElement, tabBar: HTMLDivElement | null) {
  const bounds = frame.getBoundingClientRect();
  const tab = tabBar?.querySelector('[data-window-tab][data-active]');
  const target = tab?.getBoundingClientRect();
  const bar = tabBar?.getBoundingClientRect() ?? bounds;
  const targetX = target
    ? Math.min(Math.max(target.x + target.width / 2, bar.left), bar.right)
    : bar.x + bar.width / 2;
  const x = targetX - (bounds.x + bounds.width / 2);
  const y =
    (target ? target.y + target.height / 2 : bar.bottom) -
    (bounds.y + bounds.height / 2);
  const scaleX = Math.min((target?.width ?? 88) / bounds.width, 1);
  const scaleY = Math.min((target?.height ?? 28) / bounds.height, 1);

  return [
    fullSize,
    {
      ...movingFrame,
      opacity: 0.95,
      transform: `translate(${x * 0.44}px, ${y * 0.6}px) scale(${(1 + scaleX) * 0.42}, ${(1 + scaleY) * 0.32})`,
    },
    {
      ...movingFrame,
      opacity: 0,
      transform: `translate(${x}px, ${y}px) scale(${scaleX}, ${scaleY})`,
    },
  ];
}

export function useWindowTransition(animateEntrance: boolean) {
  const { pathname } = useLocation();
  const frameRef = useRef<HTMLDivElement>(null);
  const tabBarRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<Animation | null>(null);
  const isLeaving = useRef(false);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (animateEntrance && canAnimate(frame)) {
      const tabBar = tabBarRef.current;
      const keyframes = tabBar?.querySelector('[data-window-tab][data-active]')
        ? getTabKeyframes(frame, tabBar).reverse()
        : [{ opacity: 0, transform: 'translateY(28px) scale(.86)' }, fullSize];
      // Keep entrance motion on the compositor while the app paints its content.
      animationRef.current = frame.animate(
        keyframes.map(({ opacity, transform }) => ({ opacity, transform })),
        windowEntrance
      );
    }

    return () => {
      animationRef.current?.cancel();
      animationRef.current = null;
      isLeaving.current = false;
    };
  }, [animateEntrance, pathname]);

  const leaveWindow = (action: 'close' | 'minimize', onLeave: () => void) => {
    if (isLeaving.current) return;
    const frame = frameRef.current;
    if (!canAnimate(frame)) {
      onLeave();
      return;
    }

    const { opacity, transform, borderRadius, boxShadow } =
      getComputedStyle(frame);
    animationRef.current?.cancel();
    isLeaving.current = true;
    const keyframes =
      action === 'minimize'
        ? getTabKeyframes(frame, tabBarRef.current).slice(1)
        : [
            {
              ...movingFrame,
              opacity: 0.9,
              transform: 'translateY(8px) scale(.93)',
            },
            {
              ...movingFrame,
              opacity: 0,
              transform: 'translateY(30px) scale(.78)',
            },
          ];
    const animation = frame.animate(
      [{ opacity, transform, borderRadius, boxShadow }, ...keyframes],
      {
        duration: action === 'minimize' ? 380 : 260,
        easing: 'cubic-bezier(.32, 0, .5, 1)',
        fill: 'forwards',
      }
    );
    animationRef.current = animation;
    animation.onfinish = () => {
      // Keep the outgoing frame hidden until the router commits the destination.
      if (animationRef.current === animation) onLeave();
    };
  };

  return { frameRef, tabBarRef, leaveWindow };
}

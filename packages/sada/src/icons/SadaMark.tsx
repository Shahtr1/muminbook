import { chakra } from '@chakra-ui/react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import { useId } from 'react';
import { sadaPalette } from '../sadaColors';

type MarkProps = Pick<IconProps, 'dimensions' | 'activeColor'> & {
  mode?: 'light' | 'dark';
};

export function SadaMark({
  dimensions = '24px',
  activeColor,
  mode,
}: MarkProps) {
  const id = useId();
  const { colorMode } = useColorMode();
  const dark = (mode ?? colorMode) === 'dark';
  const charcoal = sadaPalette.content.dark;
  const white = sadaPalette.iconActive.dark;

  return (
    <chakra.svg
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      data-sada-mark=""
      viewBox="16 80 348 194"
      boxSize={dimensions}
      flexShrink={0}
      display="block"
      color={activeColor ?? (dark ? white : charcoal)}
    >
      <defs>
        <linearGradient id={`${id}-fade`}>
          <stop stopColor="white" stopOpacity="0" />
          <stop offset="24%" stopColor="white" />
          <stop offset="65%" stopColor="white" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}-wave-mask`}>
          <rect
            x="16"
            y="80"
            width="348"
            height="135"
            fill={`url(#${id}-fade)`}
          />
        </mask>
        <linearGradient
          id={`${id}-wave`}
          x1="155"
          y1="119"
          x2="211"
          y2="190"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="currentColor" />
          <stop offset="31%" stopColor="currentColor" />
          <stop offset="64%" stopColor="currentColor" stopOpacity="0.37" />
          <stop offset="78%" stopColor="currentColor" stopOpacity="0.13" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.59" />
        </linearGradient>
        <linearGradient
          id={`${id}-echo`}
          x1="135"
          y1="169"
          x2="174"
          y2="208"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="currentColor" stopOpacity="0.16" />
          <stop offset="65%" stopColor="currentColor" stopOpacity="0.34" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id={`${id}-curl`}
          x1="107"
          y1="199"
          x2="133"
          y2="271"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="currentColor" />
          <stop offset="28%" stopColor="currentColor" stopOpacity="0.87" />
          <stop offset="58%" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="67%" stopColor="currentColor" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.78" />
        </linearGradient>
        <linearGradient
          id={`${id}-word`}
          x1="258"
          y1="179"
          x2="305"
          y2="252"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="currentColor" />
          <stop offset="45%" stopColor="currentColor" />
          <stop offset="71%" stopColor="currentColor" stopOpacity="0.46" />
          <stop offset="79%" stopColor="currentColor" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.83" />
        </linearGradient>
      </defs>

      <path
        mask={`url(#${id}-wave-mask)`}
        fill={`url(#${id}-wave)`}
        d="M17 169c21-2 40-1 51-6 13-6 19-23 28-21 8 2 11 18 17 18 7 0 13-42 25-42 9 0 13 30 18 30 6 0 13-67 33-67 21 0 24 66 34 67 7 1 15-25 24-25 10 0 13 17 29 25 16 8 46 4 79 6h-84c-21 0-31 4-40 16-6 8-9 19-12 13-5-10-8-29-20-29-17 0-34 34-48 40-14 6-23-9-31-16-11-10-10 14-17 8-6-6-7-17-19-18z"
      />
      <path
        fill={`url(#${id}-echo)`}
        d="M106 177c10-6 14 40 27 37 12-3 25-60 51-84-12 20-22 49-33 64-14 19-28-10-34-17-5-6-8-3-11 0z"
      />
      <path
        fill={`url(#${id}-curl)`}
        d="M105 182C89 201 84 216 95 232c12 18 54 13 89-5 6-3 2-6-6-7-9-1-20 3-25-6-6-13 20-46 43-51 9-2 15 2 10 10l-6 9c-4-6-14-2-23 2-8 5-13 10-10 13 3 4 16 4 22 5 17 3 13 15 1 31-18 23-53 40-77 40-31 0-47-18-41-45 4-17 17-33 33-46z"
      />
      <path
        fill={`url(#${id}-word)`}
        fillRule="evenodd"
        d="M203 222c3-4 5-5 5-4-4 8 0 11 10 11 13 0 23-8 22-17l-1-12 7-9 5 21c2 8 9 13 16 12 6-1 11-6 14-13 1 8 4 12 9 14 11-18 27-37 46-41 15-3 26 5 26 20 0 22-26 43-55 44-16 0-28-6-32-15-4 9-12 14-19 12-7-2-12-10-14-23-6 17-17 30-33 30-15 0-16-13-6-30zm91 3c18 5 45 0 57-10 4-4-3-10-13-11-16-2-33 8-44 21z"
      />
      <path
        fill="currentColor"
        d="M229 191c5-9 18-15 39-23l-4 7zm59-7c6-9 19-14 42-24l-6 7z"
      />
    </chakra.svg>
  );
}

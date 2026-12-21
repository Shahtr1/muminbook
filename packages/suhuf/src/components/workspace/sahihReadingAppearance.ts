import type { SystemStyleObject } from '@chakra-ui/react';
import { suhufColors } from '../../suhufColors';

const footnoteMarkerSizing = { scale: 0.85, padding: 4, minWidth: 24 };

export const sahihReadingAppearance = {
  fontFamily: 'Georgia, Cambria, "Times New Roman", serif',
  endPadding: 32,
  footnoteMarkerSizing,
  viewport: {
    bg: {
      base: suhufColors.content.light,
      _dark: suhufColors.content.dark,
    },
  },
  page: {
    w: 'calc(100% - max(clamp(8px, 16%, 32px), min(9%, 112px)))',
    maxW: '62ch',
    mx: 'auto',
    color: { base: '#202020', _dark: '#ededed' },
    '--translation-division-color': { base: '#404040', _dark: '#d4d4d4' },
  },
  chapter: {
    h: '100%',
    display: 'flex',
    flexDir: 'column',
    justifyContent: 'end',
    alignItems: 'center',
    textAlign: 'center',
    color: { base: '#262626', _dark: '#f5f5f5' },
    '--surah-separator-space': '0.8em',
    pb: 'calc(var(--surah-separator-space) - 0.25em)',
    '& [data-reading-chapter-separator]': {
      mt: 'var(--surah-separator-space)',
      w: 'full',
      borderTop: '1px solid',
      borderColor: { base: '#cecece', _dark: '#474747' },
    },
  },
  ayahNumber: {
    display: 'inline-block',
    color: { base: '#595959', _dark: '#bcbcbc' },
    userSelect: 'none',
  },
  footnoteMarker: {
    fontFamily: 'inherit',
    fontSize: `${footnoteMarkerSizing.scale}em`,
    lineHeight: '1',
    verticalAlign: '0.2em',
    color: { base: '#525252', _dark: '#d4d4d4' },
    minW: `${footnoteMarkerSizing.minWidth}px`,
    px: `${footnoteMarkerSizing.padding}px`,
    borderRadius: 'sm',
    textDecoration: 'underline',
    cursor: 'pointer',
    userSelect: 'none',
    focusVisibleRing: 'inside',
    position: 'relative',
    _after: {
      content: '""',
      position: 'absolute',
      insetBlock: '-5px',
      insetInline: 0,
    },
  },
} satisfies {
  fontFamily: string;
  endPadding: number;
  footnoteMarkerSizing: typeof footnoteMarkerSizing;
} & Record<
  'viewport' | 'page' | 'chapter' | 'ayahNumber' | 'footnoteMarker',
  SystemStyleObject
>;

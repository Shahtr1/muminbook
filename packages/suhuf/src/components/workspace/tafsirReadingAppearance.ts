import type { TafsirAppearance } from '@muminbook/web/reading/components/content/TafsirContent';
import { sahihReadingAppearance } from './sahihReadingAppearance';

export const tafsirReadingAppearance = {
  fontFamily: 'Georgia, "ArabicFont", "Times New Roman", serif',
  viewport: sahihReadingAppearance.viewport,
  page: {
    w: 'calc(100% - clamp(32px, 10%, 96px))',
    maxW: '65ch',
    mx: 'auto',
    color: sahihReadingAppearance.page.color,
    '& [data-reading-presentation="heading"]': {
      color: sahihReadingAppearance.chapter.color,
    },
    '& [data-reading-presentation="arabic"]': {
      color: sahihReadingAppearance.page.color,
      unicodeBidi: 'isolate',
    },
  },
  reference: {
    h: 'full',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'inherit',
    fontSize: '0.8em',
    letterSpacing: '0.025em',
    color: sahihReadingAppearance.ayahNumber.color,
    borderBottom: '1px solid',
    borderColor:
      sahihReadingAppearance.chapter['& [data-reading-chapter-separator]']
        .borderColor,
    mb: '0.3em',
  },
} satisfies TafsirAppearance;

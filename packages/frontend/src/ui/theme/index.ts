import { extendTheme } from '@chakra-ui/react';
import { mode } from '@chakra-ui/theme-tools';
import buttonTheme from '@/ui/theme/buttonTheme';
import linkTheme from '@/ui/theme/linkTheme';
import inputTheme from '@/ui/theme/inputTheme';
import selectTheme from '@/ui/theme/selectTheme';
import radioTheme from '@/ui/theme/radioTheme';
import checkboxTheme from '@/ui/theme/checkboxTheme';
import textTheme from '@/ui/theme/textTheme';
import colors from '@/ui/theme/colors';
import formLabelTheme from '@/ui/theme/formLabelTheme';
import alertTheme from '@/ui/theme/alertTheme';
import spacings from '@/ui/theme/spacings';
import menuItemTheme from '@/ui/theme/menuItemTheme';
import skeletonTheme from '@/ui/theme/skeletonTheme';
import { tooltipTheme } from '@/ui/theme/tooltipTheme';
import modalTheme from '@/ui/theme/modalTheme';

const config = {
  initialColorMode: 'light',
  useSystemColorMode: false,
};

const styles = {
  global: (props) => ({
    html: {
      [`@media screen and (min-width: ${props.theme.breakpoints.md})`]: {
        '--muminbook-font-size-12': '0.8125rem',
        '--muminbook-font-size-13': '0.875rem',
      },
    },
    body: {
      color: mode('black', 'whiteAlpha.900')(props),
      bg: mode('bg.light', 'bg.dark')(props),
      fontFamily: "'Nunito Sans', sans-serif",
      scrollbarWidth: 'none',
      msOverflowStyle: 'none',
    },
    'body::-webkit-scrollbar, *::-webkit-scrollbar': {
      display: 'none',
    },
    '@font-face': [
      {
        fontFamily: 'ArabicFont',
        src: "url('/fonts/al_mushaf-font.ttf') format('truetype')",
        fontWeight: 'normal',
        fontStyle: 'normal',
        fontDisplay: 'swap',
      },
      {
        fontFamily: 'IndoPakQuranWBW',
        src: "url('/fonts/indopak-wbw.ttf') format('truetype')",
        fontWeight: 'normal',
        fontStyle: 'normal',
        fontDisplay: 'swap',
      },
      {
        fontFamily: 'QuattrocentoRegular',
        src: "url('/fonts/Quattrocento/Quattrocento-Regular.ttf') format('truetype')",
        fontStyle: 'normal',
        fontDisplay: 'swap',
      },
    ],
  }),
};

const components = {
  Alert: alertTheme,
  Link: linkTheme,
  Button: buttonTheme,
  Input: inputTheme,
  Select: selectTheme,
  Radio: radioTheme,
  Checkbox: checkboxTheme,
  Text: textTheme,
  FormLabel: formLabelTheme,
  Menu: menuItemTheme,
  Skeleton: skeletonTheme,
  Tooltip: tooltipTheme,
  Modal: modalTheme,
};

const theme = extendTheme({
  config,
  styles,
  colors,
  fontSizes: {
    xs: 'var(--muminbook-font-size-12, 0.75rem)',
    text12: 'var(--muminbook-font-size-12, 12px)',
    text13: 'var(--muminbook-font-size-13, 13px)',
  },
  components,
  ...spacings,
});

export default theme;

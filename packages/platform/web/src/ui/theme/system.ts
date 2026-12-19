import { createSystem, defaultConfig, defineConfig } from '@chakra-ui/react';
import colors, { gradients } from './colors';
import { palettes } from './palettes';
import spacings from './spacings';
import { recipes, slotRecipes } from './recipes';

type Tokens = { [key: string]: { value: string } | Tokens };

const neutralBorder = {
  value: { _light: '{colors.gutter.light}', _dark: '{colors.gutter.dark}' },
};

const overlayTrigger =
  ':is([data-overlay-trigger], [data-part="trigger"]:is([data-scope="menu"], [data-scope="popover"]))';

function tokens(values: Record<string, string | object>): Tokens {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      typeof value === 'string' ? { value } : tokens(value as typeof values),
    ])
  );
}

const system = createSystem(
  defaultConfig,
  defineConfig({
    disableLayers: true,
    globalCss: {
      ':root': {
        '--muminbook-text-color': 'colors.text.primary',
        '--muminbook-subtle-text-color': 'colors.text.secondary',
        '--muminbook-ghost-button-color': 'colors.brand.600',
        '--muminbook-overlay-focus-color': 'colors.brand.600',
      },
      ':root.dark': {
        '--muminbook-text-color': 'colors.whiteAlpha.900',
        '--muminbook-subtle-text-color': 'colors.whiteAlpha.600',
        '--muminbook-ghost-button-color': 'colors.brand.200',
        '--muminbook-overlay-focus-color': 'colors.brand.300',
      },
      ':root:has([data-window-tab-bar])': {
        '--app-toast-bottom-clearance': spacings.sizes['window-tab-bar-height'],
      },
      [`:root[data-pointer-input] ${overlayTrigger}`]: { outline: 'none' },
      [`:root:not([data-pointer-input]) ${overlayTrigger}`]: {
        _focusVisible: {
          outlineStyle: 'solid',
          outlineWidth: '2px',
          outlineOffset: '-2px',
          outlineColor: 'var(--muminbook-overlay-focus-color)',
        },
      },
      html: {
        '@media screen and (min-width: 48em)': {
          '--muminbook-font-size-12': '0.8125rem',
          '--muminbook-font-size-13': '0.875rem',
        },
      },
      body: {
        color: { base: 'black', _dark: 'whiteAlpha.900' },
        bg: { base: 'bg.light', _dark: 'bg.dark' },
        fontFamily: "'Nunito Sans', sans-serif",
        scrollbarWidth: 'none',
      },
      'body::-webkit-scrollbar, *::-webkit-scrollbar, *::-webkit-scrollbar-button':
        {
          display: 'none',
        },
    },
    theme: {
      semanticTokens: {
        colors: {
          border: {
            DEFAULT: neutralBorder,
            muted: neutralBorder,
            subtle: neutralBorder,
            emphasized: neutralBorder,
          },
        },
      },
      recipes,
      slotRecipes: Object.fromEntries(
        Object.entries(slotRecipes).map(([key, recipe]) => [
          key,
          {
            slots: defaultConfig.theme?.slotRecipes?.[key]?.slots ?? [],
            ...recipe,
          },
        ])
      ),
      breakpoints: {
        sm: '30em',
        md: '48em',
        lg: '62em',
        xl: '80em',
        '2xl': '96em',
      },
      tokens: {
        colors: tokens({ ...palettes, ...colors }),
        gradients: tokens(gradients),
        sizes: tokens(spacings.sizes),
        spacing: tokens(spacings.space),
        fontSizes: tokens({
          xs: 'var(--muminbook-font-size-12, 0.75rem)',
          text12: 'var(--muminbook-font-size-12, 12px)',
          text13: 'var(--muminbook-font-size-13, 13px)',
        }),
        shadows: tokens({
          sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
          md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        }),
        radii: tokens({ sm: '0.125rem', md: '0.375rem', lg: '0.5rem' }),
        fonts: tokens({
          heading:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
          mono: 'SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
        }),
      },
    },
  })
);

export default system;

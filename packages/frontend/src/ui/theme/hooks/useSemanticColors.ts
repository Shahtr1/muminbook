import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useColorMode } from '@/app/platform/ColorMode';
import { useMemo } from 'react';

/** Returns UI colors for the current light or dark theme and window or page mode. */
export const useSemanticColors = () => {
  const { colorMode } = useColorMode();
  const queryClient = useQueryClient();

  const isLightMode = colorMode === 'light';

  // AppContainer updates this cache entry when navigation enters or leaves a window route.
  const { data: isWindowMode = false } = useQuery({
    queryKey: ['windowMode'],
    queryFn: () => queryClient.getQueryData(['windowMode']) ?? false,
    initialData: () => queryClient.getQueryData(['windowMode']) ?? false,
    staleTime: Infinity,
  });

  /** Groups the light and dark colors for one UI role. */
  const createColorModePair = (light, dark) => ({ light, dark });

  /** Picks the light or dark color from a pair using the active theme. */
  const resolveLightOrDarkColor = (tokenPair) =>
    isLightMode ? tokenPair.light : tokenPair.dark;

  /** Groups two light/dark pairs for a UI role that differs between windows and pages. */
  const createWindowModePair = (windowColors, pageColors) => ({
    windowColors,
    pageColors,
  });

  /** Named light/dark pairs used by the returned colors and the `invert` lookup. */
  const colorModePairs = {
    textPrimary: createColorModePair('text.primary', 'whiteAlpha.900'),
    textDisabled: createColorModePair('text.secondary', 'text.disabled'),
    textContrast: createColorModePair('white', 'text.primary'),

    iconActive: createColorModePair('wn.bold.light', 'wn.bold.dark'),

    borderDefault: createColorModePair('gray.300', 'whiteAlpha.500'),
    borderSubtle: createColorModePair('gray.300', 'whiteAlpha.300'),
    borderLight: createColorModePair('gray.200', 'whiteAlpha.300'),
    borderError: createColorModePair('red.500', 'red.300'),

    stateActive: createColorModePair('active.light', 'active.dark'),
    stateDefault: createColorModePair('default.light', 'default.dark'),

    gutter: createColorModePair('wn.gutter.light', 'wn.gutter.dark'),
  };

  /** Window/page pairs used by the returned colors and the `invertWin` lookup. */
  const windowModePairs = {
    surfaceBase: createWindowModePair(
      createColorModePair('wn.bg.light', 'wn.bg.dark'),
      createColorModePair('gray.50', 'gray.900')
    ),

    surfaceContent: createWindowModePair(
      createColorModePair('wn.bg_content.light', 'wn.bg_content.dark'),
      createColorModePair('white', 'gray.800')
    ),

    iconDefault: createWindowModePair(
      createColorModePair('wn.icon.light', 'wn.icon.dark'),
      createColorModePair('gray.700', 'gray.300')
    ),

    iconHover: createWindowModePair(
      createColorModePair('wn.icon.hover.light', 'wn.icon.hover.dark'),
      createColorModePair('gray.200', 'gray.600')
    ),
  };

  /** Selects the window or page pair first, then picks its light or dark color. */
  const resolveColorForWindowMode = ({
    windowColors,
    pageColors,
  }: ReturnType<typeof createWindowModePair>) =>
    resolveLightOrDarkColor(isWindowMode ? windowColors : pageColors);

  /** Maps each registered light token to its dark counterpart and back. */
  const lightDarkInverseMap = useMemo(() => {
    const map = new Map();

    Object.values(colorModePairs).forEach(({ light, dark }) => {
      map.set(light, dark);
      map.set(dark, light);
    });

    return map;
  }, []);

  /** Returns the paired token for the opposite theme, or the input if it has no pair. */
  const invert = (token) => lightDarkInverseMap.get(token) ?? token;

  /** Maps window and page tokens in both directions within the same light or dark theme. */
  const windowPageInverseMap = useMemo(() => {
    const map = new Map();

    Object.values(windowModePairs).forEach(({ windowColors, pageColors }) => {
      map.set(windowColors.light, pageColors.light);
      map.set(pageColors.light, windowColors.light);

      map.set(windowColors.dark, pageColors.dark);
      map.set(pageColors.dark, windowColors.dark);
    });

    return map;
  }, []);

  /** Returns the paired window or page token, or the input if it has no pair. */
  const invertWin = (token: any) => windowPageInverseMap.get(token) ?? token;

  /* =========================================================
     RESOLVED SEMANTIC GROUPS
     ========================================================= */

  const surface = {
    page: resolveLightOrDarkColor(createColorModePair('bg.light', 'bg.dark')),
    base: resolveColorForWindowMode(windowModePairs.surfaceBase),
    content: resolveColorForWindowMode(windowModePairs.surfaceContent),
    elevated: resolveLightOrDarkColor(createColorModePair('white', 'gray.800')),
    subtle: resolveLightOrDarkColor(
      createColorModePair('gray.100', 'gray.700')
    ),
    gutter: resolveLightOrDarkColor(colorModePairs.gutter),
  };

  const text = {
    primary: resolveLightOrDarkColor(colorModePairs.textPrimary),
    secondary: 'text.secondary',
    disabled: resolveLightOrDarkColor(colorModePairs.textDisabled),
    contrast: resolveLightOrDarkColor(colorModePairs.textContrast),
  };

  const icon = {
    default: resolveColorForWindowMode(windowModePairs.iconDefault),
    hover: resolveColorForWindowMode(windowModePairs.iconHover),
    muted: resolveLightOrDarkColor(createColorModePair('gray.600', 'gray.400')),
    active: resolveLightOrDarkColor(colorModePairs.iconActive),
  };

  const border = {
    default: resolveLightOrDarkColor(colorModePairs.borderDefault),
    subtle: resolveLightOrDarkColor(colorModePairs.borderSubtle),
    light: resolveLightOrDarkColor(colorModePairs.borderLight),
    error: resolveLightOrDarkColor(colorModePairs.borderError),
  };

  const state = {
    hoverSurface: resolveLightOrDarkColor(
      createColorModePair('gray.100', 'gray.700')
    ),
    active: resolveLightOrDarkColor(colorModePairs.stateActive),
    default: resolveLightOrDarkColor(colorModePairs.stateDefault),
  };

  const overlay = {
    subtle: resolveLightOrDarkColor(
      createColorModePair('rgba(0,0,0,0.1)', 'rgba(255,255,255,0.1)')
    ),
    strong: resolveLightOrDarkColor(
      createColorModePair('rgba(0,0,0,0.15)', 'rgba(255,255,255,0.15)')
    ),
  };

  const brand = {
    primary: resolveLightOrDarkColor(
      createColorModePair('brand.500', 'brand.300')
    ),
    hover: resolveLightOrDarkColor(
      createColorModePair('brand.400', 'brand.600')
    ),
    solid: 'brand.500',
    dark: resolveLightOrDarkColor(
      createColorModePair('brand.700', 'brand.500')
    ),
  };

  return {
    surface,
    text,
    icon,
    border,
    state,
    overlay,
    brand,

    invert,
    invertWin,

    isWin: isWindowMode,
  };
};

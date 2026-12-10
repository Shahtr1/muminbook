import { useColorMode } from '@/app/platform/ColorMode';
import { useContext, useMemo } from 'react';
import { WindowAppearanceContext } from '../WindowAppearanceContext';

/** Groups the light and dark colors for one UI role. */
const createColorModePair = (light: string, dark: string) => ({ light, dark });

/** Gives a window the regular page colors when it supplies no override for a role. */
const createAppColorPair = (
  defaultColors: ReturnType<typeof createColorModePair>,
  appColors = defaultColors
) => ({ appColors, defaultColors });

/** Returns UI colors for the current light or dark theme and window or page mode. */
export const useSemanticColors = () => {
  const { colorMode } = useColorMode();
  const appearance = useContext(WindowAppearanceContext);
  const windowColors = appearance?.colors;
  const isWindowMode = appearance !== undefined;
  const isLightMode = colorMode === 'light';

  /** Picks the light or dark color from a pair using the active theme. */
  const resolveLightOrDarkColor = (
    tokenPair: ReturnType<typeof createColorModePair>
  ) => (isLightMode ? tokenPair.light : tokenPair.dark);

  /** Named light/dark pairs used by the returned colors and the `invert` lookup. */
  const colorModePairs = {
    textPrimary: createColorModePair('text.primary', 'whiteAlpha.900'),
    textDisabled: createColorModePair('text.secondary', 'text.disabled'),
    textContrast: createColorModePair('white', 'text.primary'),

    iconActive:
      windowColors?.iconActive ??
      createColorModePair('iconTone.strong.light', 'iconTone.strong.dark'),

    borderDefault: createColorModePair('gray.300', 'whiteAlpha.500'),
    borderSubtle: createColorModePair('gray.300', 'whiteAlpha.300'),
    borderLight: createColorModePair('gray.200', 'whiteAlpha.300'),
    borderError: createColorModePair('red.500', 'red.300'),

    stateActive: createColorModePair('active.light', 'active.dark'),
    stateDefault: createColorModePair('default.light', 'default.dark'),

    gutter:
      windowColors?.gutter ??
      createColorModePair('gutter.light', 'gutter.dark'),
  };

  /** Window/page pairs used by the returned colors and the `invertWin` lookup. */
  const appColorPairs = useMemo(
    () => ({
      surfaceBase: createAppColorPair(
        createColorModePair('gray.50', 'gray.900'),
        windowColors?.frame
      ),
      surfaceContent: createAppColorPair(
        createColorModePair('white', 'gray.800'),
        windowColors?.content
      ),
      iconDefault: createAppColorPair(
        createColorModePair('gray.700', 'gray.300'),
        windowColors?.icon
      ),
      iconHover: createAppColorPair(
        createColorModePair('gray.200', 'gray.600'),
        windowColors?.iconHover
      ),
    }),
    [windowColors]
  );

  /** Picks the current theme's color from the app override or the default pair. */
  const resolveAppColor = ({
    appColors,
  }: ReturnType<typeof createAppColorPair>) =>
    resolveLightOrDarkColor(appColors);

  /** Maps each registered light token to its dark counterpart and back. */
  const lightDarkInverseMap = useMemo(() => {
    const map = new Map();

    Object.values(colorModePairs).forEach(({ light, dark }) => {
      map.set(light, dark);
      map.set(dark, light);
    });

    return map;
  }, [windowColors]);

  /** Returns the paired token for the opposite theme, or the input if it has no pair. */
  const invert = (token) => lightDarkInverseMap.get(token) ?? token;

  /** Maps window and page tokens in both directions within the same light or dark theme. */
  const windowPageInverseMap = useMemo(() => {
    const map = new Map();

    Object.values(appColorPairs).forEach(({ appColors, defaultColors }) => {
      map.set(appColors.light, defaultColors.light);
      map.set(defaultColors.light, appColors.light);

      map.set(appColors.dark, defaultColors.dark);
      map.set(defaultColors.dark, appColors.dark);
    });

    return map;
  }, [appColorPairs]);

  /** Returns the paired window or page token, or the input if it has no pair. */
  const invertWin = (token: any) => windowPageInverseMap.get(token) ?? token;

  /* =========================================================
     RESOLVED SEMANTIC GROUPS
     ========================================================= */

  const surface = {
    page: resolveLightOrDarkColor(createColorModePair('bg.light', 'bg.dark')),
    base: resolveAppColor(appColorPairs.surfaceBase),
    content: resolveAppColor(appColorPairs.surfaceContent),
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
    default: resolveAppColor(appColorPairs.iconDefault),
    hover: resolveAppColor(appColorPairs.iconHover),
    muted: resolveLightOrDarkColor(createColorModePair('gray.600', 'gray.400')),
    active: resolveLightOrDarkColor(colorModePairs.iconActive),
  };

  const border = {
    default: resolveLightOrDarkColor(
      windowColors?.divider ?? colorModePairs.borderDefault
    ),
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
    usesEditorControls: appearance?.controlStyle === 'editor',
  };
};

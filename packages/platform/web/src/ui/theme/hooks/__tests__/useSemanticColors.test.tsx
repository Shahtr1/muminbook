import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import {
  WindowAppearanceContext,
  type WindowAppearance,
} from '../../WindowAppearanceContext';
import { useSemanticColors } from '../useSemanticColors';

const { colorMode } = vi.hoisted(() => ({ colorMode: vi.fn() }));
vi.mock('../../appearance/hooks/useColorMode', () => ({
  useColorMode: () => ({ colorMode: colorMode() }),
}));

function renderColors(appearance?: WindowAppearance) {
  return renderHook(useSemanticColors, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <WindowAppearanceContext.Provider value={appearance}>
        {children}
      </WindowAppearanceContext.Provider>
    ),
  });
}

it.each([
  ['light', 'gray.50', 'white'],
  ['dark', 'gray.900', 'gray.800'],
])(
  'uses the regular %s colors for a window without overrides',
  (mode, base, content) => {
    colorMode.mockReturnValue(mode);

    const page = renderColors();
    const window = renderColors({});

    expect(window.result.current.isWin).toBe(true);
    expect(page.result.current.isWin).toBe(false);
    expect(window.result.current.surface).toEqual(page.result.current.surface);
    expect(window.result.current.surface).toMatchObject({ base, content });
  }
);

it('applies only the registered app colors and can map them back to the page colors', () => {
  colorMode.mockReturnValue('dark');

  const { result } = renderColors({
    colors: { frame: { light: '#dfe8f4', dark: '#202b40' } },
  });

  expect(result.current.surface.base).toBe('#202b40');
  expect(result.current.surface.content).toBe('gray.800');
  expect(result.current.invertWin('#202b40')).toBe('gray.900');
  expect(result.current.invertWin('gray.900')).toBe('#202b40');
});

it.each(['light', 'dark'])(
  'uses the same neutral border for the default, subtle and light roles in %s mode',
  (mode) => {
    colorMode.mockReturnValue(mode);

    const page = renderColors().result.current;
    const neutral = `gutter.${mode}`;

    expect(page.border).toMatchObject({
      default: neutral,
      subtle: neutral,
      light: neutral,
    });
    expect(page.border.error).toMatch(/^red\./);
  }
);

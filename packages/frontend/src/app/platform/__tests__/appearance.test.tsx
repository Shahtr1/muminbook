import {
  AppearanceProvider,
  appearanceKey,
  useColorMode,
} from '@muminbook/web/ui/theme/ColorMode';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useAppearance } from '../appearance';

function AppearanceControls() {
  const { colorMode, toggleAppearance, followDevice } = useAppearance();
  const { preference } = useColorMode();
  return (
    <>
      <p>Theme: {colorMode}</p>
      <p>Preference: {preference}</p>
      <button onClick={toggleAppearance}>Toggle theme</button>
      <button onClick={followDevice}>Use device theme</button>
    </>
  );
}

afterEach(() => {
  window.localStorage.removeItem(appearanceKey);
  document.documentElement.classList.remove('dark', 'light');
  document.documentElement.style.removeProperty('color-scheme');
  vi.unstubAllGlobals();
});

it('follows the device until the user chooses a theme and resumes following it on request', async () => {
  const preference = new EventTarget();
  preference.matches = true;
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => preference)
  );
  const changeDeviceTheme = (matches) => {
    preference.matches = matches;
    act(() =>
      preference.dispatchEvent(Object.assign(new Event('change'), { matches }))
    );
  };

  render(
    <AppearanceProvider native>
      <AppearanceControls />
    </AppearanceProvider>
  );
  expect(await screen.findByText('Theme: dark')).toBeInTheDocument();
  expect(document.documentElement).toHaveClass('dark');
  expect(screen.getByText('Preference: system')).toBeInTheDocument();
  expect(window.localStorage.getItem(appearanceKey)).toBeNull();
  changeDeviceTheme(false);
  expect(screen.getByText('Theme: light')).toBeInTheDocument();
  expect(document.documentElement).toHaveClass('light');
  expect(document.documentElement.style.colorScheme).toBe('light');

  fireEvent.click(screen.getByRole('button', { name: 'Toggle theme' }));
  changeDeviceTheme(false);
  expect(screen.getByText('Theme: dark')).toBeInTheDocument();
  expect(window.localStorage.getItem(appearanceKey)).toBe('dark');
  expect(screen.getByText('Preference: dark')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Use device theme' }));
  expect(screen.getByText('Preference: system')).toBeInTheDocument();
  expect(screen.getByText('Theme: light')).toBeInTheDocument();
  changeDeviceTheme(true);
  expect(screen.getByText('Theme: dark')).toBeInTheDocument();
});

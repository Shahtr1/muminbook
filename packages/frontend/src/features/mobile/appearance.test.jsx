import { ChakraProvider } from '@chakra-ui/react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  appearanceKey,
  MobileAppearanceListener,
  mobileColorModeManager,
  useAppearance,
} from './appearance.js';

vi.mock('./platform.js', () => ({ isNativeApp: true }));

function AppearanceControls() {
  const { colorMode, toggleAppearance, followDevice } = useAppearance();
  return (
    <>
      <p>Theme: {colorMode}</p>
      <button onClick={toggleAppearance}>Toggle theme</button>
      <button onClick={followDevice}>Use device theme</button>
    </>
  );
}

afterEach(() => {
  window.localStorage.removeItem(appearanceKey);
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
    <ChakraProvider colorModeManager={mobileColorModeManager}>
      <MobileAppearanceListener />
      <AppearanceControls />
    </ChakraProvider>
  );
  expect(await screen.findByText('Theme: dark')).toBeInTheDocument();
  expect(window.localStorage.getItem(appearanceKey)).toBeNull();
  changeDeviceTheme(false);
  expect(screen.getByText('Theme: light')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Toggle theme' }));
  changeDeviceTheme(false);
  expect(screen.getByText('Theme: dark')).toBeInTheDocument();
  expect(window.localStorage.getItem(appearanceKey)).toBe('dark');

  fireEvent.click(screen.getByRole('button', { name: 'Use device theme' }));
  expect(screen.getByText('Theme: light')).toBeInTheDocument();
  changeDeviceTheme(true);
  expect(screen.getByText('Theme: dark')).toBeInTheDocument();
});

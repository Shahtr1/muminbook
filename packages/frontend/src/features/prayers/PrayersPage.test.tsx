import { DesignProvider } from '@muminbook/web/ui/theme/Provider';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prayers } from './prayers';
import { PrayersPage } from './PrayersPage';

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
  registerPlugin: () => ({
    getState: vi.fn(),
    saveSettings: vi.fn(),
    addListener: vi.fn().mockResolvedValue({ remove: vi.fn() }),
    stopPreview: vi.fn().mockResolvedValue(null),
    importSound: vi.fn(),
  }),
}));

const emptyState = {
  settings: {
    location: null,
    method: 'NORTH_AMERICA',
    hanafi: false,
    reminderModes: {},
    azanSound: 'adhan',
    fajrAzanSound: 'adhan-fajr',
    phoneSound: 'system-alarm',
  },
  sounds: [
    { id: 'adhan', label: 'Azan 1', group: 'azan' },
    { id: 'adhan-fajr', label: 'Malmö Mosque', group: 'fajr' },
    { id: 'system-alarm', label: 'Phone alarm', group: 'phone' },
  ],
  times: {},
  nextPrayer: null,
  notificationsAllowed: false,
  exactAlarmsAllowed: false,
  scheduleAvailable: false,
};

function openPrayers() {
  render(
    <DesignProvider>
      <MemoryRouter>
        <PrayersPage />
      </MemoryRouter>
    </DesignProvider>
  );
}

beforeEach(() => {
  Prayers.getState.mockReset();
  Prayers.saveSettings.mockReset();
  Prayers.importSound.mockReset();
});

describe('Android Prayers screen', { timeout: 15_000 }, () => {
  it('opens with only local state and can use a bundled city without server or location access', async () => {
    Prayers.getState.mockResolvedValue(emptyState);
    Prayers.saveSettings.mockImplementation(async ({ settings }) => ({
      ...emptyState,
      settings,
    }));
    openPrayers();
    fireEvent.click(
      await screen.findByRole('button', { name: 'Prayer settings' })
    );
    const city = await screen.findByRole('combobox', { name: 'Location' });
    fireEvent.change(city, { target: { value: 'Delhi' } });
    await waitFor(() => expect(city).toHaveValue('Delhi'));
    expect(Prayers.saveSettings).toHaveBeenCalledWith({
      settings: expect.objectContaining({
        location: expect.objectContaining({
          label: 'Delhi',
          zone: 'Asia/Kolkata',
        }),
      }),
    });
  });

  it('preserves preferences when the audio picker is cancelled', async () => {
    Prayers.getState.mockResolvedValue(emptyState);
    Prayers.importSound.mockResolvedValue({ cancelled: true });
    openPrayers();
    const button = await screen.findByRole('button', { name: 'Import sound' });
    fireEvent.click(button);
    await waitFor(() => expect(button).toBeEnabled());
    expect(Prayers.importSound).toHaveBeenCalledOnce();
    expect(Prayers.saveSettings).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('cycles one prayer without changing another prayer or either sound', async () => {
    const initial = {
      ...emptyState,
      settings: {
        ...emptyState.settings,
        location: { label: 'Delhi', zone: 'Asia/Kolkata' },
        reminderModes: { FAJR: 'AZAN', ISHA: 'PHONE' },
      },
    };
    Prayers.getState.mockResolvedValue(initial);
    Prayers.saveSettings.mockImplementation(async ({ settings }) => ({
      ...initial,
      settings,
    }));
    openPrayers();
    for (const label of ['Azan', 'Phone sound', 'Vibrate only', 'Off']) {
      fireEvent.click(
        await screen.findByRole('button', {
          name: (name) => name.startsWith(`Fajr reminder, ${label}.`),
        })
      );
    }
    await screen.findByRole('button', { name: /Fajr reminder, Azan/ });
    expect(Prayers.saveSettings.mock.lastCall[0].settings).toEqual(
      expect.objectContaining({
        reminderModes: { FAJR: 'AZAN', ISHA: 'PHONE' },
        azanSound: 'adhan',
        phoneSound: 'system-alarm',
      })
    );
  });

  it('selects the Azan, Fajr Azan, and phone tone independently', async () => {
    const initial = {
      ...emptyState,
      sounds: [
        ...emptyState.sounds,
        { id: 'other-azan', label: 'Another Azan', group: 'azan' },
        { id: 'custom-fajr', label: 'My Fajr recording', group: 'imported' },
        { id: 'system', label: 'Phone notification', group: 'phone' },
      ],
    };
    Prayers.getState.mockResolvedValue(initial);
    Prayers.saveSettings.mockImplementation(async ({ settings }) => ({
      ...initial,
      settings,
    }));
    openPrayers();
    fireEvent.click(await screen.findByRole('button', { name: 'Next sound' }));
    await screen.findByText('Another Azan');
    await screen.findByText('Malmö Mosque');
    fireEvent.click(screen.getByRole('button', { name: 'Next Fajr sound' }));
    await screen.findByText('My Fajr recording');
    fireEvent.click(
      screen.getByRole('button', { name: /reminder sound.*azan/i })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next sound' }));
    await screen.findByText('Phone notification');
    expect(screen.queryByRole('group', { name: 'Fajr Azan' })).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: /reminder sound.*phone sound/i })
    );
    await screen.findByText('Another Azan');
    expect(Prayers.saveSettings.mock.lastCall[0].settings).toEqual(
      expect.objectContaining({
        azanSound: 'other-azan',
        fajrAzanSound: 'custom-fajr',
        phoneSound: 'system',
      })
    );
  });
});

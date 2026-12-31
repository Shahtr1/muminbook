import { defaultProductLimits, configureProductLimits } from '@muminbook/core';
import API from '@muminbook/web/transport';
import { DesignProvider } from '@muminbook/web/ui/theme/DesignProvider';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AdminConfigPage } from '../AdminConfigPage';

vi.mock('@muminbook/web/transport', () => ({
  default: { get: vi.fn(), patch: vi.fn() },
}));

const get = vi.mocked(API.get);
const patch = vi.mocked(API.patch);
const saved = {
  limits: { ...defaultProductLimits, maxWindowTabs: 8 },
  revision: 2,
};

beforeEach(() => {
  get.mockReset();
  patch.mockReset();
});

afterEach(() => configureProductLimits(defaultProductLimits));

function renderConfig() {
  const client = new QueryClient();
  render(
    <DesignProvider>
      <QueryClientProvider client={client}>
        <AdminConfigPage />
      </QueryClientProvider>
    </DesignProvider>
  );
  return client;
}

it('resets the draft locally and sends the saved revision when submitting', async () => {
  get.mockResolvedValue(saved);
  const updated = { limits: defaultProductLimits, revision: 3 };
  patch.mockResolvedValue(updated);
  const client = renderConfig();
  const windows = await screen.findByRole('spinbutton', {
    name: /open windows/i,
  });
  expect(windows).toHaveValue(8);
  fireEvent.click(screen.getByRole('button', { name: 'Use defaults' }));
  expect(windows).toHaveValue(defaultProductLimits.maxWindowTabs);
  expect(patch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Save configuration' }));
  await screen.findByText(/configuration saved/i);
  expect(patch).toHaveBeenCalledExactlyOnceWith('/admin/config', {
    limits: defaultProductLimits,
    revision: 2,
  });
  expect(client.getQueryData(['admin', 'config'])).toEqual(updated);
});

it('reloads the winning revision after a conflict and keeps the prior draft until reload', async () => {
  get.mockResolvedValueOnce(saved).mockResolvedValueOnce({
    limits: { ...saved.limits, maxWindowTabs: 10 },
    revision: 3,
  });
  patch.mockRejectedValueOnce(new Error('Configuration changed'));
  renderConfig();
  const windows = await screen.findByRole('spinbutton', {
    name: /open windows/i,
  });
  fireEvent.change(windows, { target: { value: '' } });
  expect(windows).toHaveValue(null);
  fireEvent.change(windows, { target: { value: '9' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save configuration' }));

  expect(await screen.findByText('Configuration changed')).toBeVisible();
  expect(windows).toHaveValue(9);
  fireEvent.click(
    screen.getByRole('button', { name: 'Reload saved settings' })
  );
  expect(await screen.findByDisplayValue('10')).toBeVisible();
  expect(screen.queryByText('Configuration changed')).not.toBeInTheDocument();
});

it('allows retry after a load failure without exposing an editable form', async () => {
  get
    .mockRejectedValueOnce(new Error('Unavailable'))
    .mockResolvedValueOnce(saved);
  renderConfig();
  const retry = await screen.findByRole('button', { name: /retry|try again/i });
  expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
  fireEvent.click(retry);
  expect(
    await screen.findByRole('spinbutton', { name: /open windows/i })
  ).toHaveValue(8);
});

import { DesignProvider } from '@muminbook/web/ui/theme/Provider';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { SuhufRecitationRail } from '../SuhufRecitationRail';

const mocks = vi.hoisted(() => ({
  getReading: vi.fn(),
}));

vi.mock('@muminbook/web/reading/api/reading.service', () => ({
  getReading: mocks.getReading,
}));
vi.mock('../../../SuhufRecitationContext', () => ({
  useSuhufRecitationPlayer: () => ({ widget: 'player controls' }),
}));
vi.mock('../../../SuhufWorkspaceContext', () => ({
  useSuhufWorkspaceContext: () => ({ recitationAyah: 9 }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getReading.mockResolvedValue({
    data: [
      {
        uuid: 9,
        ayahNumber: 2,
        passage: { divisions: { surah: 2 } },
        content: { text: 'Selected Arabic ayah', script: 'indopak-nastaleeq' },
      },
    ],
  });
});

it('loads the saved ayah and scrolls its text beneath the rail widget', async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  function wrapper({ children }: { children: ReactNode }) {
    return createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(DesignProvider, null, children)
    );
  }

  render(<SuhufRecitationRail />, { wrapper });

  expect(await screen.findByText('Selected Arabic ayah')).toBeVisible();
  expect(screen.getByLabelText('Selected ayah 2:2')).toHaveAttribute(
    'data-suhuf-recitation-ayah'
  );
  expect(mocks.getReading).toHaveBeenCalledWith('indopak', {
    atUuid: 9,
    category: 'quran',
    context: 'true',
    limit: 1,
  });
});

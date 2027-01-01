import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  getQuranReadingPreferences,
  saveQuranReadingPreferences,
} from '../../services/suhuf.service';
import { useQuranReadingPreferences } from '../useQuranReadingPreferences';

vi.mock('../../services/suhuf.service', () => ({
  getQuranReadingPreferences: vi.fn(),
  saveQuranReadingPreferences: vi.fn(),
}));
vi.mock('../../workspace/hooks/useSuhufWorkspaceContext', () => ({
  useSuhufWorkspaceContext: () => ({ suhuf: { _id: 'study' } }),
}));
const preferencesKey = ['suhuf', 'study', 'quran-reading-preferences'];

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(
    ['quran-recitation-catalog'],
    [
      { id: '2', name: 'Abdul Basit' },
      { id: '7', name: 'Alafasy' },
    ]
  );
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getQuranReadingPreferences).mockResolvedValue({});
});

it('loads the recording set and retains workspace size defaults for the readers', async () => {
  const { client, wrapper } = setup();
  client.setQueryData(preferencesKey, {
    recordingSetId: '2',
    readingTextScale: { en: 110 },
    connectionTextScale: { ar: 90 },
  });
  const { result } = renderHook(useQuranReadingPreferences, { wrapper });
  await waitFor(() =>
    expect(result.current.recordingSet?.name).toBe('Abdul Basit')
  );
  expect(result.current.readingTextScale).toEqual({ en: 110 });
  expect(result.current.connectionTextScale).toEqual({ ar: 90 });
});

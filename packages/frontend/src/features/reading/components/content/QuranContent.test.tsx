import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import theme from '@/ui/theme';
import type { AyahContent } from '@/features/reading/types';
import { QuranContent } from './QuranContent';

vi.mock('@/features/suhuf/SuhufWorkspaceContext', () => ({
  useSuhufWorkspaceContext: () => ({
    surahs: [
      { _id: 'fatiha', name: 'Al-Fatiha' },
      { _id: 'baqarah', name: 'Al-Baqarah' },
    ],
  }),
}));

function verse(surahId: string, uuid: number, ayahNumber = 1): AyahContent {
  return {
    _id: String(uuid),
    uuid,
    surahId,
    surahStart: ayahNumber === 1,
    ayahNumber,
    content: { text: `Verse ${uuid}` },
  };
}

function renderVerses(data: AyahContent[]) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ChakraProvider theme={theme}>
        <QuranContent data={data} />
      </ChakraProvider>
    </QueryClientProvider>
  );
}

describe('QuranContent', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      media: query,
      matches: true,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  });

  afterEach(() => vi.unstubAllGlobals());

  it('renders one header and invocation at an ordinary surah opening', () => {
    renderVerses([verse('baqarah', 8), verse('baqarah', 9, 2)]);

    expect(screen.getAllByText('Al-Baqarah')).toHaveLength(1);
    expect(screen.getAllByText(/^بِّسْمِ/u)).toHaveLength(1);
    expect(screen.getByText('Verse 8')).toBeVisible();
    expect(screen.getByText('Verse 9')).toBeVisible();
    expect(screen.getByText('٢')).toBeVisible();
  });

  it('renders the opening ayah of Al-Fatiha without duplicating the invocation', () => {
    renderVerses([verse('fatiha', 1)]);

    expect(screen.getByText('Al-Fatiha')).toBeVisible();
    expect(screen.getByText('Verse 1')).toBeVisible();
    expect(screen.queryByText(/^بِّسْمِ/u)).toBeNull();
  });
});

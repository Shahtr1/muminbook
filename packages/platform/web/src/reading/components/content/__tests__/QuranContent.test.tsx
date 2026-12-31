import { DesignProvider } from '../../../../ui/theme/DesignProvider';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AyahContent } from '../../../types';
import { QuranContent } from '../QuranContent';

const surahs = [
  { _id: 'fatiha', name: 'Al-Fatiha' },
  { _id: 'baqarah', name: 'Al-Baqarah' },
  { _id: 'tawbah', name: 'At-Tawbah' },
];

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
      <DesignProvider>
        <QuranContent data={data} surahs={surahs} />
      </DesignProvider>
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

  it('renders At-Tawbah without inserting a Bismillah before its first ayah', () => {
    renderVerses([verse('tawbah', 1236), verse('tawbah', 1237, 2)]);
    expect(screen.getByText('At-Tawbah')).toBeVisible();
    expect(screen.getByText('Verse 1236')).toBeVisible();
    expect(screen.getByText('Verse 1237')).toBeVisible();
    expect(screen.queryByText(/^بِّسْمِ/u)).not.toBeInTheDocument();
  });

  it('selects a clicked ayah for recitation but ignores its marker', () => {
    const data = [
      {
        ...verse('baqarah', 8),
        content: { text: 'الٓمّٓ ۟', script: 'indopak-nastaleeq' as const },
        words: [
          { position: 1, text: 'الٓمّٓ', char_type_name: 'word' as const },
          { position: 2, text: '۟', char_type_name: 'end' as const },
        ],
      },
      verse('baqarah', 9, 2),
    ];
    const onAyahSelect = vi.fn();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <DesignProvider>
          <QuranContent
            data={data}
            surahs={surahs}
            interaction={{ onAyahSelect }}
          />
        </DesignProvider>
      </QueryClientProvider>
    );

    fireEvent.click(screen.getByText('الٓمّٓ'));
    expect(onAyahSelect).toHaveBeenCalledExactlyOnceWith(data[0]);

    fireEvent.click(screen.getByText('Verse 9'));
    expect(onAyahSelect).toHaveBeenLastCalledWith(data[1]);

    onAyahSelect.mockClear();
    fireEvent.click(screen.getByText('۟'));
    expect(onAyahSelect).not.toHaveBeenCalled();
  });

  it('keeps the source ayah marker and uses the IndoPak invocation at surah openings', () => {
    const word = 'الٓمّٓ';
    const marker = '۟';
    renderVerses([
      {
        ...verse('baqarah', 8),
        content: { text: `${word} ${marker}`, script: 'indopak-nastaleeq' },
        words: [
          { position: 1, text: word, char_type_name: 'word' },
          { position: 2, text: marker, char_type_name: 'end' },
        ],
      },
    ]);
    expect(screen.getByText(word)).toBeVisible();
    const markerText = screen.getByText(marker);
    expect(markerText.closest('[data-reading-ayah-marker]')).not.toBeNull();
    expect(screen.getByText('بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ')).toBeVisible();
    expect(screen.queryByText('١')).not.toBeInTheDocument();
  });
});

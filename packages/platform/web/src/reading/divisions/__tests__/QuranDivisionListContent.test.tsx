import { DesignProvider } from '../../../ui/theme/DesignProvider';
import { QuranDivisionType } from '@muminbook/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { QuranDivisionListContent } from '../QuranDivisionListContent';

it('reports a Quran division selection without a Suhuf provider', async () => {
  const onSelect = vi.fn();

  render(
    <QueryClientProvider client={new QueryClient()}>
      <DesignProvider>
        <QuranDivisionListContent
          divisions={{
            surah: [
              { uuid: 2, totalAyat: 286, transliteration: 'Al-Baqara' },
              { uuid: 6, totalAyat: 165, transliteration: 'Al-An’aam' },
            ],
            juz: [],
            hizb: [],
            manzil: [],
            ruku: [],
          }}
          selection={{
            divisionType: QuranDivisionType.Surah,
            divisionNumber: 1,
          }}
          onSelect={onSelect}
        />
      </DesignProvider>
    </QueryClientProvider>
  );

  await act(async () => {
    fireEvent.change(screen.getByPlaceholderText('Search surahs'), {
      target: { value: 'Anaam' },
    });
  });
  expect(screen.queryByText('2. Al-Baqara')).not.toBeInTheDocument();
  await act(async () => {
    fireEvent.click(screen.getByText('6. Al-An’aam'));
  });
  expect(onSelect).toHaveBeenCalledWith({
    divisionType: QuranDivisionType.Surah,
    divisionNumber: 6,
  });
});

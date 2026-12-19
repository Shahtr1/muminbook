import { DesignProvider } from '../../ui/theme/Provider';
import { QuranDivisionType } from '@muminbook/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { QuranDivisionListContent } from './QuranDivisionListContent';

it('reports a Quran division selection without a Suhuf provider', async () => {
  const onSelect = vi.fn();

  render(
    <QueryClientProvider client={new QueryClient()}>
      <DesignProvider>
        <QuranDivisionListContent
          divisions={{
            surah: [{ uuid: 2, totalAyat: 286, transliteration: 'Al-Baqara' }],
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
    fireEvent.click(screen.getByText('2. Al-Baqara'));
  });
  expect(onSelect).toHaveBeenCalledWith({
    divisionType: QuranDivisionType.Surah,
    divisionNumber: 2,
  });
});

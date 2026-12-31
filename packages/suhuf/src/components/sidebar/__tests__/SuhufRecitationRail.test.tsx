import { DesignProvider } from '@muminbook/web/ui/theme/DesignProvider';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { SuhufRecitationRail } from '../SuhufRecitationRail';

vi.mock('../../../recitation/SuhufRecitationContext', () => ({
  useSuhufRecitationPlayer: () => ({ widget: 'player controls' }),
}));

it('renders the player controls without loading ayah text', () => {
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

  expect(screen.getByText('player controls')).toBeVisible();
  expect(screen.queryByText('Selected Arabic ayah')).not.toBeInTheDocument();
});

import { DesignProvider } from '@muminbook/web/ui/theme/DesignProvider';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import LocalQueryDevtools from '../LocalQueryDevtools';

describe('LocalQueryDevtools', () => {
  it.each([{ ctrlKey: true }, { metaKey: true }])(
    'renders only when opened by a shortcut with %j',
    (modifier) => {
      render(
        <DesignProvider>
          <LocalQueryDevtools />
        </DesignProvider>
      );
      expect(
        screen.queryByRole('region', { name: 'TanStack Query Devtools' })
      ).not.toBeInTheDocument();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();

      const shortcut = { code: 'Period', shiftKey: true, ...modifier };
      fireEvent.keyDown(window, shortcut);
      const panel = screen.getByRole('region', {
        name: 'TanStack Query Devtools',
      });
      expect(panel).toBeVisible();

      fireEvent.keyDown(window, { ...shortcut, repeat: true });
      expect(panel).toBeVisible();

      fireEvent.keyDown(window, { code: 'KeyQ', altKey: true, ...modifier });
      expect(panel).not.toBeInTheDocument();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    }
  );
});

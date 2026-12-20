import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ResponsiveActionBar } from '../ResponsiveActionBar';
import { AppearanceProvider } from '../theme/ColorMode';

vi.mock('../hooks/useParentWidth', () => ({
  useParentWidth: () => [null, 34],
}));

afterEach(cleanup);

it.each([false, true])(
  'dismisses when an action focuses the editor (overflow: %s)',
  async (overflow) => {
    const onSelect = vi.fn(() => {
      screen.getByRole('textbox', { name: 'Editor' }).focus();
    });
    render(
      <ChakraProvider value={defaultSystem}>
        <AppearanceProvider>
          <ResponsiveActionBar
            label="Editor tools"
            overflowLabel="More tools"
            maxVisible={overflow ? 0 : 1}
            actions={[
              {
                id: 'alignment',
                label: 'Alignment',
                icon: <span />,
                actions: [
                  {
                    id: 'rtl',
                    label: 'Right to left',
                    icon: <span />,
                    onSelect,
                  },
                ],
              },
            ]}
          />
          <input aria-label="Editor" />
        </AppearanceProvider>
      </ChakraProvider>
    );
    const trigger = screen.getByRole('button', {
      name: overflow ? 'More tools' : 'Alignment',
    });
    fireEvent.click(trigger);
    const dialog = await screen.findByRole('dialog', {
      name: overflow ? 'More tools' : 'Alignment',
    });
    expect(dialog).toHaveAttribute('data-state', 'open');
    if (overflow)
      fireEvent.click(await screen.findByRole('button', { name: 'Alignment' }));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Right to left' })
    );
    expect(onSelect).toHaveBeenCalledOnce();
    // jsdom does not finish CSS exit animations, so presence can retain the
    // closed content. Verify dismissal rather than animation-driven removal.
    await waitFor(() => {
      expect(dialog).toHaveAttribute('data-state', 'closed');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
  }
);

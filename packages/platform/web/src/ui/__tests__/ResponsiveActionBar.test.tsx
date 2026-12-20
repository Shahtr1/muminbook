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
    fireEvent.click(
      screen.getByRole('button', {
        name: overflow ? 'More tools' : 'Alignment',
      })
    );
    if (overflow)
      fireEvent.click(await screen.findByRole('button', { name: 'Alignment' }));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Right to left' })
    );
    expect(onSelect).toHaveBeenCalledOnce();
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    );
  }
);

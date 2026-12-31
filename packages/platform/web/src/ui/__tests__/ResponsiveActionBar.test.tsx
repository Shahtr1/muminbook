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
import { AppearanceProvider } from '../theme/appearance/AppearanceProvider';

vi.mock('../hooks/useParentWidth', () => ({
  useParentWidth: () => [null, 34],
}));

afterEach(cleanup);

it.each([
  { overflow: false, showGroupChevrons: false },
  { overflow: true, showGroupChevrons: false },
  { overflow: false, showGroupChevrons: true },
  { overflow: true, showGroupChevrons: true },
])(
  'dismisses when an action focuses the editor ($overflow, $showGroupChevrons)',
  async ({ overflow, showGroupChevrons }) => {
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
            appearance={
              showGroupChevrons ? { showGroupChevrons: true } : undefined
            }
            actions={[
              {
                id: 'alignment',
                label: 'Alignment',
                icon: <span />,
                actions: [
                  {
                    id: 'direction',
                    label: 'Direction',
                    icon: <span />,
                    actions: [
                      {
                        id: 'rtl',
                        label: 'Right to left',
                        icon: <span />,
                        pressed: true,
                        onSelect,
                      },
                    ],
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
    expect(trigger.querySelector('[data-action-group-chevron]') !== null).toBe(
      !overflow && showGroupChevrons
    );
    fireEvent.click(trigger);
    const dialog = await screen.findByRole('dialog', {
      name: overflow ? 'More tools' : 'Alignment',
    });
    expect(dialog).toHaveAttribute('data-state', 'open');
    if (overflow)
      fireEvent.click(await screen.findByRole('button', { name: 'Alignment' }));
    const direction = await screen.findByRole('button', { name: 'Direction' });
    const chevron = direction.querySelector('[data-action-group-chevron]');
    expect(direction).toHaveAttribute('aria-expanded', 'false');
    if (showGroupChevrons)
      expect(chevron).toHaveAttribute('data-state', 'closed');
    else expect(chevron).toBeNull();
    fireEvent.click(direction);
    await waitFor(() => {
      expect(direction).toHaveAttribute('aria-expanded', 'true');
      if (showGroupChevrons)
        expect(chevron).toHaveAttribute('data-state', 'open');
    });
    const command = await screen.findByRole('button', {
      name: 'Right to left',
    });
    expect(command).toHaveAttribute('aria-pressed', 'true');
    expect(command.querySelector('[data-action-checked]')).toBeVisible();
    fireEvent.click(command);
    expect(onSelect).toHaveBeenCalledOnce();
    // jsdom does not finish CSS exit animations, so presence can retain the
    // closed content. Verify dismissal rather than animation-driven removal.
    await waitFor(() => {
      expect(dialog).toHaveAttribute('data-state', 'closed');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
  }
);

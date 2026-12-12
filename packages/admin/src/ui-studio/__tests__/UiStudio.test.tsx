import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { AppearanceProvider } from '@muminbook/web/ui/theme/ColorMode';
import { ModalProvider } from '@muminbook/web/ui/modals/ModalProvider';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { UiStudio, type StudioContributions } from '../UiStudio';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => toast,
}));
vi.mock('@muminbook/web/ui/toast/toast', () => ({ useToast: () => vi.fn() }));

const writeText = vi.fn();
const contributions: StudioContributions = {
  tokens: [
    {
      section: 'colors',
      category: 'colors',
      name: 'registered.fill',
      prop: 'registered.fill',
      group: 'Registered palette',
      value: '#eeeeee',
      conditions: { _dark: '#111111' },
    },
  ],
  icons: [
    {
      name: 'Registered mark',
      useOriginalColors: true,
      app: ({ dimensions }) => <svg width={dimensions} />,
    },
    {
      name: 'Registered control',
      searchTerms: 'independent appearance',
      app: ({ dimensions, activeColor }) => (
        <svg width={dimensions} fill={activeColor} />
      ),
    },
  ],
  specimens: [
    {
      category: 'layout',
      name: 'Registered controls',
      description: 'A contributed example with sample data.',
      variants: 'Preview',
      usage: '<Sample />',
      Preview: () => <button type="button">Sample action</button>,
    },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  window.localStorage.clear();
});

afterEach(cleanup);

function renderStudio(dark = false) {
  if (dark) window.localStorage.setItem('chakra-ui-color-mode', 'dark');
  return render(
    <ChakraProvider value={defaultSystem}>
      <AppearanceProvider>
        <MemoryRouter>
          <ModalProvider>
            <UiStudio contributions={contributions} />
          </ModalProvider>
        </MemoryRouter>
      </AppearanceProvider>
    </ChakraProvider>
  );
}

const search = (value: string) => {
  fireEvent.change(screen.getByPlaceholderText('Search the studio'), {
    target: { value },
  });
};

it('finds registered specimens, tokens, and icons across categories and clears search on navigation', async () => {
  renderStudio();
  search(' registered ');
  expect(
    await screen.findByRole('button', { name: 'Sample action' })
  ).toBeVisible();
  expect(screen.getByText('Registered mark')).toBeVisible();
  expect(screen.getByText('Registered control')).toBeVisible();
  expect(screen.getByText('registered.fill')).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent(/4 results/);

  search('independent appearance');
  expect(await screen.findByText('Registered control')).toBeVisible();
  expect(screen.queryByText('Registered mark')).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole('combobox', { name: 'Icon color' }), {
    target: { value: 'brand' },
  });
  fireEvent.change(screen.getByRole('combobox', { name: 'Icon color' }), {
    target: { value: 'muted' },
  });
  fireEvent.change(screen.getByRole('combobox', { name: 'Icon size' }), {
    target: { value: '32' },
  });
  expect(
    screen
      .getByText('Registered control')
      .closest('figure')
      ?.querySelector('svg')
  ).toHaveAttribute('width', '32px');

  search('no such contribution');
  expect(
    await screen.findByText(/try a component, icon or token name/i)
  ).toBeVisible();
  fireEvent.click(screen.getByRole('tab', { name: 'Components' }));
  expect(screen.getByPlaceholderText('Search the studio')).toHaveValue('');
}, 15_000);

it('copies the current themed token and reports a denied clipboard write', async () => {
  renderStudio(true);
  search('registered.fill');
  const copy = await screen.findByRole('button', {
    name: 'Copy dark registered.fill',
  });
  fireEvent.click(copy);
  await waitFor(() => expect(writeText).toHaveBeenCalledWith('#111111'));
  await waitFor(() => expect(toast.success).toHaveBeenCalled());
  writeText.mockRejectedValueOnce(new Error('Clipboard denied'));
  fireEvent.click(copy);
  await waitFor(() =>
    expect(toast.error).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringMatching(/clipboard unavailable/i),
      })
    )
  );
});

it('switches built-in sections and exercises loading and recovery samples', async () => {
  renderStudio();
  fireEvent.click(screen.getByRole('tab', { name: 'Feedback' }));
  fireEvent.click(
    await screen.findByRole('button', { name: 'Finish sample loading' })
  );
  expect(screen.getByRole('progressbar')).toHaveAttribute(
    'aria-valuenow',
    '75'
  );
  fireEvent.click(screen.getByRole('button', { name: 'Reload sample' }));
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Show error state' }));
  expect(screen.getByText(/something went wrong/i)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Show empty state' }));
  expect(screen.getByText('No study notes found')).toBeVisible();
  fireEvent.click(screen.getByRole('tab', { name: 'Forms' }));
  expect(
    await screen.findByRole('heading', { name: /Input, PasswordInput/ })
  ).toBeVisible();
  fireEvent.click(screen.getByRole('tab', { name: 'Layout' }));
  expect(
    await screen.findByRole('button', { name: 'Sample action' })
  ).toBeVisible();
});

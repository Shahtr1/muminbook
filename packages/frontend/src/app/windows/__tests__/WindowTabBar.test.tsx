import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { AppearanceProvider } from '@muminbook/web/ui/theme/ColorMode';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { WindowTabBar } from '../WindowTabBar';
import type { WindowTab } from '../types';

const scrollIntoView = vi.fn();
const rename = vi.fn();
const onClose = vi.fn();
const onOpen = vi.fn();
const identity = { name: 'Sample app', icon: () => null };
const tabs: WindowTab[] = [
  {
    id: 'first',
    title: 'First window',
    path: '/one',
    identity,
    rename,
    delete: vi.fn(),
  },
  {
    id: 'second',
    title: '',
    path: '/two',
    identity,
    rename: vi.fn(),
    delete: vi.fn(),
  },
];

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
    configurable: true,
    value: scrollIntoView,
  });
  vi.clearAllMocks();
});
afterEach(cleanup);

function renderBar({ empty = false, optionalActions = false } = {}) {
  return render(
    <ChakraProvider value={defaultSystem}>
      <AppearanceProvider>
        <WindowTabBar
          tabs={empty ? [] : tabs}
          activeWindowId="first"
          onOpen={onOpen}
          onClose={onClose}
          tabAppearance={
            optionalActions
              ? {
                  showDeleteOnActiveTab: true,
                  actions: {
                    rename: {
                      label: 'Rename study window',
                      tooltip: 'Change title',
                      iconSize: 14,
                    },
                  },
                }
              : undefined
          }
        />
      </AppearanceProvider>
    </ChakraProvider>
  );
}

it('opens windows by identity, marks the active tab, and keeps empty bars out of navigation', () => {
  const { unmount } = renderBar();
  const bar = screen.getByRole('navigation', { name: 'Open windows' });
  expect(
    within(bar).getByRole('button', { name: 'First window' })
  ).toHaveAttribute('aria-current', 'page');
  expect(scrollIntoView).toHaveBeenCalledWith({
    block: 'nearest',
    inline: 'nearest',
  });
  fireEvent.click(within(bar).getByRole('button', { name: 'Sample app' }));
  expect(onOpen).toHaveBeenCalledWith(tabs[1]);
  unmount();
  renderBar({ empty: true });
  expect(
    screen.queryByRole('navigation', { name: 'Open windows' })
  ).not.toBeInTheDocument();
});

it('saves a trimmed title through the owner and supports cancelling or leaving the field', () => {
  renderBar({ optionalActions: true });
  const renameButton = () =>
    screen.getAllByRole('button', { name: 'Rename study window' })[0];
  const editor = () => screen.getByRole('textbox', { name: 'Window title' });
  fireEvent.click(renameButton());
  fireEvent.change(editor(), { target: { value: '  New title  ' } });
  fireEvent.mouseDown(screen.getByRole('button', { name: 'Confirm rename' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm rename' }));
  expect(rename).toHaveBeenCalledExactlyOnceWith('New title');

  fireEvent.click(renameButton());
  fireEvent.change(editor(), { target: { value: '   ' } });
  fireEvent.keyDown(editor(), { key: 'Enter' });
  expect(rename).toHaveBeenCalledTimes(1);

  fireEvent.click(renameButton());
  fireEvent.keyDown(editor(), { key: 'Escape' });
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  fireEvent.click(renameButton());
  fireEvent.click(screen.getByRole('button', { name: 'Cancel rename' }));
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  fireEvent.click(renameButton());
  fireEvent.blur(editor(), { relatedTarget: document.body });
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
});

it('asks for confirmation before deleting a window and passes its id to the host', async () => {
  renderBar();
  const remove = () => screen.findByRole('button', { name: 'Delete window' });
  fireEvent.click(await remove());
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: 'No' }));
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.click(await remove());
  fireEvent.click(
    within(await screen.findByRole('dialog')).getByRole('button', {
      name: 'Yes',
    })
  );
  expect(onClose).toHaveBeenCalledExactlyOnceWith('second');
});

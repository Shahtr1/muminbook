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
import type { WindowTab, WindowTabPlaybackSource } from '../types';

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

function renderBar({
  empty = false,
  optionalActions = false,
  windows = tabs,
} = {}) {
  return render(
    <ChakraProvider value={defaultSystem}>
      <AppearanceProvider>
        <WindowTabBar
          tabs={empty ? [] : windows}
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

it('passes the requested window close to the host', async () => {
  renderBar();
  fireEvent.click(await screen.findByRole('button', { name: 'Delete window' }));
  expect(onClose).toHaveBeenCalledExactlyOnceWith('second');
});

it('routes playback controls to the background tab without opening its window', async () => {
  const pause = vi.fn();
  const Source: WindowTabPlaybackSource = ({ sessionId, children }) =>
    children({
      status: 'playing',
      title: sessionId,
      toggle: pause,
    });
  renderBar({
    windows: [
      tabs[0],
      {
        ...tabs[1],
        audioPlaying: true,
        audio: { Source, sessionId: 'Al-Fatihah' },
      },
    ],
  });
  const trigger = screen.getByRole('button', {
    name: 'Playback controls for Sample app',
  });
  fireEvent.click(trigger);
  const dialog = await screen.findByRole('dialog', { name: 'Al-Fatihah' });
  fireEvent.click(within(dialog).getByLabelText('Pause'));
  expect(pause).toHaveBeenCalledOnce();
  expect(onOpen).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'First window' })).toHaveAttribute(
    'aria-current',
    'page'
  );
});

import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { QuranDivisionType } from '@muminbook/core';
import { AppearanceProvider } from '@muminbook/web/ui/theme/ColorMode';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MuminbookSearch } from '../MuminbookSearch';

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  open: vi.fn(),
  account: { id: 'reader' as string | undefined },
}));

vi.mock('@muminbook/web/transport', () => ({ default: { get: mocks.get } }));
vi.mock('@/features/auth/useAuth', () => ({
  default: () => ({
    user: mocks.account.id ? { _id: mocks.account.id } : undefined,
  }),
}));
vi.mock('../../window-apps/suhuf/hooks/useOpenLibrarySource', () => ({
  useOpenLibrarySource: () => mocks.open,
}));

const folder = {
  _id: 'folder',
  type: 'folder',
  name: 'Notes & study',
  path: 'my-files/Notes & study',
};
const file = {
  _id: 'file',
  type: 'file',
  name: 'Study plan',
  path: 'my-files/Notes & study/Study plan',
};
const catalog: Record<string, unknown> = {
  '/books': [
    {
      uuid: 'sahih',
      label: 'Study translation',
      author: 'Saheeh International',
    },
    {
      uuid: 'unavailable',
      label: 'Study commentary',
      readingStatus: 'unavailable',
    },
  ],
  '/books/surahs': [{ uuid: 6, transliteration: 'Al-An’aam', name: 'الأنعام' }],
  '/books/juz': [{ uuid: 30, transliteration: 'Amma' }],
  '/books/quran-recitations': [{ id: '7', name: 'Mishary Rashid Alafasy' }],
};

function Location() {
  const { pathname, search } = useLocation();
  return <output aria-label="Location">{pathname + search}</output>;
}

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const view = () => (
    <ChakraProvider value={defaultSystem}>
      <AppearanceProvider>
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <MuminbookSearch />
            <Location />
          </MemoryRouter>
        </QueryClientProvider>
      </AppearanceProvider>
    </ChakraProvider>
  );
  const rendered = render(view());
  return { rerender: () => rendered.rerender(view()) };
}

function search(query: string) {
  const input = screen.getByPlaceholderText('Search Muminbook');
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: query } });
  fireEvent.keyDown(input, { key: 'Enter' });
  return input;
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.account.id = 'reader';
  mocks.get.mockImplementation(async (path: string) => {
    if (path.startsWith('/resources/search?'))
      return { matches: [], hasMore: false };
    if (Object.hasOwn(catalog, path)) return catalog[path];
    throw new Error(`Unexpected search request ${path}`);
  });
});
afterEach(cleanup);

it.each([
  ['Anaam', /Al-An’aam/, 'Al-An’aam', QuranDivisionType.Surah, 6],
  ['Juz ۳۰', /Juz 30/, 'Juz 30', QuranDivisionType.Juz, 30],
] as const)(
  'opens the exact Quran division for %s and clears the search',
  async (query, name, title, divisionType, divisionNumber) => {
    setup();
    const input = search(query);
    fireEvent.click(await screen.findByRole('button', { name }));
    expect(mocks.open).toHaveBeenCalledExactlyOnceWith(
      'book',
      'indopak',
      title,
      undefined,
      { divisionType, divisionNumber }
    );
    expect(input).toHaveValue('');
    expect(
      screen.queryByRole('region', { name: 'Muminbook search results' })
    ).not.toBeInTheDocument();
  }
);

it('opens the selected reciter without starting playback in the header', async () => {
  setup();
  search('العفاسي');
  fireEvent.click(
    await screen.findByRole('button', { name: 'Mishary Rashid Alafasy' })
  );
  expect(screen.getByLabelText('Location')).toHaveTextContent(
    '/sada?reciter=7'
  );
  expect(mocks.open).not.toHaveBeenCalled();
});

it('opens a book in Suhuf and sends unavailable titles to the Library', async () => {
  setup();
  search('Study');
  fireEvent.click(
    await screen.findByRole('button', { name: /Study translation/ })
  );
  expect(mocks.open).toHaveBeenCalledExactlyOnceWith(
    'book',
    'sahih',
    'Study translation'
  );
  search('Study');
  fireEvent.click(
    await screen.findByRole('button', { name: 'Study commentary' })
  );
  expect(screen.getByLabelText('Location')).toHaveTextContent(
    '/library/books?q=Study+commentary'
  );
});

it('keeps catalog results usable when file search fails, then opens recovered files and folders', async () => {
  const resources = vi
    .fn()
    .mockRejectedValueOnce(new Error('File search unavailable'))
    .mockResolvedValue({ matches: [folder, file], hasMore: false });
  const getCatalog = mocks.get.getMockImplementation()!;
  mocks.get.mockImplementation((path: string) =>
    path.startsWith('/resources/search?') ? resources() : getCatalog(path)
  );
  setup();
  search('Study');
  const retry = await screen.findByRole('button', {
    name: 'Retry unavailable results',
  });
  expect(
    await screen.findByRole('button', { name: /Study translation/ })
  ).toBeVisible();
  fireEvent.click(retry);
  const files = await screen.findByRole('group', { name: 'My Files' });
  fireEvent.click(within(files).getByRole('button', { name: /^Study plan/ }));
  expect(mocks.open).toHaveBeenCalledExactlyOnceWith(
    'file',
    'file',
    'Study plan'
  );
  search('Study');
  fireEvent.click(
    await screen.findByRole('button', { name: /^Notes & study/ })
  );
  expect(screen.getByLabelText('Location')).toHaveTextContent(
    '/library/my-files/Notes%20%26%20study'
  );
});

it('hides cached private results when the account changes or signs out', async () => {
  const getCatalog = mocks.get.getMockImplementation()!;
  const resources = vi
    .fn()
    .mockResolvedValueOnce({ matches: [file], hasMore: false })
    .mockResolvedValue({ matches: [], hasMore: false });
  mocks.get.mockImplementation((path: string) =>
    path.startsWith('/resources/search?') ? resources() : getCatalog(path)
  );
  const { rerender } = setup();
  search('private');
  expect(
    await screen.findByRole('button', { name: /^Study plan/ })
  ).toBeVisible();
  mocks.account.id = 'other-reader';
  rerender();
  expect(
    screen.queryByRole('button', { name: /^Study plan/ })
  ).not.toBeInTheDocument();
  expect(await screen.findByText('No results.')).toBeVisible();
  expect(resources).toHaveBeenCalledTimes(2);
  mocks.account.id = undefined;
  rerender();
  search('other private');
  await waitFor(() => expect(screen.getByText('No results.')).toBeVisible());
  expect(resources).toHaveBeenCalledTimes(2);
});

it('removes results for the previous term as soon as the input changes', async () => {
  setup();
  const input = search('Anaam');
  expect(
    await screen.findByRole('button', { name: /Al-An’aam/ })
  ).toBeVisible();
  fireEvent.change(input, { target: { value: 'Amma' } });
  expect(
    screen.queryByRole('button', { name: /Al-An’aam/ })
  ).not.toBeInTheDocument();
  expect(await screen.findByRole('button', { name: /Juz 30/ })).toBeVisible();
});

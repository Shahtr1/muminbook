import { DesignProvider } from '@muminbook/web/ui/theme/DesignProvider';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SadaNowPlayingAyat } from '../components/SadaNowPlayingAyat';
import { useSadaNowPlayingAyah } from '../playback/hooks/useSadaNowPlayingAyah';

vi.mock('../playback/hooks/useSadaNowPlayingAyah', () => ({
  useSadaNowPlayingAyah: vi.fn(),
}));
const retry = vi.fn();
const passages = [
  {
    number: 1,
    arabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    translation: 'Complete translation of the first ayah',
  },
  {
    number: 2,
    arabic: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    translation: 'Complete translation of the second ayah',
  },
];
const idle = {
  current: undefined,
  passages: undefined,
  loading: false,
  unavailable: false,
  retry: undefined,
};
const view = () => (
  <DesignProvider>
    <SadaNowPlayingAyat recordingSetId="7" surah={1} />
  </DesignProvider>
);

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    matches: query === '(prefers-reduced-motion: reduce)',
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { ready: Promise.resolve() },
  });
});
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(document, 'fonts');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('renders a complete ayah after retrying a failed text request and advances to the next complete ayah', () => {
  vi.mocked(useSadaNowPlayingAyah).mockReturnValue({ ...idle, loading: true });
  const { rerender } = render(view());
  expect(
    screen.getByRole('status', { name: 'Loading recitation text' })
  ).toBeVisible();
  vi.mocked(useSadaNowPlayingAyah).mockReturnValue({ ...idle, retry });
  rerender(view());
  fireEvent.click(screen.getByRole('button', { name: /retry/i }));
  expect(retry).toHaveBeenCalledOnce();
  vi.mocked(useSadaNowPlayingAyah).mockReturnValue({
    ...idle,
    current: 1,
    passages,
  });
  rerender(view());
  const first = within(screen.getByRole('region', { name: 'Surah 1, ayah 1' }));
  expect(first.getByText(passages[0].arabic)).toBeVisible();
  expect(first.getByText(passages[0].translation)).toBeVisible();
  vi.mocked(useSadaNowPlayingAyah).mockReturnValue({
    ...idle,
    current: 2,
    passages,
  });
  rerender(view());
  const second = within(
    screen.getByRole('region', { name: 'Surah 1, ayah 2' })
  );
  expect(second.getByText(passages[1].arabic)).toBeVisible();
  expect(second.getByText(passages[1].translation)).toBeVisible();
});

it('distinguishes a recording with no synchronized text from a gap between ayat', () => {
  vi.mocked(useSadaNowPlayingAyah).mockReturnValue({
    ...idle,
    unavailable: true,
  });
  const { rerender } = render(view());
  expect(
    screen.getByText(/Synchronized ayah text is unavailable/)
  ).toBeVisible();
  vi.mocked(useSadaNowPlayingAyah).mockReturnValue({ ...idle, passages });
  rerender(view());
  expect(screen.getByText('Waiting for the recited ayah.')).toBeVisible();
  expect(
    screen.queryByRole('region', { name: 'Recitation text' })
  ).not.toBeInTheDocument();
});

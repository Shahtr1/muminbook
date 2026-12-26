import { DesignProvider } from '@muminbook/web/ui/theme/Provider';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  SadaDownloadLibrary,
  SadaDownloadSettings,
} from '../components/SadaDownloads';
import type { SadaDownloads } from '../downloads';
import { SadaPlaybackProvider } from '../SadaPlaybackProvider';

function showDownloads(setMobileData?: SadaDownloads['setMobileData']) {
  const downloads: SadaDownloads = {
    entries: [],
    pending: false,
    failed: false,
    retry: vi.fn(),
    progress: () => ({ ready: false, downloading: false, fraction: 0 }),
    mobileData: false,
    setMobileData,
    remove: vi.fn(),
  };
  render(
    <DesignProvider>
      <SadaPlaybackProvider preview>
        <SadaDownloadSettings downloads={downloads} />
        <SadaDownloadLibrary downloads={downloads} />
      </SadaPlaybackProvider>
    </DesignProvider>
  );
}

it('offers the mobile data preference inside Download settings', async () => {
  const update = vi.fn();
  showDownloads(update);
  const name = 'Allow new downloads on mobile data';
  expect(screen.queryByRole('checkbox', { name })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Download settings' }));
  fireEvent.click(await screen.findByRole('checkbox', { name }));
  expect(update).toHaveBeenCalledWith(true);
});

it('omits the gear when the download preference cannot be changed', () => {
  showDownloads();
  expect(
    screen.queryByRole('button', { name: 'Download settings' })
  ).not.toBeInTheDocument();
});

it('uses the usual browse categories without a Downloads tab', () => {
  showDownloads();
  expect(
    screen.queryByRole('button', { name: 'Downloads', exact: true })
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Surahs', exact: true })
  ).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Reciters' }));
  expect(screen.getByText('No downloaded reciters yet.')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Playlists' }));
  expect(screen.getByText('No downloaded playlists yet.')).toBeVisible();
});

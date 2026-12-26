import { DesignProvider } from '@muminbook/web/ui/theme/Provider';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  DownloadAction,
  SadaDownloadLibrary,
  SadaDownloadSettings,
} from '../components/SadaDownloads';
import { SadaTrackRow } from '../components/SadaTrackRow';
import type { SadaDownloads } from '../downloads';
import { SadaPlaybackProvider } from '../SadaPlaybackProvider';
import { quranChapters } from '../quranChapters';

function showDownloads(
  setMobileData?: SadaDownloads['setMobileData'],
  entries: SadaDownloads['entries'] = []
) {
  const saved = new Set(
    entries.flatMap(({ ready }) => ready.map(({ id }) => id))
  );
  const downloads: SadaDownloads = {
    entries,
    pending: false,
    failed: false,
    retry: vi.fn(),
    progress: ({ tracks }) => ({
      ready: tracks.length > 0 && tracks.every(({ id }) => saved.has(id)),
      downloading: false,
      fraction: 0,
    }),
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

const chapters = quranChapters.map(([surah, title, arabic]) => ({
  id: `7:${surah}`,
  surah,
  title,
  arabic,
  reciter: 'Alafasy',
  recordingSetId: '7',
  duration: 0,
}));

it('offers a separate cancel action during a download', () => {
  const group = { id: 'reciter:7', title: 'Alafasy', tracks: chapters };
  const cancel = vi.fn();
  render(
    <DesignProvider>
      <DownloadAction
        group={group}
        downloads={{
          entries: [],
          pending: false,
          failed: false,
          retry: vi.fn(),
          progress: () => ({ ready: false, downloading: true, fraction: 0.5 }),
          mobileData: false,
          save: vi.fn(),
          remove: vi.fn(),
          cancel,
        }}
      />
    </DesignProvider>
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Cancel download for Alafasy' })
  );
  expect(cancel).toHaveBeenCalledWith(group);
});

it('puts the full reciter name and the duration in the same metadata line', () => {
  const track = {
    ...chapters[0],
    reciter: 'Abdul Basit Abdul Samad · Murattal · Hafs',
    duration: 41,
  };
  render(
    <DesignProvider>
      <SadaTrackRow track={track} onSelect={vi.fn()} />
    </DesignProvider>
  );
  const name = screen.getByText(track.reciter);
  expect(name.parentElement).toBe(screen.getByText('0:41').parentElement);
});

it.each([false, true])(
  'opens a saved reciter and marks the complete edition only when every surah is saved (%s)',
  (complete) => {
    showDownloads(undefined, [
      {
        id: 'reciter:7',
        title: 'Alafasy',
        tracks: chapters,
        ready: complete ? chapters : chapters.slice(0, 1),
      },
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Reciters' }));
    expect(
      screen.queryByRole('img', { name: 'Alafasy downloaded' }) !== null
    ).toBe(complete);
    expect(
      screen.queryByRole('img', { name: 'Al-Fatihah downloaded' })
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Alafasy/ }));
    expect(
      screen.getByRole('img', { name: 'Al-Fatihah downloaded' })
    ).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Back to reciters' }));
    expect(screen.getByRole('button', { name: /^Alafasy/ })).toBeVisible();
  }
);

it('opens a playlist without giving an incomplete download a group tick', () => {
  showDownloads(undefined, [
    {
      id: 'playlist:morning',
      title: 'Morning',
      tracks: chapters.slice(0, 2),
      ready: chapters.slice(0, 1),
    },
  ]);
  fireEvent.click(screen.getByRole('button', { name: 'Playlists' }));
  expect(
    screen.queryByRole('img', { name: 'Morning downloaded' })
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /^Morning/ }));
  expect(
    screen.getByRole('img', { name: 'Al-Fatihah downloaded' })
  ).toBeVisible();
  expect(
    screen.queryByRole('img', { name: 'Al-Baqarah downloaded' })
  ).not.toBeInTheDocument();
});

it('offers removal for a reciter with recordings saved individually', () => {
  const track = chapters[0];
  showDownloads(undefined, [
    {
      id: `track:${track.id}`,
      title: track.title,
      tracks: [track],
      ready: [track],
    },
  ]);
  fireEvent.click(screen.getByRole('button', { name: 'Reciters' }));
  expect(screen.getByRole('button', { name: 'Remove Alafasy' })).toBeVisible();
  expect(
    screen.queryByRole('img', { name: 'Alafasy downloaded' })
  ).not.toBeInTheDocument();
});

it('searches saved reciters and their surahs, then restores the reciter search on return', () => {
  showDownloads(undefined, [
    {
      id: 'reciter:7',
      title: 'Alafasy',
      tracks: chapters.slice(0, 2),
      ready: chapters.slice(0, 2),
    },
  ]);
  fireEvent.click(screen.getByRole('button', { name: 'Reciters' }));
  fireEvent.change(screen.getByPlaceholderText('Search reciters'), {
    target: { value: 'missing' },
  });
  expect(screen.getByText('No matching reciters.')).toBeVisible();
  fireEvent.change(screen.getByPlaceholderText('Search reciters'), {
    target: { value: 'Alafasy' },
  });
  fireEvent.click(screen.getByRole('button', { name: /^Alafasy/ }));
  fireEvent.change(screen.getByPlaceholderText('Search by surah'), {
    target: { value: 'Baqarah' },
  });
  expect(
    screen.getByRole('img', { name: 'Al-Baqarah downloaded' })
  ).toBeVisible();
  expect(
    screen.queryByRole('img', { name: 'Al-Fatihah downloaded' })
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Back to reciters' }));
  expect(screen.getByPlaceholderText('Search reciters')).toHaveValue('Alafasy');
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

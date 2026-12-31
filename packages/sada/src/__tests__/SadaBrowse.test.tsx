import { DesignProvider } from '@muminbook/web/ui/theme/DesignProvider';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { SadaBrowse } from '../components/SadaBrowse';
import { SadaPlaybackProvider } from '../playback/SadaPlaybackProvider';
import { useSadaPlayback } from '../playback/hooks/useSadaPlayback';
import { defaultSadaWorkspace } from '../sadaWorkspace';
import { previewRecitations } from '../previewCatalog';

function CurrentRecitation() {
  const { track } = useSadaPlayback();
  return <output aria-label="Current recitation">{track?.title}</output>;
}

function renderBrowse(props: Partial<Parameters<typeof SadaBrowse>[0]> = {}) {
  return render(
    <DesignProvider>
      <SadaPlaybackProvider preview>
        <SadaBrowse
          hidden={false}
          catalog={previewRecitations}
          onOpenPlaylist={vi.fn()}
          {...props}
        />
        <CurrentRecitation />
      </SadaPlaybackProvider>
    </DesignProvider>
  );
}

function createPlaylist() {
  fireEvent.click(screen.getByRole('button', { name: 'Create playlist' }));
  return within(screen.getByRole('dialog', { name: 'Create playlist' }));
}

it('filters reciters by style, opens the help popover, and returns to the same style', async () => {
  const sample = previewRecitations[0];
  renderBrowse({
    catalog: [
      {
        ...sample,
        id: '1:1',
        reciter: 'Abdul Basit · Mujawwad',
        recordingSetId: '1',
        recordingStyle: 'Mujawwad',
      },
      {
        ...sample,
        id: '2:1',
        reciter: 'Abdul Basit · Murattal',
        recordingSetId: '2',
        recordingStyle: 'Murattal',
      },
      {
        ...sample,
        id: '168:1',
        reciter: 'Al-Minshawi with kids',
        recordingSetId: '168',
        recordingStyle: 'Kids repeat',
      },
    ],
  });
  fireEvent.click(screen.getByRole('button', { name: 'Reciters' }));
  expect(screen.getByRole('button', { name: 'Murattal' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  expect(
    screen.getByRole('button', { name: 'Abdul Basit · Murattal' })
  ).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'Al-Minshawi with kids' })
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Mujawwad' }));
  fireEvent.click(
    screen.getByRole('button', { name: 'About recitation styles' })
  );
  expect(await screen.findByText(/Measured, steady recitation/)).toBeVisible();
  expect(screen.getByText(/Expressive recitation/)).toBeVisible();
  fireEvent.click(
    screen.getByRole('button', { name: 'About recitation styles' })
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Abdul Basit · Mujawwad' })
  );
  fireEvent.click(screen.getByRole('button', { name: 'Back to reciters' }));
  expect(screen.getByRole('button', { name: 'Mujawwad' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
});

it('clears the playlist filter after saving and opens the edited order', async () => {
  const onOpenPlaylist = vi.fn();
  renderBrowse({ onOpenPlaylist });
  fireEvent.click(screen.getByRole('button', { name: 'Playlists' }));
  const search = screen.getByPlaceholderText('Search playlists');
  fireEvent.change(search, { target: { value: 'unmatched playlist' } });
  expect(screen.getByText('No matching playlists.')).toBeVisible();

  const editor = createPlaylist();
  const save = editor.getByRole('button', { name: 'Save playlist' });
  expect(save).toBeDisabled();
  fireEvent.change(editor.getByRole('textbox', { name: 'Playlist name' }), {
    target: { value: 'Morning reading' },
  });
  fireEvent.change(editor.getByRole('searchbox'), {
    target: { value: 'unmatched recitation' },
  });
  expect(editor.getByText('No matching recitations.')).toBeVisible();
  fireEvent.change(editor.getByRole('searchbox'), {
    target: { value: 'Al-Kahf' },
  });
  const kahf = editor.getByRole('checkbox', { name: /Al-Kahf\s*Mishary/ });
  fireEvent.click(kahf);
  fireEvent.click(kahf);
  expect(save).toBeDisabled();
  fireEvent.click(kahf);
  fireEvent.change(editor.getByRole('searchbox'), {
    target: { value: 'Al-Mulk' },
  });
  fireEvent.click(editor.getByRole('checkbox', { name: /Al-Mulk\s*Mishary/ }));
  fireEvent.click(save);

  const edit = await screen.findByRole('button', {
    name: 'Edit Morning reading',
  });
  expect(search).toHaveValue('');
  fireEvent.click(edit);
  const editDialog = within(
    screen.getByRole('dialog', { name: 'Edit playlist' })
  );
  const kahfHandle = editDialog.getByRole('button', { name: 'Drag Al-Kahf' });
  const mulkHandle = editDialog.getByRole('button', { name: 'Drag Al-Mulk' });
  fireEvent.keyDown(kahfHandle, { key: 'ArrowUp' });
  fireEvent.keyDown(kahfHandle, { key: 'ArrowDown' });
  fireEvent.keyDown(kahfHandle, { key: 'ArrowUp' });
  fireEvent.keyDown(mulkHandle, { key: 'ArrowUp' });
  fireEvent.click(editDialog.getByRole('button', { name: 'Save playlist' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  );

  fireEvent.click(
    screen.getByRole('button', { name: /Morning reading\s*2 recitations/ })
  );
  expect(
    onOpenPlaylist.mock.calls[0][0].tracks.map(
      ({ title }: { title: string }) => title
    )
  ).toEqual(['Al-Mulk', 'Al-Kahf']);
  expect(
    screen.getByRole('status', { name: 'Current recitation' })
  ).toBeEmptyDOMElement();
}, 15_000);

it('retries a failed create with the same playlist ID and preserves the selection', async () => {
  const onSavePlaylist = vi
    .fn()
    .mockRejectedValueOnce(new Error('Connection lost'))
    .mockRejectedValueOnce('unavailable')
    .mockResolvedValueOnce(undefined);
  renderBrowse({
    workspace: { ...defaultSadaWorkspace, category: 'Playlists' },
    onSavePlaylist,
  });

  const editor = createPlaylist();
  fireEvent.click(editor.getByRole('button', { name: 'Cancel' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  );

  const reopened = createPlaylist();
  fireEvent.change(reopened.getByRole('textbox', { name: 'Playlist name' }), {
    target: { value: '  Evening reading  ' },
  });
  fireEvent.change(reopened.getByRole('searchbox'), {
    target: { value: 'Al-Ikhlas' },
  });
  const track = reopened.getByRole('checkbox', { name: /Al-Ikhlas\s*Mishary/ });
  fireEvent.click(track);
  const save = reopened.getByRole('button', { name: 'Save playlist' });
  fireEvent.click(save);
  expect(await reopened.findByRole('alert')).toHaveTextContent(
    'Connection lost'
  );
  expect(track).toBeChecked();
  fireEvent.click(save);
  expect(await reopened.findByRole('alert')).toHaveTextContent(
    'Could not save the playlist. Try again.'
  );
  fireEvent.click(save);
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  );
  const [saved] = onSavePlaylist.mock.calls[0];
  expect(saved).toMatchObject({
    id: expect.any(String),
    title: 'Evening reading',
    trackIds: ['preview-112-1'],
  });
  expect(onSavePlaylist.mock.calls).toEqual([
    [saved, false],
    [saved, false],
    [saved, false],
  ]);
}, 15_000);

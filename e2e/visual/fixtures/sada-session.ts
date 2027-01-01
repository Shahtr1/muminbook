import type { Page } from '@playwright/test';
import { isSadaMedia, recitationMedia } from './recitation-media';

export async function sadaSession(
  page: Page,
  fixtures: Record<string, unknown> = {},
  apiOrigin = 'http://localhost:4005',
  audioSeconds = 90
) {
  const personalPlaylists: { id: string; title: string; trackIds: string[] }[] =
    [];
  const defaultWindow = {
    open: false,
    view: 'browse',
    category: 'Surahs',
    reciter: '',
    search: '',
  };
  let sadaWindow = defaultWindow;
  const responses: Record<string, unknown> = {
    '/user': {
      _id: 'reader',
      firstname: 'Quran',
      lastname: 'Reader',
      roles: ['admin'],
    },
    '/auth/csrf': { csrfToken: 'sada-test-token' },
    '/windows': [],
    '/resources/is-my-files-empty': true,
    '/resources/is-trash-empty': true,
    '/resources/overview': { pinned: [], quickAccess: [] },
    '/books': [],
    '/books/favourites': [],
    '/books/quran-recitations': [
      {
        id: '7',
        name: 'Mishary Rashid Alafasy',
        style: null,
        qiraat: null,
        beta: false,
      },
      {
        id: '2',
        name: 'Abdul Basit Abdus Samad',
        style: null,
        qiraat: null,
        beta: false,
      },
      {
        id: '6',
        name: 'Mahmoud Khalil Al-Husary',
        style: null,
        qiraat: null,
        beta: false,
      },
      {
        id: '9',
        name: 'Muhammad Siddiq Al-Minshawi',
        style: null,
        qiraat: null,
        beta: false,
      },
      {
        id: '159',
        name: 'Maher Al-Muaiqly',
        style: null,
        qiraat: null,
        beta: false,
      },
      {
        id: '174',
        name: 'Yasser ad-Dussary',
        style: 'Murattal',
        qiraat: 'Hafs',
        beta: true,
      },
    ],
    ...fixtures,
  };
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.route(isSadaMedia, recitationMedia(audioSeconds));
  await page.route('https://api.aladhan.com/v1/gToH?**', (route) =>
    route.fulfill({
      json: {
        data: { hijri: { day: '5', month: { en: 'Rajab' }, year: '1448' } },
      },
    })
  );
  await page.route(
    'https://api.alquran.cloud/v1/ayah/random/en.asad',
    (route) => route.fulfill({ json: { data: null } })
  );
  await page.route('**/backend-hosting.json', (route) =>
    route.fulfill({ json: { apiOrigin, wakeUpEnabled: false } })
  );
  await page.route(`${apiOrigin}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    const chapter = /^\/books\/quran-recitations\/(\d+)\/(\d+)$/u.exec(path);
    if (chapter && !Object.hasOwn(responses, path))
      return route.fulfill({
        json: {
          audioUrl: `https://download.quranicaudio.com/qdc/${chapter[1] === '7' ? 'mishari_al_afasy' : chapter[1]}/murattal/${chapter[2]}.mp3`,
          timings: [],
        },
      });
    if (path === '/windows/sada/playlists') {
      const playlist = route.request().postDataJSON();
      const index = personalPlaylists.findIndex(({ id }) => id === playlist.id);
      if (index === -1) personalPlaylists.push(playlist);
      else personalPlaylists[index] = playlist;
      return route.fulfill({ status: 201, json: playlist });
    }
    if (path === '/windows/sada') {
      if (route.request().method() === 'PATCH') {
        const patch = route.request().postDataJSON();
        sadaWindow =
          patch.open === false ? defaultWindow : { ...sadaWindow, ...patch };
      }
      return route.fulfill({
        json: { ...sadaWindow, playlists: personalPlaylists },
      });
    }
    return Object.hasOwn(responses, path)
      ? route.fulfill({ json: responses[path] })
      : route.fallback();
  });
  return () => sadaWindow;
}

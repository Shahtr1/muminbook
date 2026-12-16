import { quranChapters } from './quranChapters';

export interface Recitation {
  id: string;
  surah: number;
  title: string;
  arabic: string;
  reciter: string;
  duration: number;
  loadAudio?: () => Promise<string>;
  recordingSetId?: string;
}

const cdn = 'https://download.quranicaudio.com';
// These paths match every file returned by Quran.com's chapter-recitation catalog.
const recordings = [
  {
    id: 'alafasy-murattal',
    name: 'Mishary Rashid Alafasy',
    path: '/qdc/mishari_al_afasy/murattal/',
    digits: 1,
  },
  {
    id: 'abdul-basit-murattal',
    name: 'Abdul Basit Abdus Samad',
    path: '/qdc/abdul_baset/murattal/',
    digits: 1,
  },
  {
    id: 'al-husary-murattal',
    name: 'Mahmoud Khalil Al-Husary',
    path: '/qdc/khalil_al_husary/murattal/',
    digits: 1,
  },
  {
    id: 'al-minshawi-murattal',
    name: 'Muhammad Siddiq Al-Minshawi',
    path: '/qdc/siddiq_minshawi/murattal/',
    digits: 1,
  },
  {
    id: 'al-muaiqly-murattal',
    name: 'Maher Al-Muaiqly',
    path: '/quran/maher_almu3aiqly/year1440//',
    digits: 3,
  },
];

export const reciters = recordings.map(({ name }) => name);

export const recitations = quranChapters.flatMap(([surah, title, arabic]) =>
  recordings.map(({ id, name, path, digits }, index) => ({
    // Previously saved playlists reference these IDs.
    id: `sample-${surah}-${index + 1}`,
    surah,
    title,
    arabic,
    reciter: name,
    recordingSetId: id,
    duration: 0,
    loadAudio: async () =>
      `${cdn}${path}${String(surah).padStart(digits, '0')}.mp3`,
  }))
) satisfies Recitation[];

const recordingsById = new Map(recitations.map((track) => [track.id, track]));

export function findSadaRecording(id: string) {
  return recordingsById.get(id);
}

export function featuredPlaylists(catalog: readonly Recitation[]) {
  return [
    {
      title: 'The last three Surahs',
      mark: '112–114',
      surahs: [112, 113, 114],
    },
    { title: 'Al-Kahf and Al-Mulk', mark: '18 · 67', surahs: [18, 67] },
  ].map(({ title, mark, surahs }) => ({
    title,
    mark,
    tracks: catalog.filter(
      (track) => track.reciter === reciters[0] && surahs.includes(track.surah)
    ),
  }));
}

export function formatTime(seconds: number) {
  seconds = Math.floor(seconds);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

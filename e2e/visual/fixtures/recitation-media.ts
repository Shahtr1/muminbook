import type { Route } from '@playwright/test';

export const isSadaMedia = (url: URL) =>
  url.hostname === 'download.quranicaudio.com';

export function recitationMedia(seconds: number) {
  const sampleCount = seconds * 8000;
  const audio = Buffer.alloc(44 + sampleCount, 128);
  audio.write('RIFF');
  audio.writeUInt32LE(audio.length - 8, 4);
  audio.write('WAVEfmt ', 8);
  audio.writeUInt32LE(16, 16);
  audio.writeUInt16LE(1, 20);
  audio.writeUInt16LE(1, 22);
  audio.writeUInt32LE(8000, 24);
  audio.writeUInt32LE(8000, 28);
  audio.writeUInt16LE(1, 32);
  audio.writeUInt16LE(8, 34);
  audio.write('data', 36);
  audio.writeUInt32LE(sampleCount, 40);

  return (route: Route) => {
    const range = /^bytes=(\d+)-(\d*)$/.exec(
      route.request().headers().range ?? ''
    );
    if (!range) return route.fulfill({ contentType: 'audio/wav', body: audio });
    const start = Number(range[1]);
    const end = range[2]
      ? Math.min(Number(range[2]), audio.length - 1)
      : audio.length - 1;
    return route.fulfill({
      status: 206,
      contentType: 'audio/wav',
      headers: {
        'content-range': `bytes ${start}-${end}/${audio.length}`,
        'accept-ranges': 'bytes',
      },
      body: audio.subarray(start, end + 1),
    });
  };
}

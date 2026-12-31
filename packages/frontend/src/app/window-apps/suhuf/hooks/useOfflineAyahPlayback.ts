import { useQueryClient } from '@tanstack/react-query';
import {
  chapterRecitation,
  quranRecitationCatalog,
} from '@muminbook/web/reading/api/quranRecitations';
import { useToast } from '@muminbook/web/ui/toast/toast';
import { useRef } from 'react';

export function useOfflineAyahPlayback() {
  const client = useQueryClient();
  const toast = useToast();
  const audio = useRef<HTMLAudioElement>(null);

  async function playAyah(surah: number, ayah: number) {
    try {
      const player = audio.current;
      if (!player) return;
      const [first] = await client.query(quranRecitationCatalog);
      if (!first) throw new Error('No Quran reciter is available');
      const recording = await client.query(chapterRecitation(first.id, surah));
      const timing = recording.timings.find((item) => item.ayah === ayah);
      if (!timing) throw new Error('No timing available');
      player.src = recording.audioUrl;
      player.currentTime = timing.startMs / 1000;
      await player.play();
    } catch {
      toast({ title: 'Could not play this ayah', status: 'error' });
    }
  }

  return { audio, playAyah };
}

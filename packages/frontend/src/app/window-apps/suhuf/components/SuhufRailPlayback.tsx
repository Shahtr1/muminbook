import { SadaWidget } from '@muminbook/sada';
import {
  usePendingSuhufAyah,
  useSuhufPlaybackAppearance,
} from '@muminbook/suhuf';
import { QuranPlaybackReference } from '../QuranPlaybackReference';

export function SuhufRailPlayback() {
  const appearance = useSuhufPlaybackAppearance();
  const selection = usePendingSuhufAyah();
  return (
    <SadaWidget
      variant="rail"
      appearance={appearance}
      showIdle
      transportDisabled={Boolean(selection)}
    >
      <QuranPlaybackReference />
    </SadaWidget>
  );
}

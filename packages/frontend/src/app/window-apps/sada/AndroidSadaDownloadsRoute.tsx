import { sadaWindowAppearance } from '@muminbook/sada';
import { ModalProvider } from '@muminbook/web/ui/modals/ModalProvider';
import {
  WindowAppearanceContext,
  type WindowAppearance,
} from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { SadaDownloadsWindow } from './components/SadaDownloadsWindow';

export function AndroidSadaDownloadsRoute({
  headerAppearance,
}: {
  headerAppearance: WindowAppearance;
}) {
  return (
    <WindowAppearanceContext.Provider value={sadaWindowAppearance}>
      <ModalProvider>
        <SadaDownloadsWindow headerAppearance={headerAppearance} />
      </ModalProvider>
    </WindowAppearanceContext.Provider>
  );
}

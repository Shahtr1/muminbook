import { suhufIdentity, suhufWindowAppearance } from '@muminbook/suhuf';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { SuhufOfflineWindow } from './components/SuhufOfflineWindow';

export function AndroidSuhufDownloadsRoute() {
  return (
    <WindowAppearanceContext.Provider
      value={{ ...suhufWindowAppearance, loadingIcon: suhufIdentity.icon }}
    >
      <SuhufOfflineWindow />
    </WindowAppearanceContext.Provider>
  );
}

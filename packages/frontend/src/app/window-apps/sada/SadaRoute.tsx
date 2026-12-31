import { isAndroidApp } from '../../platform/platform';
import { AndroidSadaWindow } from './components/AndroidSadaWindow';
import { OnlineSadaWindow } from './components/OnlineSadaWindow';

export function SadaRoute() {
  return isAndroidApp ? <AndroidSadaWindow /> : <OnlineSadaWindow />;
}

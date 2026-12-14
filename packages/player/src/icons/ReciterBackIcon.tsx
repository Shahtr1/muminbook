import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import { LuArrowLeft } from 'react-icons/lu';

export function ReciterBackIcon({ dimensions }: Pick<IconProps, 'dimensions'>) {
  return <LuArrowLeft aria-hidden="true" size={dimensions} />;
}

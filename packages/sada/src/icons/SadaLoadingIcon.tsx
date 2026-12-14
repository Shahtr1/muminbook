import { Icon } from '@chakra-ui/react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import { sadaColor } from '../sadaColors';
import { LuAudioLines } from './SadaIcons';

export function SadaLoadingIcon({ dimensions }: Pick<IconProps, 'dimensions'>) {
  return (
    <Icon asChild boxSize={dimensions} color={sadaColor('iconActive')}>
      <LuAudioLines aria-hidden="true" data-sada-loading-wave="" />
    </Icon>
  );
}

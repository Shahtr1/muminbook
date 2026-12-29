import { Box, chakra } from '@chakra-ui/react';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import type { ReactElement } from 'react';
import { prophetFrames, type ProphetFrameColor } from '../prophetFrames';

const artwork = '/images/family-tree';

export function ProphetFrameTooltip({
  tone,
  children,
}: {
  tone: ProphetFrameColor;
  children: ReactElement;
}) {
  return (
    <Tooltip
      content={prophetFrames[tone].label}
      placement="top"
      lazyMount
      unmountOnExit
    >
      {children}
    </Tooltip>
  );
}

export function ProphetFrame({
  tone,
  uuid,
}: {
  tone: ProphetFrameColor;
  uuid: string;
}) {
  const { color } = prophetFrames[tone];
  const hasCalligraphy = prophetFrames[tone].members.some(
    (member) => member === uuid
  );
  return (
    <Box
      data-prophet-frame={tone}
      aria-hidden="true"
      position="relative"
      minW="0"
      bg="#faf5e6"
    >
      <Box
        data-frame-ornament=""
        position="absolute"
        inset="0"
        bg={color}
        mask={`url("${artwork}/prophet-frame.svg") center / 100% 100% no-repeat`}
      />
      {hasCalligraphy && (
        <chakra.img
          data-frame-calligraphy=""
          src={`${artwork}/calligraphy/${uuid}.svg`}
          alt=""
          decoding="async"
          position="absolute"
          inset="0"
          boxSize="full"
          objectFit="contain"
        />
      )}
    </Box>
  );
}

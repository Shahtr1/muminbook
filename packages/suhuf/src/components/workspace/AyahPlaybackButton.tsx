import { chakra } from '@chakra-ui/react';
import type { ReactNode } from 'react';

export function AyahPlaybackButton({
  ayah,
  children,
  onPlay,
  disabled,
}: {
  ayah: number;
  children: ReactNode;
  onPlay: () => void;
  disabled?: boolean;
}) {
  return (
    <chakra.button
      type="button"
      aria-label={`Play from ayah ${ayah}`}
      title={`Play from ayah ${ayah}`}
      focusVisibleRing="inside"
      cursor="pointer"
      borderRadius="sm"
      disabled={disabled}
      onClick={onPlay}
    >
      {children}
    </chakra.button>
  );
}

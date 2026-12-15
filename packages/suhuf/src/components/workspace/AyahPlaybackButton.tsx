import { chakra } from '@chakra-ui/react';
import type { ReactNode } from 'react';

export function AyahPlaybackButton({
  ayah,
  children,
  onSelect,
  disabled,
}: {
  ayah: number;
  children: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
}) {
  return (
    <chakra.button
      type="button"
      aria-label={`Cue ayah ${ayah}`}
      title={`Cue ayah ${ayah}`}
      focusVisibleRing="inside"
      cursor="pointer"
      borderRadius="sm"
      disabled={disabled}
      onClick={onSelect}
    >
      {children}
    </chakra.button>
  );
}

import { chakra } from '@chakra-ui/react';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import type { IconType } from 'react-icons';
import { useWorkspaceActionStyles } from './hooks/useWorkspaceActionStyles';

export function WorkspaceAction({
  label,
  icon: Icon,
  onClick,
  close = false,
}: {
  label: string;
  icon: IconType;
  onClick: () => void;
  close?: boolean;
}) {
  const styles = useWorkspaceActionStyles(close);
  return (
    <Tooltip content={label} positioning={{ placement: 'bottom' }}>
      <chakra.button
        type="button"
        aria-label={label}
        css={styles}
        onClick={onClick}
      >
        <Icon size={20} aria-hidden="true" />
      </chakra.button>
    </Tooltip>
  );
}

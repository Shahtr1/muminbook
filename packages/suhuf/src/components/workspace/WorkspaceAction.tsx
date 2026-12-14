import {
  chakra,
  type ButtonProps,
  type SystemStyleObject,
} from '@chakra-ui/react';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import type { ReactElement } from 'react';
import type { IconType } from 'react-icons';
import { useWorkspaceActionStyles } from './hooks/useWorkspaceActionStyles';

export function WorkspaceAction({
  label,
  icon: Icon,
  onClick,
  close = false,
  iconSize = 20,
  css,
  ...accessibility
}: Pick<ButtonProps, 'aria-controls' | 'aria-expanded' | 'aria-pressed'> & {
  label: string;
  icon: IconType | ReactElement;
  onClick: () => void;
  close?: boolean;
  iconSize?: number;
  css?: SystemStyleObject;
}) {
  const styles = useWorkspaceActionStyles(close);
  return (
    <Tooltip content={label} positioning={{ placement: 'bottom' }}>
      <chakra.button
        {...accessibility}
        type="button"
        aria-label={label}
        css={[styles, css]}
        onClick={onClick}
      >
        {typeof Icon === 'function' ? (
          <Icon size={iconSize} aria-hidden="true" />
        ) : (
          <span aria-hidden="true">{Icon}</span>
        )}
      </chakra.button>
    </Tooltip>
  );
}

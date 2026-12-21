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
  tooltip = label,
  tooltipPlacement = 'bottom',
  icon: Icon,
  onClick,
  close = false,
  iconSize = 20,
  windowHeaderControl = false,
  disabled = false,
  css,
  ...accessibility
}: Pick<ButtonProps, 'aria-controls' | 'aria-expanded' | 'aria-pressed'> & {
  label: string;
  tooltip?: string;
  tooltipPlacement?: 'top' | 'bottom';
  icon: IconType | ReactElement;
  onClick: () => void;
  close?: boolean;
  iconSize?: number;
  windowHeaderControl?: boolean;
  disabled?: boolean;
  css?: SystemStyleObject;
}) {
  const styles = useWorkspaceActionStyles(close);
  return (
    <Tooltip content={tooltip} positioning={{ placement: tooltipPlacement }}>
      <chakra.button
        {...accessibility}
        type="button"
        disabled={disabled}
        aria-label={label}
        data-window-header-control={windowHeaderControl ? '' : undefined}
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

import { Tooltip } from '@muminbook/web/ui/tooltip';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { playerTabAppearance } from '../playerIdentity';

type PlayerActionProps = Omit<
  ComponentPropsWithRef<'button'>,
  'children' | 'title'
> & {
  label: string;
  children: ReactNode;
  crossedOut?: boolean;
  highlighted?: boolean;
};

export function PlayerAction({
  label,
  children,
  crossedOut,
  highlighted,
  className,
  ...props
}: PlayerActionProps) {
  return (
    <Tooltip
      content={label}
      contentStyles={playerTabAppearance.tooltipStyles}
      placement="top"
      openDelay={250}
    >
      <button
        type="button"
        className={['player-icon-button', className].filter(Boolean).join(' ')}
        data-highlighted={highlighted || undefined}
        {...props}
        aria-label={label}
      >
        <span
          className="player-action-symbol"
          data-crossed-out={crossedOut || undefined}
          aria-hidden="true"
        >
          {children}
        </span>
      </button>
    </Tooltip>
  );
}

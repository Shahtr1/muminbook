import { Tooltip } from '@muminbook/web/ui/tooltip';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { SystemStyleObject } from '@chakra-ui/react';
import { sadaTabAppearance } from '../sadaIdentity';

type SadaActionProps = Omit<
  ComponentPropsWithRef<'button'>,
  'children' | 'title'
> & {
  label: string;
  children: ReactNode;
  crossedOut?: boolean;
  highlighted?: boolean;
  tooltipStyles?: SystemStyleObject;
};

export function SadaAction({
  label,
  children,
  crossedOut,
  highlighted,
  className,
  tooltipStyles = sadaTabAppearance.tooltipStyles,
  ...props
}: SadaActionProps) {
  return (
    <Tooltip
      content={label}
      contentStyles={tooltipStyles}
      positionerStyles={{ pointerEvents: 'none' }}
      placement="top"
      openDelay={250}
    >
      <button
        type="button"
        className={['sada-icon-button', className].filter(Boolean).join(' ')}
        data-highlighted={highlighted || undefined}
        {...props}
        aria-label={label}
      >
        <span
          className="sada-action-symbol"
          data-crossed-out={crossedOut || undefined}
          aria-hidden="true"
        >
          {children}
        </span>
      </button>
    </Tooltip>
  );
}

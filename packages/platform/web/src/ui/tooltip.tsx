import {
  Portal,
  Tooltip as ChakraTooltip,
  type SystemStyleObject,
} from '@chakra-ui/react';
import type { ReactElement, ReactNode } from 'react';

type TooltipProps = ChakraTooltip.RootProps & {
  children: ReactElement;
  content?: ReactNode;
  contentStyles?: SystemStyleObject;
  positionerStyles?: SystemStyleObject;
  label?: ReactNode;
  placement?:
    | 'top'
    | 'right'
    | 'bottom'
    | 'left'
    | 'top-start'
    | 'right-start'
    | 'bottom-start'
    | 'left-start'
    | 'top-end'
    | 'right-end'
    | 'bottom-end'
    | 'left-end';
  hasArrow?: boolean;
  showArrow?: boolean;
};

export function Tooltip({
  children,
  content,
  contentStyles,
  positionerStyles,
  label,
  showArrow,
  hasArrow,
  placement,
  positioning,
  ...props
}: TooltipProps) {
  const message = content ?? label;
  return (
    <ChakraTooltip.Root
      {...props}
      disabled={props.disabled || message == null || message === ''}
      positioning={positioning ?? { placement }}
    >
      <ChakraTooltip.Trigger asChild>{children}</ChakraTooltip.Trigger>
      <Portal>
        <ChakraTooltip.Positioner css={positionerStyles}>
          <ChakraTooltip.Content css={contentStyles}>
            {(showArrow || hasArrow) && (
              <ChakraTooltip.Arrow>
                <ChakraTooltip.ArrowTip />
              </ChakraTooltip.Arrow>
            )}
            {message}
          </ChakraTooltip.Content>
        </ChakraTooltip.Positioner>
      </Portal>
    </ChakraTooltip.Root>
  );
}

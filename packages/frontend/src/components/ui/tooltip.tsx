import { Portal, Tooltip as ChakraTooltip } from '@chakra-ui/react';
import type { ReactElement, ReactNode } from 'react';

type TooltipProps = ChakraTooltip.RootProps & {
  children: ReactElement;
  content?: ReactNode;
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
  variant?: 'inverted';
};

export function Tooltip({
  children,
  content,
  label,
  showArrow,
  hasArrow,
  variant,
  placement,
  positioning,
  ...props
}: TooltipProps) {
  return (
    <ChakraTooltip.Root {...props} positioning={positioning ?? { placement }}>
      <ChakraTooltip.Trigger asChild>{children}</ChakraTooltip.Trigger>
      <Portal>
        <ChakraTooltip.Positioner>
          <ChakraTooltip.Content data-variant={variant}>
            {(showArrow || hasArrow) && (
              <ChakraTooltip.Arrow>
                <ChakraTooltip.ArrowTip />
              </ChakraTooltip.Arrow>
            )}
            {content ?? label}
          </ChakraTooltip.Content>
        </ChakraTooltip.Positioner>
      </Portal>
    </ChakraTooltip.Root>
  );
}

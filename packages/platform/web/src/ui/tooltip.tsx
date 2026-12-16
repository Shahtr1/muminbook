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
  variant?: 'inverted';
};

export function Tooltip({
  children,
  content,
  contentStyles,
  positionerStyles,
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
        <ChakraTooltip.Positioner css={positionerStyles}>
          <ChakraTooltip.Content data-variant={variant} css={contentStyles}>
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

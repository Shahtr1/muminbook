import { Popover } from '@chakra-ui/react';
import { useContext } from 'react';
import { WindowAppearanceContext } from './theme/WindowAppearanceContext';

const popoverWidths = { sm: '120px', md: '176px', lg: '250px' } as const;

export function XPopoverContent({
  css,
  children,
  size,
  showArrow = false,
  ...props
}: Popover.ContentProps & {
  size?: keyof typeof popoverWidths;
  showArrow?: boolean;
}) {
  const appearance = useContext(WindowAppearanceContext);
  return (
    <Popover.Content
      {...props}
      css={[
        appearance?.popover,
        size && {
          '--popover-size': popoverWidths[size],
          maxW: 'min(var(--popover-size), var(--available-width))',
        },
        ...(Array.isArray(css) ? css : [css]),
      ]}
    >
      {showArrow && (
        <Popover.Arrow>
          <Popover.ArrowTip />
        </Popover.Arrow>
      )}
      {children}
    </Popover.Content>
  );
}

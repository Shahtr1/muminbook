import { Tooltip } from '@muminbook/web/ui/tooltip';
import { Button, IconButton, type ButtonProps } from '@chakra-ui/react';
import { SidebarLeftSVG } from '@muminbook/web/ui/icons/sidebar/SidebarLeftSVG';
import { SidebarRightSVG } from '@muminbook/web/ui/icons/sidebar/SidebarRightSVG';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export function ExplorerPanelToggle({
  side,
  label,
  expanded,
  controls,
  ...props
}: Pick<ButtonProps, 'display' | 'ms' | 'onClick' | 'size'> & {
  side: 'left' | 'right';
  label: string;
  expanded: boolean;
  controls: string;
}) {
  const { brand } = useSemanticColors();
  const showLabel = side === 'right';
  const Control = showLabel ? Button : IconButton;
  const Icon = showLabel ? SidebarRightSVG : SidebarLeftSVG;

  return (
    <Tooltip content={showLabel ? undefined : label}>
      <Control
        {...props}
        variant="ghost"
        aria-label={label}
        aria-controls={controls}
        aria-expanded={expanded}
        color={{ base: brand.dark, _dark: brand.primary }}
        css={{
          '& > svg': { boxSize: '24px', flexShrink: 0 },
          '& > svg rect': { strokeWidth: 1.5 },
        }}
      >
        <Icon active={expanded} activeColor="currentColor" />
        {showLabel && label}
      </Control>
    </Tooltip>
  );
}

import type { IconButtonProps } from '@chakra-ui/react';
import { IconButton } from '@chakra-ui/react';
import { MoonIcon, SunIcon } from '@muminbook/web/ui/icons/chakraIcons';
import { useAppearance } from '@/app/platform/appearance';
import { useContext } from 'react';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';

export const DarkModeToggle = ({
  position,
  inset,
  variant = 'auth',
  height = 'auto',
}: Pick<IconButtonProps, 'position' | 'inset' | 'height'> & {
  variant?: string;
}) => {
  const { colorMode, toggleAppearance } = useAppearance();
  const windowAppearance = useContext(WindowAppearanceContext);
  const windowIcon =
    variant === 'window'
      ? windowAppearance?.header?.appearanceToggleColor
      : undefined;

  return (
    <IconButton
      aria-label="Toggle Dark Mode"
      data-window-header-control={
        variant === 'window' ? 'appearance' : undefined
      }
      onClick={toggleAppearance}
      variant="ghost"
      size={variant === 'window' ? 'xs' : 'lg'}
      position={position}
      inset={inset}
      borderRadius="none"
      w="28px"
      minW={variant === 'window' ? 6 : 12}
      fontSize={variant === 'window' ? 'xs' : 'lg'}
      css={{ '& > svg': { boxSize: variant === 'window' ? '12px' : '16px' } }}
      h={variant === 'auth' ? '40px' : height}
    >
      {colorMode === 'light' ? (
        <MoonIcon
          color={
            windowIcon ?? (variant === 'navbar' ? 'text.primary' : 'brand.600')
          }
        />
      ) : (
        <SunIcon
          color={windowIcon ?? (variant === 'navbar' ? 'white' : 'brand.200')}
        />
      )}
    </IconButton>
  );
};

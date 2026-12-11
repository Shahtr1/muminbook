import type { IconButtonProps } from '@chakra-ui/react';
import { IconButton } from '@chakra-ui/react';
import { MoonIcon, SunIcon } from '@muminbook/web/ui/icons/chakraIcons';
import { useAppearance } from '@/app/platform/appearance';

export const DarkModeToggle = ({
  position,
  inset,
  variant = 'auth',
  height = 'auto',
}: Pick<IconButtonProps, 'position' | 'inset' | 'height'> & {
  variant?: string;
}) => {
  const { colorMode, toggleAppearance } = useAppearance();

  return (
    <IconButton
      aria-label="Toggle Dark Mode"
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
        <MoonIcon color={variant === 'navbar' ? 'text.primary' : 'brand.600'} />
      ) : (
        <SunIcon color={variant === 'navbar' ? 'white' : 'brand.200'} />
      )}
    </IconButton>
  );
};

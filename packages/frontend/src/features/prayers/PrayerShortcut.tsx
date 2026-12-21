import { Box, Button } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Link } from 'react-router-dom';
import { isAndroidApp } from '../../app/platform/platform';
import { PrayerLantern } from './icons/PrayerLantern';

export function PrayerShortcut() {
  if (!isAndroidApp) return null;

  return <PrayerShortcutLink />;
}

export function PrayerShortcutLink({
  to = '/prayers',
  layout = 'shortcut',
  nextPrayer,
}: {
  to?: string;
  layout?: 'shortcut' | 'compact' | 'tile';
  nextPrayer?: string;
}) {
  const { border, brand, surface, text } = useSemanticColors();
  const tile = layout === 'tile';
  const compact = layout === 'compact';
  const iconSize = {
    tile: { base: '100px', sm: '140px' },
    shortcut: '64px',
    compact: '36px',
  }[layout];

  return (
    <Button
      variant={tile ? 'plain' : 'outline'}
      size={compact ? 'sm' : 'md'}
      h="auto"
      minH={compact ? '64px' : '80px'}
      maxW={compact ? 'calc((100% - var(--chakra-spacing-3)) / 2)' : 'full'}
      w={compact ? '96px' : tile ? 'full' : undefined}
      flexDirection="column"
      justifyContent={tile ? 'space-between' : 'center'}
      gap={tile ? 3 : 2}
      px={compact ? 2 : tile ? 6 : 5}
      py={compact ? 2 : tile ? 6 : 3}
      rounded={tile ? '2xl' : 'xl'}
      fontWeight="normal"
      whiteSpace="normal"
      textAlign="center"
      textWrap="balance"
      color={text.primary}
      bg={
        compact
          ? 'transparent'
          : tile
            ? surface.content
            : { base: 'brand.50', _dark: 'brand.900' }
      }
      borderWidth={tile ? '1px' : undefined}
      borderStyle={tile ? 'solid' : undefined}
      borderColor={border.subtle}
      _hover={
        tile
          ? { bg: surface.elevated, borderColor: border.default }
          : {
              bg: compact ? 'transparent' : undefined,
              borderColor: brand.primary,
            }
      }
      _active={{
        bg: compact
          ? 'transparent'
          : tile
            ? surface.subtle
            : { base: 'brand.100', _dark: 'brand.800' },
      }}
      _icon={{ width: iconSize, height: iconSize }}
      asChild
    >
      <Link to={to}>
        <Box
          as="span"
          order={compact ? 1 : undefined}
          fontSize={compact ? 'xs' : '10px'}
          letterSpacing={compact ? undefined : '2px'}
          textTransform={compact ? undefined : 'uppercase'}
          color={compact ? text.primary : text.secondary}
        >
          {compact ? 'Adhan time' : 'ADHAN TIME'}
        </Box>
        {nextPrayer && (
          <Box
            as="span"
            textStyle="xs"
            fontWeight="medium"
            color={text.primary}
          >
            Next prayer at {nextPrayer}
          </Box>
        )}
        <Box as="span" color={brand.dark}>
          <PrayerLantern />
        </Box>
      </Link>
    </Button>
  );
}

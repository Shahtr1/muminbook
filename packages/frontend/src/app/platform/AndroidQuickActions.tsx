import { Grid, IconButton, Stack, Text, useToken } from '@chakra-ui/react';
import { sadaIdentity } from '@muminbook/sada';
import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { Link } from 'react-router-dom';
import { PrayerLantern } from '@/features/prayers/icons/PrayerLantern';
import { androidSadaDownloadsPath } from '../sada/sadaPaths';

const shortcuts = [
  {
    label: 'Adhan time',
    to: '/prayers',
    sample: '#sample-prayers',
    icon: PrayerLantern,
  },
  {
    label: 'Sada downloads',
    to: androidSadaDownloadsPath,
    sample: '#sample-sada',
    icon: sadaIdentity.icon,
    accent: sadaIdentity.accent,
  },
];

export function AndroidQuickActions({
  preview = false,
}: {
  preview?: boolean;
}) {
  const { border, brand, surface, text } = useSemanticColors();
  const { colorMode } = useColorMode();
  const [brandAccent, raised, base] = useToken('colors', [
    brand.primary,
    surface.elevated,
    surface.content,
  ]);
  return (
    <Stack
      as="nav"
      aria-label="Available offline"
      align="stretch"
      gap={1.5}
      w="full"
      minW={0}
      px={3}
      py={2.5}
      bg={surface.content}
      borderWidth="1px"
      borderColor={border.subtle}
      rounded="lg"
    >
      <Text
        as="h2"
        textAlign="center"
        fontSize="xs"
        fontWeight="medium"
        color={text.secondary}
      >
        Available offline
      </Text>
      <Grid
        autoFlow="column"
        autoColumns="minmax(6rem, 1fr)"
        gap={2.5}
        w="full"
        maxW="20rem"
        mx="auto"
        overflowX="auto"
      >
        {shortcuts.map(({ label, to, sample, icon: Icon, accent }) => {
          const tint = accent?.[colorMode] ?? brandAccent;
          return (
            <Tooltip key={to} content={label}>
              <IconButton
                asChild
                aria-label={label}
                variant="outline"
                w="full"
                h="84px"
                minW={0}
                rounded="xl"
                color={brand.dark}
                borderColor={border.subtle}
                bg="transparent"
                bgImage={`linear-gradient(145deg, color-mix(in srgb, ${tint} 24%, ${raised}), color-mix(in srgb, ${base} 70%, transparent) 76%)`}
                boxShadow="inset 0 1px 0 rgb(255 255 255 / 20%)"
                focusVisibleRing="inside"
                _hover={{ borderColor: tint, bg: 'transparent' }}
                _active={{ bg: 'transparent', filter: 'brightness(0.95)' }}
                css={{ '& > svg': { width: '40px', height: '40px' } }}
              >
                <Link to={preview ? sample : to}>
                  <Icon dimensions="40px" />
                </Link>
              </IconButton>
            </Tooltip>
          );
        })}
      </Grid>
    </Stack>
  );
}

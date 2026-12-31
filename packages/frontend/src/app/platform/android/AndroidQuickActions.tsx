import { Grid, IconButton, Stack, Text, useToken } from '@chakra-ui/react';
import { sadaIdentity } from '@muminbook/sada';
import { suhufIdentity } from '@muminbook/suhuf';
import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { Link } from 'react-router-dom';
import { PrayerLantern } from '@/features/prayers/icons/PrayerLantern';
import { QiblaDialIcon } from '@/features/dashboard/icons/QiblaDialIcon';
import { useOpenAndroidQibla } from '@/features/dashboard/hooks/useOpenAndroidQibla';
import { androidSadaDownloadsPath } from '../../window-apps/sada/sadaPaths';
import { androidSuhufDownloadsPath } from '../../window-apps/suhuf/androidSuhufPaths';

const shortcuts = [
  {
    label: 'Offline Suhuf',
    to: androidSuhufDownloadsPath,
    sample: '#sample-suhuf',
    icon: suhufIdentity.tabIcon,
    accent: suhufIdentity.accent,
    area: 'suhuf',
  },
  {
    label: 'Sada downloads',
    to: androidSadaDownloadsPath,
    sample: '#sample-sada',
    icon: sadaIdentity.icon,
    accent: sadaIdentity.accent,
    area: 'sada',
  },
  {
    label: 'Adhan time',
    to: '/prayers',
    sample: '#sample-prayers',
    icon: PrayerLantern,
    area: 'adhan',
  },
  {
    label: 'Qibla compass',
    icon: QiblaDialIcon,
    area: 'qibla',
  },
];

export function AndroidQuickActions({
  preview = false,
  onPreviewQibla,
}: {
  preview?: boolean;
  onPreviewQibla?: () => void;
}) {
  const { border, brand, surface, text } = useSemanticColors();
  const openQibla = useOpenAndroidQibla();
  const { colorMode } = useColorMode();
  const [raised, base, ...tints] = useToken('colors', [
    surface.elevated,
    surface.content,
    ...shortcuts.map(({ accent }) => accent?.[colorMode] ?? brand.primary),
  ]);
  return (
    <Stack
      as="nav"
      aria-label="Available offline"
      align="stretch"
      gap={1.5}
      w="full"
      minW={0}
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
        templateAreas={'"suhuf sada adhan" ". qibla ."'}
        templateColumns="repeat(3, minmax(0, 1fr))"
        gap={2.5}
        w="full"
        maxW="20rem"
        mx="auto"
      >
        {shortcuts.map(({ label, to, sample, icon: Icon, area }, index) => {
          const tint = tints[index];
          return (
            <Tooltip key={area} content={label}>
              <IconButton
                asChild
                aria-label={label}
                gridArea={area}
                variant="outline"
                w="full"
                h="84px"
                minW={0}
                rounded="xl"
                color={
                  area === 'qibla' && colorMode === 'dark'
                    ? 'white'
                    : brand.dark
                }
                borderColor={border.subtle}
                bg="transparent"
                bgImage={`linear-gradient(145deg, color-mix(in srgb, ${tint} 24%, ${raised}), color-mix(in srgb, ${base} 70%, transparent) 76%)`}
                boxShadow="inset 0 1px 0 rgb(255 255 255 / 20%)"
                focusVisibleRing="inside"
                _hover={{ borderColor: tint, bg: 'transparent' }}
                _active={{ bg: 'transparent', filter: 'brightness(0.95)' }}
                css={{
                  '--qibla-shortcut-surface': raised,
                  '& > svg': { width: '40px', height: '40px' },
                }}
              >
                {to ? (
                  <Link to={preview ? sample! : to}>
                    <Icon dimensions="40px" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={preview ? onPreviewQibla : openQibla}
                  >
                    <Icon dimensions="40px" />
                  </button>
                )}
              </IconButton>
            </Tooltip>
          );
        })}
      </Grid>
    </Stack>
  );
}

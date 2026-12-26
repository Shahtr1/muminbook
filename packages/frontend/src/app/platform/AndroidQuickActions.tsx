import { Flex, IconButton } from '@chakra-ui/react';
import { sadaIdentity } from '@muminbook/sada';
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
  },
];

export function AndroidQuickActions({
  preview = false,
}: {
  preview?: boolean;
}) {
  const { brand, surface } = useSemanticColors();
  return (
    <Flex
      as="nav"
      aria-label="Quick access"
      justify="center"
      align="center"
      wrap="wrap"
      gap={3}
      w="full"
      minW={0}
    >
      {shortcuts.map(({ label, to, sample, icon: Icon }) => (
        <Tooltip key={to} content={label}>
          <IconButton
            asChild
            aria-label={label}
            variant="ghost"
            boxSize="48px"
            minW="48px"
            rounded="lg"
            color={brand.dark}
            _hover={{ bg: surface.subtle }}
            _active={{ bg: surface.elevated }}
            css={{ '& > svg': { width: '32px', height: '32px' } }}
          >
            <Link to={preview ? sample : to}>
              <Icon dimensions="32px" />
            </Link>
          </IconButton>
        </Tooltip>
      ))}
    </Flex>
  );
}

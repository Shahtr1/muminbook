import { Box, Button, CloseButton } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import spacings from '@muminbook/web/ui/theme/spacings';
import type { IconType } from 'react-icons';

export const referenceTitles = {
  surahs: 'Surahs',
  prophets: 'Prophets',
  legend: 'Legend',
  names: 'Other names',
} as const;

export type ReferenceView = keyof typeof referenceTitles;

export function useFamilyTreeReferenceColors() {
  const { colorMode } = useColorMode();
  const colors = useSemanticColors();
  return {
    ...colors,
    accent: colorMode === 'dark' ? 'green.300' : 'green.800',
    accentSurface: colorMode === 'dark' ? 'green.950' : 'green.50',
    accentBorder: colorMode === 'dark' ? 'green.800' : 'green.200',
  };
}

export function ReferenceButton({
  title,
  icon: Icon,
  onClick,
}: {
  title: string;
  icon: IconType;
  onClick: (element: HTMLElement) => void;
}) {
  const { accent, accentBorder, accentSurface, surface, text } =
    useFamilyTreeReferenceColors();
  return (
    <Button
      type="button"
      aria-haspopup="dialog"
      size="sm"
      minH={{ base: 10, md: 9 }}
      px={{ base: 2.5, md: 3 }}
      gap={2}
      variant="outline"
      color={text.primary}
      borderColor={accentBorder}
      borderRadius="lg"
      bg={surface.elevated}
      boxShadow="xs"
      _icon={{ color: accent }}
      _hover={{ bg: accentSurface }}
      onClick={(event) => onClick(event.currentTarget)}
    >
      <Icon aria-hidden="true" />
      {title}
    </Button>
  );
}

export function FamilyTreeReferenceDialog({
  view,
  isOpen,
  onClose,
  finalFocusEl,
  children,
}: {
  view: ReferenceView;
  isOpen: boolean;
  onClose: () => void;
  finalFocusEl: () => HTMLElement | null;
  children: ReactNode;
}) {
  const { accent, accentBorder, accentSurface, surface, text } =
    useFamilyTreeReferenceColors();
  const legend = view === 'legend';
  return (
    <XModal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={false}
      motionPreset="none"
      backdropStyles={{
        backdropFilter: 'none',
        '&[data-state]': { animationName: 'none' },
      }}
      finalFocusEl={finalFocusEl}
      title={referenceTitles[view]}
      positionerStyles={{
        top: spacings.sizes['navbar-height'],
        h: `calc(100dvh - ${spacings.sizes['navbar-height']})`,
        p: { base: legend ? 4 : 0, sm: 4 },
      }}
      contentStyles={{
        w: '100%',
        maxW: legend ? '28rem' : '45rem',
        minH: legend ? undefined : { base: '100%', sm: 'min(42rem, 100%)' },
        maxH: legend ? '100%' : { base: '100%', sm: 'min(42rem, 100%)' },
        my: '0',
        borderWidth: '1px',
        borderColor: accentBorder,
        borderTop: '3px solid',
        borderTopColor: accent,
        borderRadius: { base: legend ? 'xl' : '0', sm: '2xl' },
        bg: surface.content,
        color: text.primary,
        '& > .chakra-dialog__header': {
          flexShrink: 0,
          px: { base: 4, md: 6 },
          py: '4',
          pr: '12',
          bg: accentSurface,
          color: accent,
          borderColor: accentBorder,
          fontWeight: 'bold',
          fontSize: 'xl',
        },
        '& > .chakra-dialog__body': {
          minH: '0',
          p: { base: 3, md: 5 },
          overflow: 'hidden',
        },
      }}
    >
      <Box w="full" minW="0" minH="0" display="flex" flexDirection="column">
        <CloseButton
          aria-label={`Close ${referenceTitles[view]}`}
          position="absolute"
          top="2"
          insetEnd="2"
          onClick={onClose}
        />
        {children}
      </Box>
    </XModal>
  );
}

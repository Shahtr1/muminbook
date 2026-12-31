import { IconButton } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { LuLanguages } from 'react-icons/lu';

export function HadithLanguageButton({
  switchLanguageLabel,
  onSwitchLanguage,
}: {
  switchLanguageLabel: string;
  onSwitchLanguage: () => void;
}) {
  const { border, surface, text, icon } = useSemanticColors();
  return (
    <Tooltip content={switchLanguageLabel} positioning={{ placement: 'left' }}>
      <IconButton
        aria-label={switchLanguageLabel}
        variant="outline"
        size="sm"
        boxSize="9"
        borderRadius="md"
        borderColor={border.default}
        bg={surface.base}
        color={text.primary}
        _hover={{ bg: icon.hover }}
        css={{ '& svg': { boxSize: '18px' } }}
        pointerEvents="auto"
        onClick={onSwitchLanguage}
      >
        <LuLanguages aria-hidden="true" />
      </IconButton>
    </Tooltip>
  );
}

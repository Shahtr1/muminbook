import { Tooltip } from '@muminbook/web/ui/tooltip';
import { documentTextColors } from '@muminbook/core';
import { Button, ColorPicker, Flex, parseColor } from '@chakra-ui/react';
import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { LuCheck } from 'react-icons/lu';

export function DocumentTextColorPicker({
  value,
  onChange,
}: {
  value?: string | null;
  onChange: (color: string | null) => void;
}) {
  const { colorMode } = useColorMode();
  const { border, surface, text } = useSemanticColors();
  const color = documentTextColors.find((choice) => choice.value === value);
  const swatch = (choice: (typeof documentTextColors)[number]) =>
    choice[colorMode === 'dark' ? 'dark' : 'light'];
  return (
    <Flex direction="column" gap="2" p="2" minW="180px">
      <ColorPicker.Root
        inline
        value={parseColor(color ? swatch(color) : '#000000')}
      >
        <ColorPicker.SwatchGroup flexWrap="wrap" gap="2">
          <Tooltip content="Default text color">
            <Button
              unstyled
              aria-label="Default text color"
              aria-pressed={!value}
              boxSize="7"
              flexShrink={0}
              borderRadius="sm"
              borderWidth="1px"
              borderColor={border.default}
              bg={text.primary}
              color={surface.content}
              display="flex"
              alignItems="center"
              justifyContent="center"
              focusVisibleRing="outside"
              onClick={() => onChange(null)}
            >
              {!value && <LuCheck size={16} aria-hidden="true" />}
            </Button>
          </Tooltip>
          {documentTextColors.map((choice) => (
            <Tooltip content={choice.label} key={choice.value}>
              <ColorPicker.SwatchTrigger
                value={swatch(choice)}
                aria-label={choice.label}
                aria-pressed={value === choice.value}
                position="relative"
                onClick={() => onChange(choice.value)}
              >
                <ColorPicker.Swatch value={swatch(choice)} />
                {value === choice.value && (
                  <Flex
                    position="absolute"
                    inset="0"
                    align="center"
                    justify="center"
                    color={surface.content}
                    pointerEvents="none"
                  >
                    <LuCheck size={16} aria-hidden="true" />
                  </Flex>
                )}
              </ColorPicker.SwatchTrigger>
            </Tooltip>
          ))}
        </ColorPicker.SwatchGroup>
      </ColorPicker.Root>
    </Flex>
  );
}

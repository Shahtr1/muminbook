import { Flex, RadioGroup, Text } from '@chakra-ui/react';
import { useSemanticColors } from '../theme/hooks/useSemanticColors';

export const XRadio = ({ value, label, hasError }) => {
  const { border } = useSemanticColors();
  const borderColor = hasError ? border.error : border.default;

  const borderWidth = hasError ? '2px' : '1px';

  return (
    <Flex
      width="100%"
      minW={0}
      borderWidth={borderWidth}
      borderStyle="solid"
      borderColor={borderColor}
      alignItems="center"
      height={{ base: '8', md: '10' }}
      borderRadius="sm"
      pl={{ base: '1', md: '2' }}
      pr={{ base: '3' }}
    >
      <RadioGroup.Item
        value={value}
        flexDirection="row-reverse"
        justifyContent="space-between"
        width="100%"
        gap={0}
      >
        <RadioGroup.ItemHiddenInput />
        <RadioGroup.ItemIndicator
          boxSize={3}
          borderWidth="2px"
          flexShrink={0}
          css={{
            _checked: {
              bg: { base: 'brand.500', _dark: 'brand.400' },
              borderColor: { base: 'brand.500', _dark: 'brand.400' },
              color: 'white',
            },
          }}
        />
        <RadioGroup.ItemText ml={2}>
          <Text fontSize="sm" fontWeight="normal" lineHeight={1.5}>
            {label}
          </Text>
        </RadioGroup.ItemText>
      </RadioGroup.Item>
    </Flex>
  );
};

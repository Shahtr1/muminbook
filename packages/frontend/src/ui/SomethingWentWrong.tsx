import { Alert, Flex, IconButton, Text } from '@chakra-ui/react';
import { RepeatIcon } from '@/ui/icons/chakraIcons';
import React from 'react';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
export const SomethingWentWrong = ({
  height = '100%',
  width = '100%',
  transparent = false,
  ...rest
}) => {
  const { text } = useSemanticColors();
  const handleRefresh = () => {
    window.location.reload();
  };

  const iconColor = text.primary;

  return (
    <Flex
      width={width}
      height={height}
      justify="center"
      align="center"
      {...rest}
    >
      <Alert.Root
        status="error"
        w="fit-content"
        flexDirection="column"
        alignItems="center"
        textAlign="center"
        p={6}
        bg={transparent ? 'transparent' : undefined}
      >
        <Alert.Indicator boxSize="24px" />
        <Alert.Title>
          <Text fontSize="lg" fontWeight="bold">
            Oops! Something went wrong.
          </Text>
        </Alert.Title>
        <Alert.Description mb={4}>
          <Text>Please try refreshing the page or check back later.</Text>
        </Alert.Description>

        <IconButton
          aria-label="Refresh Page"
          size="sm"
          variant="outline"
          color={iconColor}
          borderColor={iconColor}
          onClick={handleRefresh}
          _hover={{
            bg: 'transparent',
            color: iconColor,
            borderColor: iconColor,
          }}
          _focus={{
            bg: 'transparent',
            color: iconColor,
            borderColor: iconColor,
          }}
          _active={{
            bg: 'transparent',
            color: iconColor,
            borderColor: iconColor,
          }}
        >
          <RepeatIcon />
        </IconButton>
      </Alert.Root>
    </Flex>
  );
};

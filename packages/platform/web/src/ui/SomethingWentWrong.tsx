import {
  Alert,
  Flex,
  IconButton,
  Text,
  type FlexProps,
} from '@chakra-ui/react';
import { RepeatIcon } from './icons/chakraIcons';
import React from 'react';
import { useSemanticColors } from './theme/hooks/useSemanticColors';
export const SomethingWentWrong = ({
  height = '100%',
  width = '100%',
  transparent = false,
  onRetry,
  retryTarget = 'text',
  ...rest
}: FlexProps & {
  transparent?: boolean;
  onRetry?: () => void;
  retryTarget?: 'text' | 'page' | 'annotations' | 'downloads';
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
      overflowY={transparent ? 'auto' : undefined}
      {...rest}
    >
      <Alert.Root
        status="error"
        w="fit-content"
        flexDirection="column"
        alignItems="center"
        textAlign="center"
        p={transparent ? 2 : 6}
        gap={transparent ? 1 : undefined}
        my={transparent ? 'auto' : undefined}
        flexShrink={transparent ? 0 : undefined}
        bg={transparent ? 'transparent' : undefined}
      >
        <Alert.Indicator boxSize="24px" />
        <Alert.Title>
          <Text fontSize="lg" fontWeight="bold">
            Oops! Something went wrong.
          </Text>
        </Alert.Title>
        <Alert.Description mb={transparent ? 1 : 4}>
          <Text>
            {onRetry
              ? `Please try loading the ${retryTarget} again.`
              : 'Please try refreshing the page or check back later.'}
          </Text>
        </Alert.Description>

        <IconButton
          aria-label={onRetry ? `Retry loading ${retryTarget}` : 'Refresh Page'}
          size="sm"
          variant="outline"
          color={iconColor}
          borderColor={iconColor}
          onClick={onRetry ?? handleRefresh}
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

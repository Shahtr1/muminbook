import { Alert, Button, Flex, Text } from '@chakra-ui/react';
import { ArrowBackIcon } from '@muminbook/web/ui/icons/chakraIcons';
import { useNavigate } from 'react-router-dom';
import React from 'react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export const Forbidden = () => {
  const navigate = useNavigate();
  const { text } = useSemanticColors();
  const iconColor = text.primary;

  const handleGoBack = () => {
    navigate('/');
  };

  return (
    <Flex width="100%" height="100dvh" justify="center" align="center">
      <Alert.Root
        status="warning"
        w="fit-content"
        flexDirection="column"
        alignItems="center"
        textAlign="center"
        p={6}
      >
        <Alert.Indicator boxSize="24px" />
        <Alert.Title>
          <Text fontSize="lg" fontWeight="bold">
            Access Denied
          </Text>
        </Alert.Title>
        <Alert.Description mb={4}>
          <Text>You do not have permission to access this page.</Text>
        </Alert.Description>

        <Button
          size="sm"
          variant="outline"
          color={iconColor}
          borderColor={iconColor}
          onClick={handleGoBack}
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
          <ArrowBackIcon />
          Go to Homepage
        </Button>
      </Alert.Root>
    </Flex>
  );
};

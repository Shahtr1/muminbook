import { useEffect, useState } from 'react';
import { Alert, CloseButton } from '@chakra-ui/react';
import { WarningIcon } from '@/ui/icons/chakraIcons';

export const XAlert = ({
  message = 'Alert message',
  duration = 10000,
  status,
}) => {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShow(false), duration);
    return () => clearTimeout(timer);
  }, [duration]);

  if (!show) return null;

  return (
    <Alert.Root
      status={status}
      w="full"
      ps={4}
      pe={2.5}
      py={3}
      alignItems="center"
      color="inherit"
      gap={2}
      lineHeight="shorter"
      bg={
        status === 'error'
          ? { base: 'red.100', _dark: 'rgba(254, 178, 178, 0.16)' }
          : undefined
      }
    >
      {status === 'error' ? (
        <WarningIcon
          w={5}
          h={6}
          color={{ base: 'red.600', _dark: 'red.200' }}
          flexShrink={0}
        />
      ) : (
        <Alert.Indicator />
      )}
      <Alert.Content minW={0}>
        <Alert.Description overflowWrap="anywhere">{message}</Alert.Description>
      </Alert.Content>
      <CloseButton
        aria-label="Dismiss alert"
        size="xs"
        color="inherit"
        flexShrink={0}
        onClick={() => setShow(false)}
      />
    </Alert.Root>
  );
};

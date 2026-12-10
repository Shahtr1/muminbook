import { useEffect, useState } from 'react';
import { Alert, Box, CloseButton } from '@chakra-ui/react';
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
    <Box position="relative" zIndex="1000">
      <Alert.Root
        status={status}
        px={4}
        pr="32px"
        py={3}
        alignItems="center"
        color="inherit"
        gap={3}
        lineHeight={1}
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
        {message}
        <CloseButton
          position="absolute"
          right="10px"
          top="8px"
          boxSize={6}
          css={{ '& svg': { boxSize: '10px' } }}
          onClick={() => setShow(false)}
        />
      </Alert.Root>
    </Box>
  );
};

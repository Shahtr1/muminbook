import { Tooltip } from '@muminbook/web/ui/tooltip';
import { Box, Button, Flex, Text } from '@chakra-ui/react';
import useDeleteSession from './hooks/useDeleteSession';

const SessionCard = ({ session }) => {
  const { _id, createdAt, userAgent, email, isCurrent } = session;

  const { deleteSession, isPending } = useDeleteSession(_id);

  return (
    <Flex p={3} borderWidth="1px" borderRadius="md">
      <Box flex={1}>
        <Text color="gray.500" fontSize="sm">
          {email}
        </Text>
        <Text fontWeight="bold" fontSize="sm" mb={1}>
          {new Date(createdAt).toLocaleString('en-US')}
          {isCurrent && ' (current session)'}
        </Text>
        <Text color="gray.500" fontSize="xs">
          {userAgent}
        </Text>
      </Box>
      {!isCurrent && (
        <Tooltip content="Delete Session">
          <Button
            size="sm"
            variant="ghost"
            ml={4}
            alignSelf="center"
            fontSize="xl"
            color="red.400"
            aria-label="Delete Session"
            onClick={() => deleteSession()}
            loading={isPending}
          >
            &times;
          </Button>
        </Tooltip>
      )}
    </Flex>
  );
};
export default SessionCard;

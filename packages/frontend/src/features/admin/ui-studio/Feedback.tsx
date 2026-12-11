import { ProgressRing } from '@/features/dashboard/ProgressRing';
import { Loader } from '@muminbook/web/ui/Loader';
import { NoMatchingResults } from '@muminbook/web/ui/NoMatchingResults';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useToast } from '@muminbook/web/ui/toast/toast';
import { XAlert } from '@muminbook/web/ui/XAlert';
import {
  Button,
  Flex,
  Skeleton,
  SkeletonText,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useState } from 'react';

const statuses = ['success', 'info', 'warning', 'error'] as const;

export function AlertsAndToasts() {
  const toast = useToast();
  const [alert, setAlert] = useState<{
    status: (typeof statuses)[number];
    version: number;
  }>({ status: 'info', version: 0 });
  return (
    <Stack w="full" gap={3}>
      <Flex wrap="wrap" gap={2}>
        {statuses.map((status) => (
          <Button
            key={status}
            size="xs"
            variant="outline"
            onClick={() => setAlert({ status, version: alert.version + 1 })}
          >
            {status} alert
          </Button>
        ))}
      </Flex>
      <XAlert
        key={alert.version}
        status={alert.status}
        message={`This is a sample ${alert.status} alert.`}
        duration={60000}
      />
      <Flex wrap="wrap" gap={2}>
        {([...statuses, 'loading'] as const).map((status) => (
          <Button
            key={status}
            size="xs"
            variant="ghost"
            onClick={() =>
              toast({
                title: `Sample ${status} toast`,
                status,
                isClosable: true,
                duration: 4000,
              })
            }
          >
            {status} toast
          </Button>
        ))}
      </Flex>
    </Stack>
  );
}

export function LoadingStates() {
  const [loading, setLoading] = useState(true);
  const { brand, surface } = useSemanticColors();
  return (
    <Stack w="full" align="start" gap={4}>
      <Button size="sm" variant="outline" onClick={() => setLoading(!loading)}>
        {loading ? 'Finish sample loading' : 'Reload sample'}
      </Button>
      <Skeleton loading={loading} w="full" minH={10} p={2}>
        <Text>Study guide loaded.</Text>
      </Skeleton>
      {loading ? (
        <SkeletonText noOfLines={3} gap={2} w="full" />
      ) : (
        <Text fontSize="sm">Continue reading where you left off.</Text>
      )}
      {loading ? (
        <Loader width="4rem" height="4rem" />
      ) : (
        <ProgressRing
          value={75}
          size="4rem"
          thickness="5"
          color={brand.primary}
          trackColor={surface.subtle}
        >
          75%
        </ProgressRing>
      )}
    </Stack>
  );
}

export function EmptyAndError() {
  const [failed, setFailed] = useState(false);
  return (
    <Stack w="full" align="start" gap={3}>
      <Button size="sm" variant="outline" onClick={() => setFailed(!failed)}>
        {failed ? 'Show empty state' : 'Show error state'}
      </Button>
      {failed ? (
        <SomethingWentWrong height="auto" />
      ) : (
        <NoMatchingResults
          height="auto"
          title="No study notes found"
          description="Try a different search term."
        />
      )}
    </Stack>
  );
}

import { Alert, Button, Stack, Text } from '@chakra-ui/react';
import { useMutation } from '@tanstack/react-query';
import API from '@/lib/api/apiClient';

export function ProfileDownloads({
  deactivated = false,
}: {
  deactivated?: boolean;
}) {
  const download = useMutation({
    mutationFn: () =>
      API.get<Blob>(
        deactivated ? '/auth/deactivated/download' : '/user/account/download',
        { responseType: 'blob' }
      ),
    onSuccess: (data) => {
      const href = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = href;
      link.download = 'muminbook-data.json';
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 30_000);
    },
  });

  return (
    <Stack gap={2}>
      <Text>Save a copy of your account data as a JSON file.</Text>
      <Button
        alignSelf="start"
        variant="outline"
        loading={download.isPending}
        onClick={() => download.mutate()}
      >
        Download account data (JSON)
      </Button>
      {download.isError && (
        <Alert.Root status="error">
          <Alert.Indicator />
          <Alert.Title>
            Couldn’t download your data. Try again or sign in again.
          </Alert.Title>
        </Alert.Root>
      )}
    </Stack>
  );
}

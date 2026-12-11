import { Alert, Button, Stack, Text } from '@chakra-ui/react';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import API from '@/lib/api/apiClient';

export function ProfileDownloads({
  deactivated = false,
}: {
  deactivated?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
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
      <Text>
        Save a copy of your Explorer files, Suhuf pages, and other data you own.
      </Text>
      <Button
        alignSelf="start"
        variant="outline"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        Download your data
      </Button>
      {expanded && (
        <Stack gap={2}>
          <Text fontSize="sm">
            The JSON download includes your profile, Explorer file links and
            folder information, and Suhuf workspaces. Download files stored on
            other services from their original links.
          </Text>
          <Button
            alignSelf="start"
            size="sm"
            loading={download.isPending}
            onClick={() => download.mutate()}
          >
            Download account data (JSON)
          </Button>
          {!deactivated && (
            <Button alignSelf="start" size="sm" asChild variant="ghost">
              <Link to="/library/my-files">Open Explorer files</Link>
            </Button>
          )}
          {download.isError && (
            <Alert.Root status="error">
              <Alert.Indicator />
              <Alert.Title>
                Couldn’t download your data. Try again or sign in again.
              </Alert.Title>
            </Alert.Root>
          )}
        </Stack>
      )}
    </Stack>
  );
}

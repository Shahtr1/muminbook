import { Alert, Button, Stack, Text } from '@chakra-ui/react';
import { useMutation } from '@tanstack/react-query';
import API from '@/lib/api/apiClient';
import { androidDownloadNotification } from '@/app/platform/android/androidDownloadNotifications';
import { androidDocuments } from '@/app/platform/android/androidDocuments';
import { isAndroidApp } from '@/app/platform/platform';

export function ProfileDownloads({
  deactivated = false,
}: {
  deactivated?: boolean;
}) {
  const download = useMutation({
    mutationFn: async () => {
      const path = deactivated
        ? '/auth/deactivated/download'
        : '/user/account/download';
      if (!isAndroidApp) return API.get<Blob>(path, { responseType: 'blob' });

      const notification = androidDownloadNotification(
        'account-data',
        'Account data'
      );
      await notification.requestPermission();
      notification.progress();
      try {
        const data = await API.get<Blob>(path, {
          responseType: 'blob',
          onDownloadProgress: ({ progress }) => notification.progress(progress),
        });
        const { saved } = await androidDocuments.saveText({
          name: 'muminbook-data.json',
          mimeType: 'application/json',
          content: await data.text(),
        });
        notification.finish(
          saved,
          saved ? 'Download complete' : 'Download canceled'
        );
      } catch (error) {
        notification.finish(false);
        throw error;
      }
    },
    onSuccess: (data) => {
      if (!data) return;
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

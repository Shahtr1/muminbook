import { registerPlugin } from '@capacitor/core';
import {
  configureNativeDocumentExport,
  type NativeDocumentExport,
} from '@muminbook/web/files/documentExport';
import { androidDownloadNotification } from './androidDownloadNotifications';

export const androidDocuments = registerPlugin<
  Pick<NativeDocumentExport, 'printPdf'> & {
    saveText(options: {
      name: string;
      mimeType?: string;
      content: string;
    }): Promise<{ saved: boolean }>;
  }
>('DocumentExport');

export function configureAndroidDocumentExport() {
  configureNativeDocumentExport({
    async saveText(options) {
      const notification = androidDownloadNotification(
        'document-export',
        options.name
      );
      await notification.requestPermission();
      try {
        notification.progress();
        const { saved } = await androidDocuments.saveText(options);
        notification.finish(
          saved,
          saved ? 'Download complete' : 'Download canceled'
        );
      } catch (error) {
        notification.finish(false);
        throw error;
      }
    },
    printPdf: (options) => androidDocuments.printPdf(options),
  });
}

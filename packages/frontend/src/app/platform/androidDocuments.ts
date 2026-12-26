import { registerPlugin } from '@capacitor/core';
import type { NativeDocumentExport } from '@muminbook/web/files/documentExport';

export const androidDocuments = registerPlugin<
  Pick<NativeDocumentExport, 'printPdf'> & {
    saveText(options: {
      name: string;
      mimeType?: string;
      content: string;
    }): Promise<{ saved: boolean }>;
  }
>('DocumentExport');

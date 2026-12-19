export interface NativeDocumentExport {
  saveText(options: { name: string; content: string }): Promise<void>;
  printPdf(options: { name: string; html: string }): Promise<void>;
}

let nativeExport: NativeDocumentExport | undefined;

export function configureNativeDocumentExport(handler: NativeDocumentExport) {
  nativeExport = handler;
}

export function getNativeDocumentExport() {
  return nativeExport;
}

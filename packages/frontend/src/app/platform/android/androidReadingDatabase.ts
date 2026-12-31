import { registerPlugin } from '@capacitor/core';

const storage = registerPlugin<{
  read(options: { key: string }): Promise<{ data?: string }>;
  write(options: { key: string; data: string }): Promise<void>;
  removePrefix(options: { prefix: string }): Promise<void>;
  removeBook(options: { source: string; workspace: string }): Promise<void>;
}>('OfflineReading');

export async function readAndroidReadingData<T>(key: string) {
  const { data } = await storage.read({ key });
  return data === undefined ? undefined : (JSON.parse(data) as T);
}

export function writeAndroidReadingData(key: string, data: unknown) {
  return storage.write({ key, data: JSON.stringify(data) });
}

export function removeAndroidReadingData(prefix: string) {
  return storage.removePrefix({ prefix });
}

export function removeAndroidReadingBook(source: string, workspace: unknown) {
  return storage.removeBook({ source, workspace: JSON.stringify(workspace) });
}

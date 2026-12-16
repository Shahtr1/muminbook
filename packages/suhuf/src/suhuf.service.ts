import type { Suhuf, SuhufConfig } from './types';
import API from '@muminbook/web/transport';
import type { QuranDivisionColors, QuranRecordingSetId } from '@muminbook/core';

export type QuranReadingPreferences = Partial<QuranDivisionColors> & {
  recordingSetId?: QuranRecordingSetId;
};

export const createSuhuf = (data?: { title?: string }) =>
  API.post<{ suhufId: string; windowId: string }>('/suhuf', data);
export const getSuhuf = (id: string) => API.get<Suhuf>(`/suhuf/${id}`);
export const renameSuhuf = (data: { id: string; title: string }) =>
  API.patch(`/suhuf/${data.id}/rename`, data);
export const updateSuhufConfig = (id: string, data: SuhufConfig) =>
  API.patch<Suhuf>(`/suhuf/${id}/config`, data);
export const getQuranReadingPreferences = () =>
  API.get<QuranReadingPreferences>('/suhuf/quran-reading-preferences');
export const saveQuranReadingPreferences = (colors: QuranReadingPreferences) =>
  API.patch<QuranReadingPreferences>(
    '/suhuf/quran-reading-preferences',
    colors
  );

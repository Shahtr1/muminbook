import type { QuranStructure } from '@muminbook/shared';
import API from '@/lib/api/apiClient';

export const getQuranStructure = () =>
  API.get<QuranStructure>(`/readings/quran-structure`);

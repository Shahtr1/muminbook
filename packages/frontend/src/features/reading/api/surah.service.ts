import type { Surah } from '@/features/reading/types';
import API from '@/lib/api/apiClient';

export const getSurahs = () => API.get<Surah[]>(`/surahs`);

import type { Juz } from '@/features/reading/types';
import API from '@/lib/api/apiClient';

export const getJuz = () => API.get<Juz[]>(`/juz`);

import type { Surah } from '../types';
import API from '../../transport';

export const getSurahs = () => API.get<Surah[]>(`/books/surahs`);

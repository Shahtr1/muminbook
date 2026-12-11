import type { Juz } from '../types';
import API from '../../transport';

export const getJuz = () => API.get<Juz[]>(`/books/juz`);

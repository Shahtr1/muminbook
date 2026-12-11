import type { QuranStructure } from '@muminbook/core';
import API from '../../transport';

export const getQuranStructure = () =>
  API.get<QuranStructure>(`/readings/quran-structure`);

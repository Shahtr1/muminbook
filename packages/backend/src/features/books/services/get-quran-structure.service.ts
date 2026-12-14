import { requireActiveQuranDataset } from './get-active-quran-dataset.service.js';

export async function getQuranStructureCounts() {
  const { counts } = await requireActiveQuranDataset();
  return counts;
}

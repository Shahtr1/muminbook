import type {
  FamilyTreeHandle,
  FamilyTreeMember,
} from '@/features/family-tree/types';
import { nodePositions } from '@/features/family-tree/nodePositions';
import { prophetIds } from './referenceEntries';

export const createFamilyTree = (
  tree: FamilyTreeMember[] = [],
  openProphet?: (id: string, trigger: HTMLElement) => void
) =>
  tree.map(
    ({
      _id: id,
      uuid,
      biblicalName,
      islamicName,
      arabicName,
      lineages,
      parents,
      label,
    }) => ({
      id,
      data: {
        uuid,
        biblicalName,
        islamicName,
        arabicName,
        label,
        lineages,
        handles: [] as FamilyTreeHandle[],
        openProphet,
      },
      position: nodePositions[uuid] || { x: 0, y: 0 },
      type: prophetIds.has(uuid)
        ? 'prophet'
        : caliphs.includes(uuid)
          ? 'caliph'
          : banners.includes(uuid)
            ? 'banner'
            : flags.includes(uuid)
              ? 'flag'
              : 'text',
      parents,
    })
  );

const flags = ['abbasid', 'umayyad'];
const banners = ['qurayshtribe', 'banuisrael'];

const caliphs = ['abubakr', 'umar', 'uthman', 'ali'];

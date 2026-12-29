import { useQuery } from '@tanstack/react-query';
import { getFamilyTree } from '@/features/family-tree/family-tree.service';
import type { FamilyTreeMember } from './types';

export const FAMILY_TREE = 'family_tree';
const emptyFamilyTree: FamilyTreeMember[] = [];

const useFamilyTree = (opts = {}) => {
  const { data: familyTree = emptyFamilyTree, ...rest } = useQuery({
    queryKey: [FAMILY_TREE],
    queryFn: getFamilyTree,
    staleTime: 60_000,
    ...opts,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: false,
  });

  return { familyTree, ...rest };
};

export default useFamilyTree;

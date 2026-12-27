import { useQuery } from '@tanstack/react-query';
import { getFamilyTree } from '@/features/family-tree/family-tree.service';

export const FAMILY_TREE = 'family_tree';

const useFamilyTree = (opts = {}) => {
  const { data: familyTree = [], ...rest } = useQuery({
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

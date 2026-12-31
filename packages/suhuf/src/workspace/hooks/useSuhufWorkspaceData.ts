import { useJuz } from '@muminbook/web/reading/hooks/useJuz';
import { useQuranStructure } from '@muminbook/web/reading/hooks/useQuranStructure';
import {
  useHizb,
  useManzil,
  useRuku,
} from '@muminbook/web/reading/hooks/useSecondaryDivision';
import { useSurahs } from '@muminbook/web/reading/hooks/useSurahs';
import { useSuhuf } from '../../hooks/useSuhuf';
import { getVisibleWorkspacePanels } from '../workspaceTabs';

export function useSuhufWorkspaceData(suhufId: string | undefined) {
  const {
    data: suhuf,
    isPending: isSuhufLoading,
    isError: isSuhufError,
  } = useSuhuf(suhufId);

  const {
    quranStructure,
    isPending: isStructureLoading,
    isError: isStructureError,
  } = useQuranStructure();

  const {
    surahs,
    isPending: isSurahsLoading,
    isError: isSurahsError,
  } = useSurahs();

  const { juzList, isPending: isJuzLoading, isError: isJuzError } = useJuz();

  const { manzils } = useManzil(quranStructure?.manzil ?? []);
  const { hizbs } = useHizb(quranStructure?.hizb ?? []);
  const { rukus } = useRuku(quranStructure?.ruku ?? []);
  const config = suhuf?.config;
  const hasReadingPane = getVisibleWorkspacePanels(
    config,
    suhuf?.unavailableFileIds
  )
    .slice(0, config?.layout?.isSplit ? 2 : 1)
    .some(({ fileType }) => fileType === 'reading');

  if (
    isSuhufLoading ||
    (hasReadingPane && (isSurahsLoading || isJuzLoading || isStructureLoading))
  )
    return { status: 'loading' } as const;

  if (
    isSuhufError ||
    (hasReadingPane && (isSurahsError || isJuzError || isStructureError))
  )
    return { status: 'error' } as const;

  return {
    status: 'ready',
    suhuf,
    surahs,
    juzList,
    manzils,
    hizbs,
    rukus,
    quranStructure,
  } as const;
}

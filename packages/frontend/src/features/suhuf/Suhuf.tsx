import { Loader } from '@/ui/Loader';
import { SomethingWentWrong } from '@/ui/SomethingWentWrong';

import { useSuhuf } from '@/features/suhuf/hooks/useSuhuf';
import { useReadings } from '@/features/reading/hooks/useReadings';
import { SuhufProvider } from '@/features/suhuf/SuhufWorkspaceContext';
import { SuhufContent } from '@/features/suhuf/components/SuhufContent';
import { useSurahs } from '@/features/reading/hooks/useSurahs';
import { useJuz } from '@/features/reading/hooks/useJuz';
import {
  useHizb,
  useManzil,
  useRuku,
} from '@/features/reading/hooks/useSecondaryDivision';
import { useQuranStructure } from '@/features/reading/hooks/useQuranStructure';
import type { SuhufPresentation } from '@/features/suhuf/types';

export const Suhuf = ({
  suhufId,
  renderHeader,
  workspaceHeight = '100%',
  onOpenNewSuhuf,
  onSuhufRenamed,
}: SuhufPresentation & { suhufId: string | undefined }) => {
  const {
    data: suhuf,
    isPending: isSuhufLoading,
    isError: isSuhufError,
  } = useSuhuf(suhufId);

  const {
    readings,
    isPending: isReadingsLoading,
    isError: isReadingsError,
  } = useReadings();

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

  if (
    isSuhufLoading ||
    isReadingsLoading ||
    isSurahsLoading ||
    isJuzLoading ||
    isStructureLoading
  )
    return <Loader height={workspaceHeight} />;

  if (
    isSuhufError ||
    isReadingsError ||
    isSurahsError ||
    isJuzError ||
    isStructureError
  )
    return <SomethingWentWrong height={workspaceHeight} />;

  return (
    <SuhufProvider
      suhuf={suhuf}
      surahs={surahs}
      juzList={juzList}
      manzils={manzils}
      hizbs={hizbs}
      rukus={rukus}
      quranStructure={quranStructure}
    >
      <SuhufContent
        readings={readings}
        renderHeader={renderHeader}
        workspaceHeight={workspaceHeight}
        onOpenNewSuhuf={onOpenNewSuhuf}
        onSuhufRenamed={onSuhufRenamed}
      />
    </SuhufProvider>
  );
};

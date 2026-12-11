import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';

import { useSuhuf } from './hooks/useSuhuf';
import { useReadings } from '@muminbook/web/reading/hooks/useReadings';
import { SuhufProvider } from './SuhufWorkspaceContext';
import { SuhufContent } from './components/SuhufContent';
import { useSurahs } from '@muminbook/web/reading/hooks/useSurahs';
import { useJuz } from '@muminbook/web/reading/hooks/useJuz';
import {
  useHizb,
  useManzil,
  useRuku,
} from '@muminbook/web/reading/hooks/useSecondaryDivision';
import { useQuranStructure } from '@muminbook/web/reading/hooks/useQuranStructure';
import type { SuhufPresentation } from './types';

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
      key={suhuf._id}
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
import './split.css';

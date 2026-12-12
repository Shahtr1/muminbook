import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';

import { useSuhuf } from './hooks/useSuhuf';
import { useBooks } from '@muminbook/web/reading/hooks/useBooks';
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
  onFocusModeChange,
}: SuhufPresentation & { suhufId: string | undefined }) => {
  const {
    data: suhuf,
    isPending: isSuhufLoading,
    isError: isSuhufError,
  } = useSuhuf(suhufId);

  const { isPending: isBooksLoading, isError: isBooksError } = useBooks();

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
    isBooksLoading ||
    isSurahsLoading ||
    isJuzLoading ||
    isStructureLoading
  )
    return <Loader height={workspaceHeight} />;

  if (
    isSuhufError ||
    isBooksError ||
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
        renderHeader={renderHeader}
        workspaceHeight={workspaceHeight}
        onOpenNewSuhuf={onOpenNewSuhuf}
        onSuhufRenamed={onSuhufRenamed}
        onFocusModeChange={onFocusModeChange}
      />
    </SuhufProvider>
  );
};

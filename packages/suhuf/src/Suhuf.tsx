import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';

import { useSuhuf } from './hooks/useSuhuf';
import { SuhufProvider } from './workspace/SuhufWorkspaceContext';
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
import { getVisibleWorkspacePanels } from './workspace/workspaceTabs';

export const Suhuf = ({
  suhufId,
  renderHeader,
  renderTabBarActions,
  workspaceHeight = '100%',
  onOpenNewSuhuf,
  onOpenExistingSuhuf,
  onSuhufRenamed,
  onFocusModeChange,
  onQuranReciterChanged,
  recitationPlayer,
}: SuhufPresentation & { suhufId: string | undefined }) => {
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
    return <Loader height={workspaceHeight} />;

  if (
    isSuhufError ||
    (hasReadingPane && (isSurahsError || isJuzError || isStructureError))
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
      onQuranReciterChanged={onQuranReciterChanged}
      onOpenExistingSuhuf={onOpenExistingSuhuf}
    >
      <SuhufContent
        renderHeader={renderHeader}
        renderTabBarActions={renderTabBarActions}
        workspaceHeight={workspaceHeight}
        onOpenNewSuhuf={onOpenNewSuhuf}
        onSuhufRenamed={onSuhufRenamed}
        onFocusModeChange={onFocusModeChange}
        recitationPlayer={recitationPlayer}
      />
    </SuhufProvider>
  );
};

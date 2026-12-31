import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { SuhufContent } from './components/SuhufContent';
import type { SuhufPresentation } from './types';
import { suhufBookReaders } from './workspace/suhufBookReaders';
import { SuhufWorkspaceProvider } from './workspace/SuhufWorkspaceProvider';
import { useSuhufWorkspaceData } from './workspace/hooks/useSuhufWorkspaceData';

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
  const data = useSuhufWorkspaceData(suhufId);
  if (data.status === 'loading') return <Loader height={workspaceHeight} />;
  if (data.status === 'error')
    return <SomethingWentWrong height={workspaceHeight} />;

  const { suhuf, surahs, juzList, manzils, hizbs, rukus, quranStructure } =
    data;
  return (
    <SuhufWorkspaceProvider
      key={suhuf._id}
      suhuf={suhuf}
      bookReaderStrategies={suhufBookReaders}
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
    </SuhufWorkspaceProvider>
  );
};

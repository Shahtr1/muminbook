import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useSuhufWorkspaceContext } from '../../../workspace/hooks/useSuhufWorkspaceContext';
import { useBookPaneState } from './hooks/useBookPaneState';
import type { BookPaneProps } from './workspacePaneTypes';

export function WorkspaceBookPane(props: BookPaneProps) {
  const { bookReaderStrategies } = useSuhufWorkspaceContext();
  const { panel, source, onDestinationSelect } = props;
  const reader = useBookPaneState(panel, source, Boolean(onDestinationSelect));
  if (!onDestinationSelect) {
    if (reader.bookMarkers.failed || reader.bookmarkError)
      return (
        <SomethingWentWrong
          onRetry={() => {
            if (reader.bookMarkers.failed) reader.bookMarkers.retry();
            if (reader.bookmarkError) void reader.retryBookmarks();
          }}
        />
      );
    if (reader.bookMarkers.pending || reader.isPending)
      return <Loader role="status" aria-label="Loading reading annotations" />;
  }
  const readerProps = { ...props, reader };

  for (const renderBookReader of bookReaderStrategies) {
    const content = renderBookReader(readerProps);
    if (content) return content;
  }
  return <SomethingWentWrong flex="1" minH={0} minW={0} />;
}

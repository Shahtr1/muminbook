import { isHadithCollection } from '@muminbook/core';
import { WorkspaceHadithPane } from './WorkspaceHadithPane';
import { WorkspaceQuranPane } from './WorkspaceQuranPane';
import { useBookPaneState } from './hooks/useBookPaneState';
import type { BookPaneProps } from './workspacePaneTypes';

export function WorkspaceBookPane(props: BookPaneProps) {
  const { panel, source, onDestinationSelect } = props;
  const reader = useBookPaneState(panel, source, Boolean(onDestinationSelect));

  if (isHadithCollection(source)) {
    return <WorkspaceHadithPane {...props} source={source} reader={reader} />;
  }

  return <WorkspaceQuranPane {...props} reader={reader} />;
}

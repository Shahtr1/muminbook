import { Flex } from '@chakra-ui/react';
import { type HadithLanguage, type QuranDivisionColors } from '@muminbook/core';
import { useBooks } from '@muminbook/web/reading/hooks/useBooks';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { eligibleConnectionBooks } from '../../../connections/connections';
import {
  citationQueryKey,
  getPassageCitation,
} from '../../../services/suhuf.service';
import type { SuhufPanel } from '../../../types';
import { useSuhufWorkspaceContext } from '../../../workspace/hooks/useSuhufWorkspaceContext';
import { LinkDestinationControls } from '../LinkDestinationControls';
import { WorkspacePaneContent } from './WorkspacePaneContent';

export function BookLinkDestinationPane({
  panel,
  width,
  divisionColors,
}: {
  panel: SuhufPanel;
  width: number;
  divisionColors: QuranDivisionColors;
}) {
  const { sourceLink, finishSourceLink } = useSuhufWorkspaceContext();
  const { books } = useBooks();
  const [requestedSource, setRequestedSource] = useState<string>();
  const [selected, setSelected] = useState<{
    source: string;
    uuid: number;
    language?: HadithLanguage;
  }>();
  // Selection previews do not create or replace saved pane tabs.
  const available = eligibleConnectionBooks(books);
  const source =
    available.find((book) => book.uuid === (requestedSource ?? panel.source))
      ?.uuid ?? available[0]?.uuid;
  const uuid = selected?.source === source ? selected?.uuid : undefined;
  const result = useQuery({
    queryKey: [...citationQueryKey, source, uuid, selected?.language],
    queryFn: ({ signal }) =>
      getPassageCitation(source!, uuid!, signal, selected?.language),
    enabled: Boolean(source && uuid),
    retry: false,
  });
  return (
    <Flex direction="column" flex="1" minH="0" minW="0">
      <LinkDestinationControls
        sources={available}
        source={source}
        selectedText={sourceLink?.text}
        limitMessage={
          panel.activeTabId
            ? 'The selected book temporarily takes the place of this pane’s active tab.'
            : undefined
        }
        status={
          result.isError
            ? 'Couldn’t verify the passage.'
            : (result.data?.citation.label ??
              (uuid
                ? 'Checking passage…'
                : 'Select text in the book to choose its passage.'))
        }
        canAdd={Boolean(result.data && !result.isError)}
        onSourceChange={(next) => {
          setRequestedSource(next);
          setSelected(undefined);
        }}
        onRetry={result.isError ? () => void result.refetch() : undefined}
        onAdd={() => {
          if (result.data) finishSourceLink(result.data.citation);
        }}
        onCancel={() => finishSourceLink()}
      />
      {source && (
        <WorkspacePaneContent
          key={source}
          panel={
            source === panel.source && panel.fileType === 'reading'
              ? panel
              : {
                  direction: panel.direction,
                  active: false,
                  fileType: 'reading',
                  source,
                }
          }
          width={width}
          divisionColors={divisionColors}
          onDestinationSelect={(passage, language) =>
            setSelected({ source, uuid: passage.uuid, language })
          }
        />
      )}
    </Flex>
  );
}

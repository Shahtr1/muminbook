import {
  Box,
  Button,
  Checkbox,
  Flex,
  Input,
  Popover,
  Portal,
  Stack,
  Tabs,
  Text,
  useTabsContext,
} from '@chakra-ui/react';
import { useBooks } from '@muminbook/web/reading/hooks/useBooks';
import { isQuranReadingSource } from '@muminbook/web/reading/api/readingPagesOptions';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { useState } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import {
  connectionId,
  eligibleConnectionBooks,
  maxConnectionTabs,
} from '../../connections';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import type { ConnectionSource, SuhufPosition } from '../../types';
import {
  AllConnectionsIcon,
  ConnectionBookIcon,
  ConnectionFolderIcon,
  ConnectionPlayIcon,
} from '../icons/ConnectionIcons';

const categories = [
  { value: 'all', label: 'All connections', Icon: AllConnectionsIcon },
  { value: 'books', label: 'Books', Icon: ConnectionBookIcon },
  { value: 'files', label: 'My Files', Icon: ConnectionFolderIcon },
];

function ReplaceConnectionSources({
  destination,
  onClose,
}: {
  destination: { source: ConnectionSource; position: SuhufPosition };
  onClose: () => void;
}) {
  const { layout, openConnection } = useSuhufWorkspaceContext();
  const [closed, setClosed] = useState<string[]>([]);
  const tabs = layout.connectionTabs ?? [];
  const retained = tabs.filter((tab) => !closed.includes(connectionId(tab)));
  const canOpen =
    retained.some(
      (tab) => connectionId(tab) === connectionId(destination.source)
    ) || retained.length < maxConnectionTabs;
  return (
    <XModal
      isOpen
      title="Choose sources to close"
      onClose={onClose}
      footer={
        <Flex gap="2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!canOpen}
            onClick={() => {
              if (
                openConnection(destination.source, destination.position, closed)
              )
                onClose();
            }}
          >
            Replace and open
          </Button>
        </Flex>
      }
    >
      <Stack gap="3">
        <Text>Uncheck sources to make room for {destination.source.name}.</Text>
        {tabs.map((tab) => {
          const id = connectionId(tab);
          return (
            <Checkbox.Root
              key={id}
              checked={!closed.includes(id)}
              onCheckedChange={({ checked }) =>
                setClosed((current) =>
                  checked
                    ? current.filter((item) => item !== id)
                    : [...current, id]
                )
              }
            >
              <Checkbox.HiddenInput />
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Checkbox.Label>{tab.name}</Checkbox.Label>
            </Checkbox.Root>
          );
        })}
      </Stack>
    </XModal>
  );
}

function ConnectionCategory({
  value,
  label,
  Icon,
}: (typeof categories)[number]) {
  const triggerId = useTabsContext().getTriggerProps({ value }).id;
  return (
    <Tooltip ids={{ trigger: triggerId }} content={label}>
      <Tabs.Trigger value={value} aria-label={label} flex="1">
        <Icon aria-hidden="true" />
      </Tabs.Trigger>
    </Tooltip>
  );
}

export function PassageConnectionsContent({
  books,
  play,
  onChoose,
}: {
  books: BookCatalogEntry[];
  play?: () => void;
  onChoose: (source: ConnectionSource) => void;
}) {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const input = useWindowInputAppearance();
  const results = books.filter((book) =>
    book.label.toLowerCase().includes(query.toLowerCase())
  );
  return (
    <Popover.Body
      display="flex"
      flexDirection="column"
      minH={0}
      gap="2"
      maxH="calc(var(--available-height) - 16px)"
    >
      {play && (
        <Button size="sm" variant="ghost" justifyContent="start" onClick={play}>
          <ConnectionPlayIcon aria-hidden="true" />
          Play ayah
        </Button>
      )}
      <Input
        {...input}
        aria-label="Search connections"
        placeholder="Search connections"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <Tabs.Root
        value={category}
        onValueChange={({ value }) => setCategory(value)}
        variant="line"
        size="sm"
        display="flex"
        flexDirection="column"
        minH={0}
        flex="1"
      >
        <Tabs.List aria-label="Connection categories">
          {categories.map((item) => (
            <ConnectionCategory key={item.value} {...item} />
          ))}
        </Tabs.List>
        <Box maxH="40dvh" minH={0} flex="1" overflowY="auto" pt="2">
          {category !== 'files' && results.length ? (
            <Stack gap="1">
              <Text fontSize="xs" fontWeight="semibold">
                Books
              </Text>
              {results.map((book) => (
                <Button
                  key={book.uuid}
                  size="sm"
                  variant="ghost"
                  h="auto"
                  py="2"
                  justifyContent="start"
                  whiteSpace="normal"
                  textAlign="start"
                  onClick={() =>
                    onChoose({
                      kind: 'book',
                      source: book.uuid,
                      name: book.label,
                    })
                  }
                >
                  <ConnectionBookIcon aria-hidden="true" />
                  <Box>
                    <Text>{book.label}</Text>
                    <Text fontSize="xs">
                      {book.sourceMetadata?.resourceGroup === 'tafsirs'
                        ? 'Commentary on this ayah'
                        : 'Same ayah'}{' '}
                      (1 match)
                    </Text>
                  </Box>
                </Button>
              ))}
            </Stack>
          ) : (
            <Text fontSize="sm" py="3" role="status">
              No connections found.
            </Text>
          )}
        </Box>
      </Tabs.Root>
    </Popover.Body>
  );
}

function SelectionConnections() {
  const {
    connectionSelection: selection,
    connectionPopoverOpen,
    setConnectionPopoverOpen,
    openConnection,
  } = useSuhufWorkspaceContext();
  const { books } = useBooks();
  const [replacement, setReplacement] = useState<{
    source: ConnectionSource;
    position: SuhufPosition;
  }>();
  const origin = books.find((book) => book.uuid === selection?.source);
  const results =
    selection?.passage &&
    isQuranReadingSource(selection.source) &&
    origin?.sourceMetadata?.provider === 'quran-foundation'
      ? eligibleConnectionBooks(books).filter(
          (book) =>
            book.uuid !== selection.source &&
            book.sourceMetadata?.provider === origin.sourceMetadata?.provider
        )
      : [];
  function choose(source: ConnectionSource) {
    if (!selection?.passage) return;
    const position = {
      id: `ayah-${selection.passage.uuid}`,
      uuid: selection.passage.uuid,
      word: 0,
      offset: 0,
    };
    if (!openConnection(source, position)) {
      setConnectionPopoverOpen(false);
      setReplacement({ source, position });
    }
  }
  return (
    <>
      <Popover.Root
        open={connectionPopoverOpen && Boolean(selection?.rect)}
        onOpenChange={({ open }) => setConnectionPopoverOpen(open)}
        autoFocus={false}
        positioning={{
          placement: 'bottom-start',
          getAnchorRect: () => selection?.rect ?? null,
          gutter: 6,
        }}
      >
        <Portal>
          <Popover.Positioner>
            <XPopoverContent
              aria-label="Passage connections"
              w="min(340px, calc(100vw - 24px))"
              maxH="min(70dvh, var(--available-height))"
              showArrow
            >
              <PassageConnectionsContent
                books={results}
                play={
                  selection?.play
                    ? () => {
                        selection.play?.();
                        setConnectionPopoverOpen(false);
                      }
                    : undefined
                }
                onChoose={choose}
              />
            </XPopoverContent>
          </Popover.Positioner>
        </Portal>
      </Popover.Root>
      {replacement && (
        <ReplaceConnectionSources
          destination={replacement}
          onClose={() => setReplacement(undefined)}
        />
      )}
    </>
  );
}

export function PassageConnectionsPopover() {
  const { connectionSelection } = useSuhufWorkspaceContext();
  return (
    <SelectionConnections
      key={
        connectionSelection
          ? `${connectionSelection.source}:${connectionSelection.passage?.uuid}:${connectionSelection.rect?.x}:${connectionSelection.rect?.y}`
          : 'none'
      }
    />
  );
}

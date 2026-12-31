import { Box, Flex, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { bookCatalogOptions } from '@muminbook/web/reading/hooks/useBooks';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import {
  FileTree,
  type FileTreeFolderContentsProps,
} from '@muminbook/web/ui/file-tree/FileTree';
import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { suhufColors } from '../../suhufColors';
import {
  suhufFileTreeAppearance,
  suhufWindowAppearance,
} from '../../suhufIdentity';
import { WorkspaceSidebarHeading } from './WorkspaceSidebarHeading';
import { SuhufLibraryBooks } from './LibrarySidebarContent';
import { LibraryHeadingIcon } from '../icons/LibraryHeadingIcon';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { PersonalFilesHeading } from './PersonalFilesHeading';
import { PersonalFileSearchResults } from './PersonalFileSearchResults';
import {
  WorkspaceSidebarRail,
  type WorkspaceSidebarSection,
} from './WorkspaceSidebarRail';

type PreviewEntry = {
  _id: string;
  name: string;
  type: 'file' | 'folder';
  fileFormat?: 'document';
};

const folders: Record<string, PreviewEntry[]> = {
  'my-files': [
    { _id: 'study', name: 'Quran study', type: 'folder' },
    {
      _id: 'reading',
      name: 'Reading plan',
      type: 'file',
      fileFormat: 'document',
    },
    {
      _id: 'questions',
      name: 'Questions for my teacher',
      type: 'file',
      fileFormat: 'document',
    },
  ],
  'my-files/Quran%20study': [
    {
      _id: 'patience',
      name: 'Ayat about patience and the questions for our next study session',
      type: 'file',
      fileFormat: 'document',
    },
    { _id: 'sources', name: 'Sources', type: 'file', fileFormat: 'document' },
  ],
  books: [
    {
      _id: 'quran',
      name: 'The Holy Quran',
      type: 'file',
      fileFormat: 'document',
    },
    {
      _id: 'translation',
      name: 'Sahih International',
      type: 'file',
      fileFormat: 'document',
    },
  ],
};

function PreviewContents({
  path,
  children,
}: FileTreeFolderContentsProps<PreviewEntry>) {
  return children({ resources: path ? (folders[path] ?? []) : [] });
}

async function searchPreviewFiles(query: string) {
  const search = createNameSearch(query);
  const matches = Object.entries(folders)
    .filter(([path]) => path.startsWith('my-files'))
    .flatMap(([path, entries]) =>
      entries
        .filter(({ name }) => search.matches(name))
        .map((entry) => ({
          ...entry,
          path: `${decodeURIComponent(path)}/${entry.name}`,
        }))
    );
  return { matches, hasMore: false };
}

export function SuhufSidebarRailPreview() {
  const [openSection, setOpenSection] = useState<
    WorkspaceSidebarSection | undefined
  >('library');

  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Flex h="164px">
        <WorkspaceSidebarRail
          openSection={openSection}
          selectedSection={openSection}
          onSelect={(section) =>
            setOpenSection((current) =>
              current === section ? undefined : section
            )
          }
        />
      </Flex>
    </WindowAppearanceContext.Provider>
  );
}

export function SuhufTreePreview() {
  const [selected, setSelected] = useState<PreviewEntry>();
  const [selectedPath, setSelectedPath] = useState<string>();
  const [actionLabel, setActionLabel] = useState<string>();
  const [activeBook, setActiveBook] = useState('quran');
  const [search, setSearch] = useState<string>();
  const [bookClient] = useState(() => {
    const client = new QueryClient();
    client.setQueryData(
      bookCatalogOptions.queryKey,
      folders.books.map(({ _id, name }, order): BookCatalogEntry => ({
        _id,
        uuid: _id,
        label: name,
        order,
        author: '',
        coverColor: '',
        description: '',
        image: '',
        pageText: '',
        createdAt: '',
      }))
    );
    return client;
  });
  const resetSelection = () => {
    setSelected(undefined);
    setSelectedPath(undefined);
  };
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Flex wrap="wrap" align="start" gap={3}>
        <Box
          w="210px"
          maxW="full"
          minW="112px"
          resize="horizontal"
          overflow="hidden"
          p={2}
          bg={{
            base: suhufColors.frame.light,
            _dark: suhufColors.frame.dark,
          }}
        >
          <PersonalFilesHeading
            selected={selected && { ...selected, pinned: false }}
            onSelectRoot={resetSelection}
            onAction={(_, label) => setActionLabel(label)}
            searchValue={search}
            onSearchChange={setSearch}
          />
          <ScrollFade
            h="118px"
            viewportProps={{ className: suhufScrollbarClassName }}
            contentProps={{
              minH: 'full',
              onClick: (event) => {
                if (event.target === event.currentTarget) resetSelection();
              },
            }}
          >
            {search?.trim() ? (
              <PersonalFileSearchResults
                query={search}
                search={searchPreviewFiles}
                onChoose={(item) => {
                  setSelected(item);
                  setSelectedPath(
                    item.path.split('/').map(encodeURIComponent).join('/')
                  );
                  setSearch(undefined);
                }}
              />
            ) : (
              <FileTree
                showRoot={false}
                appearance={suhufFileTreeAppearance}
                activeFileId={
                  selected?.type === 'file' ? selected._id : undefined
                }
                activePath={selectedPath}
                revealPath={selectedPath ?? 'my-files'}
                onSelectFolderEntry={(folder, parentPath) => {
                  setSelected(folder);
                  setSelectedPath(
                    `${parentPath}/${encodeURIComponent(folder.name)}`
                  );
                }}
                onSelectFile={(file) => {
                  setSelected(file);
                  setSelectedPath(undefined);
                }}
                FolderContents={PreviewContents}
              />
            )}
          </ScrollFade>
          {actionLabel && (
            <Text role="status" fontSize="text12">
              {actionLabel} selected.
            </Text>
          )}
        </Box>
        <Box
          p={2}
          w="210px"
          bg={{ base: suhufColors.frame.light, _dark: suhufColors.frame.dark }}
        >
          <WorkspaceSidebarHeading
            title="Library"
            icon={<LibraryHeadingIcon />}
          />
          <QueryClientProvider client={bookClient}>
            <SuhufLibraryBooks
              activeBookId={activeBook}
              onSelect={setActiveBook}
            />
          </QueryClientProvider>
        </Box>
      </Flex>
    </WindowAppearanceContext.Provider>
  );
}
import { createNameSearch } from '@muminbook/core';

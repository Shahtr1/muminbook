import { Box, Flex } from '@chakra-ui/react';
import { useState } from 'react';
import {
  FileTree,
  type FileTreeFolderContentsProps,
} from '@muminbook/web/ui/file-tree/FileTree';
import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { suhufColors } from '../../suhufColors';
import {
  suhufFileTreeAppearance,
  suhufBookTreeAppearance,
  suhufWindowAppearance,
} from '../../suhufIdentity';
import { WorkspaceSidebarHeading } from './WorkspaceSidebarHeading';
import { SidebarBookIcon } from '../icons/SidebarBookIcon';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import {
  WorkspaceSidebarRail,
  type WorkspaceSidebarSection,
} from './WorkspaceSidebarRail';

type PreviewEntry = { _id: string; name: string; type: 'file' | 'folder' };

const folders: Record<string, PreviewEntry[]> = {
  'my-files': [
    { _id: 'study', name: 'Quran study', type: 'folder' },
    { _id: 'reading', name: 'Reading plan.txt', type: 'file' },
    { _id: 'questions', name: 'Questions for my teacher.txt', type: 'file' },
  ],
  'my-files/Quran%20study': [
    {
      _id: 'patience',
      name: 'Ayat about patience and the questions for our next study session.txt',
      type: 'file',
    },
    { _id: 'sources', name: 'Sources.txt', type: 'file' },
  ],
  books: [
    { _id: 'quran', name: 'The Holy Quran', type: 'file' },
    { _id: 'translation', name: 'Sahih International', type: 'file' },
  ],
};

function PreviewContents({
  path,
  children,
}: FileTreeFolderContentsProps<PreviewEntry>) {
  return children({ resources: path ? (folders[path] ?? []) : [] });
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
  const [active, setActive] = useState('reading');
  const [activeBook, setActiveBook] = useState('quran');
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Flex wrap="wrap" align="start" gap={3}>
        <Box
          w="210px"
          maxW="full"
          p={2}
          bg={{
            base: suhufColors.frame.light,
            _dark: suhufColors.frame.dark,
          }}
        >
          <WorkspaceSidebarHeading
            title="My Files"
            icon={<FolderSVG dimensions="13px" outline />}
          />
          <ScrollFade
            maxH="118px"
            viewportProps={{ className: suhufScrollbarClassName }}
          >
            <FileTree
              showRoot={false}
              appearance={suhufFileTreeAppearance}
              activeFileId={active}
              onSelectFile={(file) => setActive(file._id)}
              FolderContents={PreviewContents}
            />
          </ScrollFade>
        </Box>
        <Box
          p={2}
          w="210px"
          bg={{ base: suhufColors.frame.light, _dark: suhufColors.frame.dark }}
        >
          <WorkspaceSidebarHeading
            title="Library"
            icon={<SidebarBookIcon dimensions="13px" />}
          />
          <FileTree
            rootPath="books"
            showRoot={false}
            appearance={suhufBookTreeAppearance}
            fileIcon={SidebarBookIcon}
            activeFileId={activeBook}
            onSelectFile={(book) => setActiveBook(book._id)}
            FolderContents={PreviewContents}
          />
        </Box>
      </Flex>
    </WindowAppearanceContext.Provider>
  );
}

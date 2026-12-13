import { Box, Text } from '@chakra-ui/react';
import { useState } from 'react';
import {
  FileTree,
  type FileTreeFolderContentsProps,
} from '@muminbook/web/ui/file-tree/FileTree';
import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { suhufColors } from '../../suhufColors';
import {
  suhufFileTreeAppearance,
  suhufSidebarHeading,
  suhufWindowAppearance,
} from '../../suhufIdentity';

type PreviewEntry = { _id: string; name: string; type: 'file' | 'folder' };

const folders: Record<string, PreviewEntry[]> = {
  'my-files': [
    { _id: 'study', name: 'Quran study', type: 'folder' },
    { _id: 'reading', name: 'Reading plan.txt', type: 'file' },
    { _id: 'questions', name: 'Questions for my teacher.txt', type: 'file' },
  ],
  'my-files/Quran%20study': [
    { _id: 'patience', name: 'Ayat about patience.txt', type: 'file' },
    { _id: 'sources', name: 'Sources.txt', type: 'file' },
  ],
};

function PreviewContents({
  path,
  children,
}: FileTreeFolderContentsProps<PreviewEntry>) {
  return children({ resources: path ? (folders[path] ?? []) : [] });
}

export function SuhufTreePreview() {
  const [active, setActive] = useState('reading');
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Box
        maxW="210px"
        p={2}
        bg={{
          base: suhufColors.frame.light,
          _dark: suhufColors.frame.dark,
        }}
      >
        <Text {...suhufSidebarHeading}>My Files</Text>
        <ScrollFade maxH="104px">
          <FileTree
            showRoot={false}
            appearance={suhufFileTreeAppearance}
            activeFileId={active}
            onSelectFile={(file) => setActive(file._id)}
            FolderContents={PreviewContents}
          />
        </ScrollFade>
      </Box>
    </WindowAppearanceContext.Provider>
  );
}

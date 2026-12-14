import { useExplorerFileTreeAppearance } from '@muminbook/explorer';
import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import { suhufFileTreeAppearance } from '@muminbook/suhuf';
import type { Resource } from '@muminbook/web/files/types';
import {
  FileTree,
  type FileTreeFolderContentsProps,
} from '@muminbook/web/ui/file-tree/FileTree';
import { Flex, Stack, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { PrayerShortcutLink } from '@/features/prayers/PrayerShortcut';
import { DashboardAppTile } from '@/features/dashboard/DashboardTile';
import { playerIdentity } from '@muminbook/player';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export function DashboardAppTilePreview() {
  const [opened, setOpened] = useState(false);
  const light = useSemanticColors('light').brand.primary;
  const dark = useSemanticColors('dark').brand.primary;
  return (
    <Stack gap={3}>
      <Flex wrap="wrap" gap={4}>
        {(['light', 'dark'] as const).map((mode) => (
          <Stack key={mode} w="min(100%, 220px)">
            <Text fontSize="sm">
              {mode === 'light' ? 'Light mode' : 'Dark mode'}
            </Text>
            <DashboardAppTile
              title={playerIdentity.name}
              onOpen={() => setOpened(true)}
            >
              <playerIdentity.icon
                dimensions="100px"
                mode={mode}
                activeColor={mode === 'light' ? light : dark}
              />
            </DashboardAppTile>
          </Stack>
        ))}
      </Flex>
      {opened && (
        <Text role="status">
          Opened the sample {playerIdentity.name} window.
        </Text>
      )}
    </Stack>
  );
}

export function PrayerShortcutPreview() {
  const { hash } = useLocation();
  return (
    <Stack gap={3}>
      <PrayerShortcutLink
        to="#sample-prayers"
        layout="tile"
        nextPrayer="4:15 PM"
      />
      <Flex
        role="group"
        aria-label="Android sign-in"
        maxW="16rem"
        w="full"
        justify="center"
        gap={3}
      >
        <PrayerShortcutLink to="#sample-prayers" layout="compact" />
      </Flex>
      <Text id="sample-prayers" role="status" fontSize="sm">
        {hash === '#sample-prayers' && 'Opened the sample prayer schedule.'}
      </Text>
    </Stack>
  );
}

const sampleResource = {
  pinned: false,
  deleted: false,
  createdAt: '',
  updatedAt: '',
};
const sampleFolders: Record<string, Resource[]> = {
  'my-files': [
    {
      ...sampleResource,
      _id: 'folder',
      path: 'my-files',
      name: 'Study',
      type: 'folder',
    },
  ],
  'my-files/Study': [
    {
      ...sampleResource,
      _id: 'notes',
      path: 'my-files/Study',
      name: 'Notes.txt',
      type: 'file',
    },
  ],
};

function SampleFolderContents({ path, children }: FileTreeFolderContentsProps) {
  return children({ resources: path ? (sampleFolders[path] ?? []) : [] });
}

export function FileTreePreview() {
  const explorerAppearance = useExplorerFileTreeAppearance();
  const [activePath, setActivePath] = useState('my-files');
  const [file, setFile] = useState<Resource>();
  return (
    <Flex gap={6} wrap="wrap">
      <Stack gap={2} minW="9rem">
        <Text fontWeight="semibold">Explorer</Text>
        <ScrollFade maxH="104px">
          <FileTree
            FolderContents={SampleFolderContents}
            activePath={activePath}
            appearance={explorerAppearance}
            showFiles={false}
            onSelectFolder={setActivePath}
          />
        </ScrollFade>
      </Stack>
      <Stack gap={2} minW="9rem">
        <Text fontWeight="semibold">Suhuf</Text>
        <FileTree
          FolderContents={SampleFolderContents}
          appearance={suhufFileTreeAppearance}
          activeFileId={file?._id}
          onSelectFile={setFile}
        />
        {file && <Text role="status">Opened {file.name}</Text>}
      </Stack>
    </Flex>
  );
}

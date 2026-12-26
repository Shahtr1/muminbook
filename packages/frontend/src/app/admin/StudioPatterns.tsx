import { useExplorerFileTreeAppearance } from '@muminbook/explorer';
import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import { suhufFileTreeAppearance } from '@muminbook/suhuf';
import type { Resource } from '@muminbook/web/files/types';
import {
  FileTree,
  type FileTreeFolderContentsProps,
} from '@muminbook/web/ui/file-tree/FileTree';
import { Button, Flex, Grid, Stack, Text } from '@chakra-ui/react';
import { appDashboardViews, type AppsDashboardConfig } from '@muminbook/core';
import { AppTile } from '@/features/apps/AppTile';
import { appsCatalog } from '@/features/apps/appsCatalog';
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { PrayerShortcutLink } from '@/features/prayers/PrayerShortcut';
import { DashboardAppTile } from '@/features/dashboard/DashboardTile';
import { sadaIdentity } from '@muminbook/sada';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { AndroidQuickActions } from '../platform/AndroidQuickActions';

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
              title={sadaIdentity.name}
              onOpen={() => setOpened(true)}
            >
              <sadaIdentity.icon
                dimensions="100px"
                mode={mode}
                activeColor={mode === 'light' ? light : dark}
              />
            </DashboardAppTile>
          </Stack>
        ))}
      </Flex>
      {opened && (
        <Text role="status">Opened the sample {sadaIdentity.name} window.</Text>
      )}
    </Stack>
  );
}

export function AppsSelectorTilePreview() {
  const [view, setView] = useState<AppsDashboardConfig['view']>('large');
  const [opened, setOpened] = useState<string>();
  return (
    <Stack gap={3}>
      <Flex gap={2}>
        {appDashboardViews.map((value) => (
          <Button
            size="sm"
            key={value}
            aria-pressed={view === value}
            onClick={() => setView(value)}
            variant={view === value ? 'solid' : 'outline'}
          >
            {value}
          </Button>
        ))}
      </Flex>
      <Grid
        templateColumns={
          view === 'list'
            ? '1fr'
            : 'repeat(auto-fit, minmax(min(205px, 100%), 1fr))'
        }
        gap={3}
      >
        {appsCatalog.map((app) => (
          <AppTile
            key={app.id}
            app={app}
            view={view}
            onOpen={() => setOpened(app.name)}
          />
        ))}
      </Grid>
      {opened && <Text role="status">Opened the sample {opened} window.</Text>}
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
      <Stack maxW="23rem">
        <AndroidQuickActions preview />
      </Stack>
      <Text id="sample-prayers" role="status" fontSize="sm">
        {hash === '#sample-prayers' && 'Opened the sample prayer schedule.'}
      </Text>
      <Text id="sample-sada" role="status" fontSize="sm">
        {hash === '#sample-sada' && 'Opened the sample Sada downloads.'}
      </Text>
      <Text id="sample-suhuf" role="status" fontSize="sm">
        {hash === '#sample-suhuf' && 'Opened the sample Suhuf Offline Library.'}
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

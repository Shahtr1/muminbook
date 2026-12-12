import { useExplorerFileTreeAppearance } from '@muminbook/explorer';
import { useModal } from '@muminbook/web/ui/modals/useModal';
import {
  Button,
  Dialog,
  Flex,
  Popover,
  Portal,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { PrayerShortcutLink } from '@/features/prayers/PrayerShortcut';
import { suhufFileTreeAppearance } from '@muminbook/suhuf';
import type { Resource } from '@muminbook/web/files/types';
import {
  FileTree,
  type FileTreeFolderContentsProps,
} from '@muminbook/web/ui/file-tree/FileTree';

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
        <FileTree
          FolderContents={SampleFolderContents}
          activePath={activePath}
          appearance={explorerAppearance}
          showFiles={false}
          onSelectFolder={setActivePath}
        />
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

export function Dialogs() {
  const { confirm } = useModal();
  const [outcome, setOutcome] = useState('');
  async function openConfirmation() {
    const confirmed = await confirm({
      title: <Dialog.Title>Save the sample note?</Dialog.Title>,
      body: 'This example records your choice in UI Studio.',
      yesLabel: 'Save sample',
    });
    setOutcome(confirmed ? 'Sample saved.' : 'Confirmation dismissed.');
  }
  return (
    <Stack gap={3}>
      <Flex wrap="wrap" gap={2}>
        <Button size="sm" onClick={openConfirmation}>
          Open confirmation
        </Button>
        <Popover.Root lazyMount unmountOnExit>
          <Popover.Trigger asChild>
            <Button size="sm" variant="outline">
              Open popover
            </Button>
          </Popover.Trigger>
          <Portal>
            <Popover.Positioner>
              <Popover.Content maxW="calc(100vw - 2rem)">
                <Popover.Arrow>
                  <Popover.ArrowTip />
                </Popover.Arrow>
                <Popover.Body>
                  <Popover.Title>Study tip</Popover.Title>
                  <Text fontSize="sm">
                    Keep references together in a study folder.
                  </Text>
                </Popover.Body>
                <Popover.CloseTrigger asChild>
                  <Button size="xs" variant="ghost">
                    Dismiss tip
                  </Button>
                </Popover.CloseTrigger>
              </Popover.Content>
            </Popover.Positioner>
          </Portal>
        </Popover.Root>
      </Flex>
      <Text fontSize="sm" role="status">
        {outcome}
      </Text>
    </Stack>
  );
}

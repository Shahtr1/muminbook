import {
  Box,
  Button,
  Dialog,
  Field,
  Input,
  Stack,
  Text,
} from '@chakra-ui/react';
import type { Resource } from '@muminbook/web/files/types';
import { FileTree } from '@muminbook/web/ui/file-tree/FileTree';
import { ResourceFolderContents } from '@muminbook/web/ui/file-tree/ResourceFolderContents';
import {
  InputGroup,
  InputRightAddon,
} from '@muminbook/web/ui/forms/InputGroup';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { useId, useState } from 'react';
import {
  suhufFileTreeAppearance,
  suhufWindowAppearance,
} from '../../suhufIdentity';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';

export type PersonalFileOperation = {
  parentPath: string;
} & (
  | { action: 'document' | 'file' | 'folder'; folderId?: string }
  | { action: 'rename' | 'copy' | 'move' | 'trash' | 'pin'; item: Resource }
);

const labels = {
  document: 'New document',
  file: 'New file',
  folder: 'New folder',
  rename: 'Rename',
  copy: 'Copy',
  move: 'Move to folder',
  trash: 'Move to Trash',
  pin: 'Pin folder',
};

export function PersonalFileDialog({
  operation,
  suggestedName,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  operation: PersonalFileOperation;
  suggestedName?: string;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (value: string) => void;
}) {
  const inputAppearance = useWindowInputAppearance();
  const { border, surface, text } = useSemanticColors();
  const { action, parentPath } = operation;
  const item = 'item' in operation ? operation.item : undefined;
  const namesDocument =
    action === 'document' || item?.fileFormat === 'document';
  const hasName =
    action === 'document' ||
    action === 'file' ||
    action === 'folder' ||
    action === 'rename';
  const namesFile =
    action === 'file' || (item?.type === 'file' && !namesDocument);
  const pickingFolder = action === 'copy' || action === 'move';
  const previousName = action === 'rename' ? (item?.name ?? '') : '';
  const initialName = namesFile
    ? previousName.replace(/\.txt$/, '')
    : previousName;
  const [value, setValue] = useState(
    pickingFolder ? parentPath : (suggestedName ?? initialName)
  );
  const form = useId();
  const itemPath = item && `${parentPath}/${encodeURIComponent(item.name)}`;
  const insideItem =
    item?.type === 'folder' &&
    (value === itemPath || value.startsWith(`${itemPath}/`));
  const canSubmit =
    !pending &&
    (action === 'trash' ||
      (hasName && Boolean(value.trim()) && value.trim() !== initialName) ||
      (pickingFolder &&
        !insideItem &&
        (action !== 'move' || value !== parentPath)));
  const title =
    suggestedName === undefined ? labels[action] : 'Convert a copy to Document';

  return (
    <XModal
      isOpen
      title={<Dialog.Title as="span">{title}</Dialog.Title>}
      onClose={pending ? undefined : onClose}
      showCloseButton={false}
      contentStyles={suhufWindowAppearance.closeDialog}
      footer={
        <>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form={form}
            size="sm"
            colorPalette={action === 'trash' ? 'red' : 'brand'}
            loading={pending}
            disabled={!canSubmit}
          >
            {action === 'trash'
              ? title
              : hasName && action !== 'rename'
                ? 'Create'
                : action === 'move'
                  ? 'Move'
                  : title}
          </Button>
        </>
      }
    >
      <Stack
        as="form"
        id={form}
        w="full"
        gap={3}
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit) onSubmit(value.trim());
        }}
      >
        {hasName && (
          <Field.Root>
            <Field.Label>
              {namesDocument
                ? 'Document name'
                : namesFile
                  ? 'File name'
                  : 'Folder name'}
            </Field.Label>
            <InputGroup>
              <Input
                {...inputAppearance}
                autoFocus
                borderEndRadius={namesFile ? '0' : undefined}
                maxLength={100}
                value={value}
                disabled={pending}
                onChange={(event) => setValue(event.target.value)}
              />
              {namesFile && (
                <InputRightAddon
                  bg={surface.content}
                  borderColor={border.default}
                  color={text.secondary}
                >
                  .txt
                </InputRightAddon>
              )}
            </InputGroup>
          </Field.Root>
        )}
        {pickingFolder && (
          <>
            <Text fontSize="sm">Choose a destination for {item?.name}.</Text>
            <Box
              overflow="auto"
              maxH="220px"
              className={suhufScrollbarClassName}
            >
              <FileTree
                FolderContents={ResourceFolderContents}
                activePath={value}
                onSelectFolder={setValue}
                showFiles={false}
                appearance={suhufFileTreeAppearance}
              />
            </Box>
            {insideItem && (
              <Text fontSize="sm">
                Choose a destination outside this folder.
              </Text>
            )}
          </>
        )}
        {action === 'trash' && (
          <Text>
            Move {item?.name} to Trash? You can restore it from Explorer.
          </Text>
        )}
        {error && (
          <Text role="alert" color="fg.error" fontSize="sm">
            {error}
          </Text>
        )}
      </Stack>
    </XModal>
  );
}

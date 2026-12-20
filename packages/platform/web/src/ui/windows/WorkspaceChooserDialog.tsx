import { createNameSearch } from '@muminbook/core';
import {
  Box,
  Button,
  Input,
  Stack,
  Text,
  type SystemStyleObject,
} from '@chakra-ui/react';
import { useState, type ComponentType } from 'react';
import type { IconProps } from '../icons/SVG';
import { XModal } from '../modals/XModal';
import { Loader } from '../Loader';
import { SomethingWentWrong } from '../SomethingWentWrong';
import { Tooltip } from '../tooltip';
import { WorkspaceIcon, NewWorkspaceIcon } from './icons/WorkspaceChooserIcons';

export interface WorkspaceChooserDialogProps {
  title: string;
  description: string;
  items: { id: string; title: string }[];
  itemListLabel: string;
  createLabel: string;
  searchLabel: string;
  emptyText: string;
  loadingText: string;
  loading?: boolean;
  failed?: boolean;
  openingItemId?: string;
  creating?: boolean;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onClose: () => void;
  onRetry: () => void;
  itemIcon?: ComponentType<Pick<IconProps, 'dimensions'>>;
  listClassName?: string;
  contentStyles?: SystemStyleObject;
}

/** Shared list, search, pending/error and dismissal behavior. Apps supply copy,
 * their registered icon and appearance, and perform their own navigation. */
export function WorkspaceChooserDialog({
  title,
  description,
  items,
  itemListLabel,
  createLabel,
  searchLabel,
  emptyText,
  loadingText,
  loading,
  failed,
  openingItemId,
  creating,
  onSelect,
  onCreate,
  onClose,
  onRetry,
  itemIcon: AppIcon,
  listClassName,
  contentStyles,
}: WorkspaceChooserDialogProps) {
  const [search, setSearch] = useState('');
  const query = items.length > 8 ? search.trim() : '';
  const visible = createNameSearch(query).filter(items, ({ title }) => [title]);
  const busy = Boolean(openingItemId || creating);
  return (
    <XModal
      isOpen
      title={title}
      onClose={busy ? undefined : onClose}
      contentStyles={contentStyles}
      footer={
        <>
          <Button variant="ghost" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={onCreate}
            disabled={loading || failed || busy}
            loading={creating}
            loadingText="Opening?"
          >
            <NewWorkspaceIcon aria-hidden="true" />
            {createLabel}
          </Button>
        </>
      }
    >
      <Stack w="full" gap={3}>
        {loading && (
          <Text role="status" fontSize="sm">
            {loadingText}
          </Text>
        )}
        {loading || failed ? (
          <Box h="240px" w="full" data-testid="workspace-chooser-state">
            {loading ? <Loader /> : <SomethingWentWrong onRetry={onRetry} />}
          </Box>
        ) : (
          <>
            <Text fontSize="sm">{description}</Text>
            {items.length > 8 && (
              <Input
                aria-label={searchLabel}
                placeholder={searchLabel}
                value={search}
                disabled={busy}
                onChange={(event) => setSearch(event.target.value)}
              />
            )}
            <Stack
              className={listClassName}
              role="list"
              aria-label={itemListLabel}
              maxH="300px"
              overflowY="auto"
              gap={2}
            >
              {visible.map(({ id, title }) => (
                <Box role="listitem" key={id}>
                  <Tooltip content={`Go to ${title}`}>
                    <Button
                      variant="ghost"
                      w="full"
                      minH={{ base: '48px', md: '40px' }}
                      justifyContent="start"
                      aria-label={`Go to ${title}`}
                      disabled={busy}
                      loading={openingItemId === id}
                      loadingText="Opening?"
                      onClick={() => onSelect(id)}
                    >
                      {AppIcon ? (
                        <AppIcon dimensions="20px" />
                      ) : (
                        <WorkspaceIcon aria-hidden="true" />
                      )}
                      <Text truncate>{title}</Text>
                    </Button>
                  </Tooltip>
                </Box>
              ))}
              {!visible.length && Boolean(items.length) && (
                <Text fontSize="sm">{emptyText}</Text>
              )}
            </Stack>
          </>
        )}
      </Stack>
    </XModal>
  );
}

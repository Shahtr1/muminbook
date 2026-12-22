import {
  Button,
  Checkbox,
  Flex,
  Popover,
  Stack,
  Tabs,
  Text,
} from '@chakra-ui/react';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  CloseFileSearchIcon,
  SearchFilesIcon,
} from '../icons/PersonalFileActionIcons';
import { useSuhufTabTextStyles } from './hooks/useSuhufTabTextStyles';
import {
  suhufScrollbarClassName,
  suhufScrollbarStyles,
} from '../scrollbar/SuhufScrollbar';

const categories = [
  { value: 'books', label: 'Books' },
  { value: 'files', label: 'Files' },
] as const;

export function ConnectionPickerOption({
  name,
  checked,
  disabled,
  detail,
  onToggle,
}: {
  name: string;
  checked: boolean;
  disabled?: boolean;
  detail?: string;
  onToggle: () => void;
}) {
  const { surface } = useSemanticColors();
  return (
    <Checkbox.Root
      checked={checked}
      disabled={disabled}
      onCheckedChange={onToggle}
      maxW="full"
    >
      <Checkbox.HiddenInput />
      <Checkbox.Control
        css={{ '&[data-state="unchecked"]': { bg: surface.content } }}
      >
        <Checkbox.Indicator />
      </Checkbox.Control>
      <Checkbox.Label minW={0} overflowWrap="anywhere">
        {name}
        {detail && (
          <Text as="span" display="block" fontSize="xs">
            {detail}
          </Text>
        )}
      </Checkbox.Label>
    </Checkbox.Root>
  );
}

export function ConnectionPicker({
  searchLabel,
  query,
  onSearch,
  books,
  files,
  emptyMessage,
  error,
  actionLabel,
  actionDisabled,
  onApply,
  onCancel,
  leadingAction,
}: {
  searchLabel: string;
  query: string;
  onSearch: (query: string) => void;
  books?: ReactNode;
  files?: ReactNode;
  emptyMessage: string;
  error?: string;
  actionLabel: string;
  actionDisabled: boolean;
  onApply: () => void;
  onCancel: () => void;
  leadingAction?: ReactNode;
}) {
  const [category, setCategory] = useState('books');
  const { border } = useSemanticColors();
  const [searchOpen, setSearchOpen] = useState(false);
  const searchButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  useLayoutEffect(() => {
    if (!searchOpen && restoreFocus.current) {
      restoreFocus.current = false;
      const frame = requestAnimationFrame(() => searchButton.current?.focus());
      return () => cancelAnimationFrame(frame);
    }
  }, [searchOpen]);
  function closeSearch() {
    restoreFocus.current = true;
    setSearchOpen(false);
    onSearch('');
  }
  const tabText = useSuhufTabTextStyles();
  const activeSearchLabel =
    category === 'books' ? 'Search books' : 'Search files';
  const visibleBooks = category === 'books' && books;
  const visibleFiles = category === 'files' && files;
  return (
    <Popover.Body
      display="flex"
      flexDirection="column"
      gap="2"
      minH={0}
      overflow="hidden"
    >
      <Flex align="center" gap="1" flexShrink={0}>
        {searchOpen ? (
          <>
            <XSearch
              focused
              size="xs"
              inputAriaLabel={activeSearchLabel}
              placeholder={activeSearchLabel}
              value={query}
              onChange={onSearch}
            />
            <Tooltip content="Close connection search">
              <Button
                size="xs"
                variant="ghost"
                aria-label="Close connection search"
                flexShrink={0}
                onClick={closeSearch}
              >
                <CloseFileSearchIcon aria-hidden="true" />
              </Button>
            </Tooltip>
          </>
        ) : (
          <>
            {leadingAction}
            <Tooltip content={searchLabel}>
              <Button
                ref={searchButton}
                size="xs"
                variant="ghost"
                aria-label={searchLabel}
                onClick={() => setSearchOpen(true)}
              >
                <SearchFilesIcon aria-hidden="true" />
              </Button>
            </Tooltip>
          </>
        )}
      </Flex>
      <Tabs.Root
        value={category}
        onValueChange={({ value }) => setCategory(value)}
        variant="line"
        size="sm"
        minW={0}
      >
        <Tabs.List
          aria-label="Connection categories"
          alignItems="stretch"
          h="9"
          minH="9"
          flexShrink={0}
          css={{ '& [role="tab"]': tabText }}
        >
          {categories.map(({ value, label }) => (
            <Tabs.Trigger
              key={value}
              value={value}
              flex="1"
              h="full"
              justifyContent="center"
            >
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <Tabs.Content
          className={suhufScrollbarClassName}
          css={suhufScrollbarStyles}
          value={category}
          minH={0}
          minW={0}
          maxH="min(220px, calc(70dvh - 180px), calc(var(--available-height) - 180px))"
          overflowY="auto"
          overflowX="hidden"
          p="0"
          pt="2"
        >
          <Stack gap="2">
            {visibleBooks && visibleBooks}
            {visibleFiles && visibleFiles}
            {!visibleBooks && !visibleFiles && (
              <Text fontSize="sm" role="status">
                {emptyMessage}
              </Text>
            )}
          </Stack>
        </Tabs.Content>
      </Tabs.Root>
      {error && (
        <Text role="alert" fontSize="xs" color={border.error} flexShrink={0}>
          {error}
        </Text>
      )}
      <Flex gap="2" justify="end" flexShrink={0}>
        <Button size="xs" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="xs" disabled={actionDisabled} onClick={onApply}>
          {actionLabel}
        </Button>
      </Flex>
    </Popover.Body>
  );
}

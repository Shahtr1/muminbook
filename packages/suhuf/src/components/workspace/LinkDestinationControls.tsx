import { Tooltip } from '@muminbook/web/ui/tooltip';
import {
  Button,
  Flex,
  Portal,
  Select,
  Text,
  createListCollection,
} from '@chakra-ui/react';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { suhufWindowAppearance } from '../../suhufIdentity';
import { linkDestinationSurfaces } from './linkDestinationAppearance';
import type { ReactNode } from 'react';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { ConnectionFileIcon } from '../icons/ConnectionIcons';

export function LinkDestinationControls({
  sources,
  sourceKind = 'book',
  search,
  children,
  footerLeading,
  source,
  selectedText,
  limitMessage,
  status,
  canAdd,
  onSourceChange,
  onRetry,
  onAdd,
  onCancel,
}: {
  sources: readonly Pick<BookCatalogEntry, 'uuid' | 'label'>[];
  sourceKind?: 'book' | 'document';
  search?: {
    value: string;
    onChange: (query: string) => void;
    status?: string;
  };
  children?: ReactNode;
  footerLeading?: ReactNode;
  source?: string;
  selectedText?: string;
  limitMessage?: string;
  status?: string;
  canAdd: boolean;
  onSourceChange: (source: string) => void;
  onRetry?: () => void;
  onAdd: () => void;
  onCancel: () => void;
}) {
  const { border, surface, text, icon, brand } = useSemanticColors();
  const { section: sectionSurface, field: fieldSurface } =
    linkDestinationSurfaces(surface);
  const collection = createListCollection({
    items: sources.map((source) => ({
      value: source.uuid,
      label: source.label,
    })),
  });

  return (
    <Flex
      as="section"
      aria-label="Choose link destination"
      direction="column"
      flexShrink={0}
      maxH="65%"
      minH="0"
      overflowY="auto"
      gap="2"
      px="3"
      py="2"
      bg={sectionSurface}
      borderBottomWidth="1px"
      borderColor={border.default}
    >
      <Flex direction="column" gap="0.5" minW={0}>
        <Text fontSize="sm" fontWeight="semibold" color={text.primary}>
          Choose link destination
        </Text>
        {selectedText && (
          <Tooltip content={selectedText}>
            <Text
              fontSize="xs"
              color={text.secondary}
              truncate
              minW={0}
              w="full"
              maxW="full"
            >
              {selectedText}
            </Text>
          </Tooltip>
        )}
      </Flex>
      <Select.Root
        size="sm"
        collection={collection}
        value={source ? [source] : []}
        disabled={!sources.length && !search}
        positioning={{ strategy: 'fixed', sameWidth: true }}
        onValueChange={({ value: [next] }) => {
          if (next) onSourceChange(next);
        }}
      >
        <Select.Control minW={0}>
          <Select.Trigger
            aria-label={
              sourceKind === 'document' ? 'Source Document' : 'Source book'
            }
            bg={fieldSurface}
            _dark={{ bg: fieldSurface }}
            borderColor={border.default}
            borderRadius="sm"
            minW={0}
            focusVisibleRing="inside"
            _expanded={{ borderColor: brand.primary }}
          >
            <Select.ValueText
              minW={0}
              flex="1"
              truncate
              placeholder={
                sourceKind === 'document'
                  ? 'Choose a Document'
                  : 'No books available'
              }
            />
          </Select.Trigger>
          <Select.IndicatorGroup>
            <Select.Indicator color={icon.default} />
          </Select.IndicatorGroup>
        </Select.Control>
        <Portal>
          <Select.Positioner>
            <Select.Content
              css={suhufWindowAppearance.popover}
              p="1"
              maxH="192px"
              overscrollBehavior="contain"
            >
              {search && (
                <Flex
                  direction="column"
                  gap="2"
                  p="1"
                  onKeyDown={(event) => {
                    if (event.key !== 'Escape') event.stopPropagation();
                  }}
                >
                  <XSearch
                    inputAriaLabel="Search My Files"
                    placeholder="Search My Files"
                    value={search.value}
                    onChange={search.onChange}
                  />
                  {search.status && (
                    <Text role="status" fontSize="xs">
                      {search.status}
                    </Text>
                  )}
                </Flex>
              )}
              {collection.items.map((item) => (
                <Select.Item
                  item={item}
                  key={item.value}
                  _highlighted={{ bg: icon.hover }}
                >
                  {sourceKind === 'document' && (
                    <ConnectionFileIcon aria-hidden="true" />
                  )}
                  <Select.ItemText minW={0} flex="1" truncate>
                    {item.label}
                  </Select.ItemText>
                  <Select.ItemIndicator color={brand.primary} />
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Positioner>
        </Portal>
      </Select.Root>
      {children}
      {limitMessage && (
        <Text fontSize="xs" color={text.secondary}>
          {limitMessage}
        </Text>
      )}
      <Flex align="center" gap="2" wrap="wrap">
        {footerLeading}
        {status && (
          <Text
            fontSize="xs"
            color={text.secondary}
            flex="1"
            minW="min(100%, 8rem)"
            role="status"
          >
            {status}
          </Text>
        )}
        {onRetry && (
          <Button size="xs" variant="ghost" onClick={onRetry}>
            Retry
          </Button>
        )}
        <Flex gap="1" align="center" ms="auto" flexShrink={0}>
          <Button size="sm" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button size="sm" disabled={!canAdd} onClick={onAdd}>
            Add link
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}

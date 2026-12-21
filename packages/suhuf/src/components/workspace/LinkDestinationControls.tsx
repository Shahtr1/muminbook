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

export function LinkDestinationControls({
  books,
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
  books: readonly Pick<BookCatalogEntry, 'uuid' | 'label'>[];
  source?: string;
  selectedText?: string;
  limitMessage?: string;
  status: string;
  canAdd: boolean;
  onSourceChange: (source: string) => void;
  onRetry?: () => void;
  onAdd: () => void;
  onCancel: () => void;
}) {
  const { border, surface, text, icon, brand } = useSemanticColors();
  const { section: sectionSurface, field: fieldSurface } =
    linkDestinationSurfaces(surface, source);
  const collection = createListCollection({
    items: books.map((book) => ({ value: book.uuid, label: book.label })),
  });

  return (
    <Flex
      as="section"
      aria-label="Choose link destination"
      direction="column"
      flexShrink={0}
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
          <Text
            fontSize="xs"
            color={text.secondary}
            truncate
            title={selectedText}
          >
            {selectedText}
          </Text>
        )}
      </Flex>
      <Select.Root
        size="sm"
        collection={collection}
        value={source ? [source] : []}
        disabled={!books.length}
        positioning={{ strategy: 'fixed', sameWidth: true }}
        onValueChange={({ value: [next] }) => {
          if (next) onSourceChange(next);
        }}
      >
        <Select.Control>
          <Select.Trigger
            aria-label="Source book"
            bg={fieldSurface}
            _dark={{ bg: fieldSurface }}
            borderColor={border.default}
            borderRadius="sm"
            focusVisibleRing="inside"
            _expanded={{ borderColor: brand.primary }}
          >
            <Select.ValueText placeholder="No books available" />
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
              {collection.items.map((item) => (
                <Select.Item
                  item={item}
                  key={item.value}
                  _highlighted={{ bg: icon.hover }}
                >
                  <Select.ItemText>{item.label}</Select.ItemText>
                  <Select.ItemIndicator color={brand.primary} />
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Positioner>
        </Portal>
      </Select.Root>
      {limitMessage && (
        <Text fontSize="xs" color={text.secondary}>
          {limitMessage}
        </Text>
      )}
      <Flex align="center" gap="2" wrap="wrap">
        <Text
          fontSize="xs"
          color={text.secondary}
          flex="1"
          minW="min(100%, 8rem)"
          role="status"
        >
          {status}
        </Text>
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

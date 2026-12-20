import { Combobox, createListCollection, Text } from '@chakra-ui/react';
import {
  createNameSearch,
  getReciterSearchAliases,
  type QuranRecordingSet,
  type QuranRecordingSetId,
} from '@muminbook/core';
import { useQuery } from '@tanstack/react-query';
import {
  quranRecitationCatalog,
  quranRecordingSetLabel,
} from '@muminbook/web/reading/api/quranRecitations';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useState } from 'react';

export function QuranReciterSelect({
  value,
  disabled,
  onChange,
  previewSets,
}: {
  value: QuranRecordingSetId;
  disabled: boolean;
  previewSets?: readonly QuranRecordingSet[];
  onChange: (value: QuranRecordingSetId) => void;
}) {
  const catalog = useQuery({
    ...quranRecitationCatalog,
    enabled: !previewSets,
  });
  const reciters =
    (previewSets ?? catalog.data)?.map((recording) => ({
      value: recording.id,
      name: recording.name,
      detail: [
        recording.style,
        recording.qiraat,
        recording.beta ? 'Beta' : null,
      ]
        .filter(Boolean)
        .join(' · '),
      label: quranRecordingSetLabel(recording),
    })) ?? [];
  const { border, icon, surface } = useSemanticColors();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const collection = createListCollection({
    items: createNameSearch(search).filter(reciters, ({ name, label }) => [
      name,
      label,
      ...getReciterSearchAliases(name),
    ]),
  });
  const selected = reciters.find((reciter) => reciter.value === value);

  return (
    <Combobox.Root
      size="sm"
      collection={collection}
      value={[value]}
      inputValue={open ? search : (selected?.label ?? '')}
      open={open}
      disabled={disabled}
      openOnClick
      selectionBehavior="clear"
      positioning={{
        strategy: 'fixed',
        placement: 'bottom-start',
        sameWidth: true,
      }}
      onOpenChange={({ open }) => {
        setOpen(open);
        if (!open) setSearch('');
      }}
      onInputValueChange={({ inputValue }) => setSearch(inputValue)}
      onValueChange={({ items: [item] }) => {
        if (item) onChange(item.value);
      }}
    >
      <Combobox.Label fontSize="xs" fontWeight="semibold">
        Reciter
      </Combobox.Label>
      <Combobox.Control>
        <Combobox.Input
          placeholder={
            catalog.isLoading
              ? 'Loading reciters…'
              : !previewSets && catalog.isError
                ? 'Reciters unavailable'
                : 'Search reciters'
          }
          bg={surface.content}
          _dark={{ bg: surface.content }}
          borderColor={border.default}
          borderRadius="sm"
          textOverflow="ellipsis"
          focusVisibleRing="inside"
        />
        <Combobox.IndicatorGroup>
          <Combobox.Trigger color={icon.default} />
        </Combobox.IndicatorGroup>
      </Combobox.Control>
      {!previewSets && catalog.isError && (
        <button type="button" onClick={() => void catalog.refetch()}>
          Retry reciters
        </button>
      )}
      <Combobox.Positioner>
        <Combobox.Content
          bg={surface.content}
          _dark={{ bg: surface.content }}
          borderWidth="1px"
          borderColor={border.default}
          borderRadius="sm"
          maxH="192px"
          overscrollBehavior="contain"
        >
          <Combobox.Empty color={icon.default} fontSize="xs">
            No matching reciters.
          </Combobox.Empty>
          {collection.items.map((item) => (
            <Combobox.Item
              key={item.value}
              item={item}
              _highlighted={{ bg: icon.hover }}
            >
              <Combobox.ItemText>
                <Text lineHeight="short">{item.name}</Text>
                <Text color={icon.default} fontSize="xs">
                  {item.detail}
                </Text>
              </Combobox.ItemText>
              <Combobox.ItemIndicator />
            </Combobox.Item>
          ))}
        </Combobox.Content>
      </Combobox.Positioner>
    </Combobox.Root>
  );
}

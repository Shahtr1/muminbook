import {
  Combobox,
  createListCollection,
  Text,
  useFilter,
} from '@chakra-ui/react';
import { quranRecordingSets, type QuranRecordingSetId } from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useState } from 'react';

const reciters = (Object.keys(quranRecordingSets) as QuranRecordingSetId[]).map(
  (value) => {
    const recording = quranRecordingSets[value];
    const detail =
      'beta' in recording ? `${recording.style} · Beta` : recording.style;
    return {
      value,
      name: recording.name,
      detail,
      label: `${recording.name} · ${detail}`,
    };
  }
);

export function QuranReciterSelect({
  value,
  disabled,
  onChange,
}: {
  value: QuranRecordingSetId;
  disabled: boolean;
  onChange: (value: QuranRecordingSetId) => void;
}) {
  const { contains } = useFilter({ sensitivity: 'base' });
  const { border, icon, surface } = useSemanticColors();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const terms = search.trim().split(/\s+/u);
  const collection = createListCollection({
    items: reciters.filter(({ label }) =>
      terms.every((term) => contains(label, term))
    ),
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
          placeholder="Search reciters"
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

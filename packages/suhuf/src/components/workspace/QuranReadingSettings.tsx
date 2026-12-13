import {
  Button,
  chakra,
  Flex,
  Popover,
  Portal,
  Text,
  VStack,
} from '@chakra-ui/react';
import {
  QURAN_COLORED_DIVISIONS,
  type QuranDivisionColors,
} from '@muminbook/core';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { LuSettings } from 'react-icons/lu';
import { useState } from 'react';
import { useWorkspaceActionStyles } from './hooks/useWorkspaceActionStyles';

const labels = { juz: 'Juz', manzil: 'Manzil', hizb: 'Hizb', ruku: 'Ruku' };

export function QuranReadingSettings({
  colors,
  loading = false,
  onSave,
}: {
  colors: QuranDivisionColors;
  loading?: boolean;
  onSave: (patch: Partial<QuranDivisionColors>) => Promise<unknown>;
}) {
  const styles = useWorkspaceActionStyles();
  const [draft, setDraft] = useState<Partial<QuranDivisionColors>>({});
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);

  async function save() {
    setPending(true);
    setFailed(false);
    try {
      await onSave(draft);
      setDraft({});
      setOpen(false);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={({ open }) => {
        setOpen(open);
        if (!open) {
          setDraft({});
          setFailed(false);
        }
      }}
      positioning={{ placement: 'bottom-end' }}
    >
      <Popover.Trigger asChild>
        <chakra.button
          type="button"
          aria-label="Quran reading settings"
          css={styles}
        >
          <LuSettings size={20} aria-hidden="true" />
        </chakra.button>
      </Popover.Trigger>
      <Portal>
        <Popover.Positioner>
          <XPopoverContent showArrow maxW="220px">
            <Popover.Body>
              <VStack align="stretch" gap={2}>
                <Popover.Title>Division colors</Popover.Title>
                <Text fontSize="xs">Applies to all your Suhuf workspaces.</Text>
                {QURAN_COLORED_DIVISIONS.map((type) => (
                  <Flex
                    key={type}
                    as="label"
                    gap={4}
                    justify="space-between"
                    align="center"
                  >
                    <Text fontSize="sm">{labels[type]}</Text>
                    <chakra.input
                      type="color"
                      value={draft[type] ?? colors[type]}
                      w="32px"
                      h="26px"
                      disabled={loading || pending}
                      onChange={(event) =>
                        setDraft({ ...draft, [type]: event.target.value })
                      }
                    />
                  </Flex>
                ))}
                {failed && (
                  <Text role="alert" fontSize="xs">
                    Couldn’t save colors. Please try again.
                  </Text>
                )}
                <Button
                  size="xs"
                  alignSelf="end"
                  loading={pending}
                  disabled={loading || !Object.keys(draft).length}
                  onClick={() => void save()}
                >
                  Save colors
                </Button>
              </VStack>
            </Popover.Body>
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}

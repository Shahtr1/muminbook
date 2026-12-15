import {
  Button,
  chakra,
  Flex,
  NativeSelect,
  Popover,
  Portal,
  SimpleGrid,
  Text,
} from '@chakra-ui/react';
import {
  QURAN_COLORED_DIVISIONS,
  quranRecordingSets,
  type QuranDivisionColors,
  type QuranRecordingSetId,
} from '@muminbook/core';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { XNativeSelectIndicator } from '@muminbook/web/ui/forms/XNativeSelectIndicator';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { LuSettings } from 'react-icons/lu';
import { useId, useRef, useState } from 'react';
import { useWorkspaceActionStyles } from './hooks/useWorkspaceActionStyles';
import type { QuranReadingPreferences } from '../../suhuf.service';

const labels = { juz: 'Juz', manzil: 'Manzil', hizb: 'Hizb', ruku: 'Ruku' };

export function QuranReadingSettings({
  colors,
  recordingSetId,
  loading = false,
  onSave,
}: {
  colors: QuranDivisionColors;
  recordingSetId?: QuranRecordingSetId;
  loading?: boolean;
  onSave: (patch: QuranReadingPreferences) => Promise<unknown>;
}) {
  const styles = useWorkspaceActionStyles();
  const { border, icon, surface, text } = useSemanticColors();
  const title = useRef<HTMLHeadingElement>(null);
  const reciterId = useId();
  const [draft, setDraft] = useState<QuranReadingPreferences>({});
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
      initialFocusEl={() => title.current}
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
          <XPopoverContent
            showArrow
            w="320px"
            maxW="min(calc(100vw - 24px), var(--available-width, 100vw))"
            maxH="var(--available-height, 75vh)"
            borderRadius="md"
            color={text.primary}
          >
            <Popover.Header
              px="4"
              pt="4"
              pb="3"
              borderBottomWidth="1px"
              borderColor={border.default}
            >
              <Flex align="center" justify="space-between" gap="2">
                <Popover.Title
                  ref={title}
                  tabIndex={-1}
                  fontSize="sm"
                  fontWeight="semibold"
                  outline="none"
                >
                  Quran reading settings
                </Popover.Title>
                <Text
                  as="span"
                  px="2"
                  py="0.5"
                  fontSize="xs"
                  fontWeight="medium"
                  borderWidth="1px"
                  borderColor={border.default}
                  borderRadius="full"
                  bg={surface.content}
                >
                  Global
                </Text>
              </Flex>
              <Popover.Description mt="1" fontSize="xs" color={icon.default}>
                Applies to all your Suhuf workspaces.
              </Popover.Description>
            </Popover.Header>
            <Popover.Body px="4" py="3" overflowY="auto" display="grid" gap="3">
              {recordingSetId && (
                <Flex direction="column" gap="1.5">
                  <chakra.label
                    htmlFor={reciterId}
                    fontSize="xs"
                    fontWeight="semibold"
                  >
                    Reciter
                  </chakra.label>
                  <NativeSelect.Root size="sm" disabled={loading || pending}>
                    <NativeSelect.Field
                      id={reciterId}
                      value={draft.recordingSetId ?? recordingSetId}
                      bg={surface.content}
                      _dark={{ bg: surface.content }}
                      borderColor={border.default}
                      borderRadius="sm"
                      focusVisibleRing="inside"
                      onChange={(event) =>
                        setDraft({
                          ...draft,
                          recordingSetId: event.target
                            .value as QuranRecordingSetId,
                        })
                      }
                    >
                      {Object.entries(quranRecordingSets).map(
                        ([id, { name }]) => (
                          <option key={id} value={id}>
                            {name}
                          </option>
                        )
                      )}
                    </NativeSelect.Field>
                    <XNativeSelectIndicator color={icon.default} />
                  </NativeSelect.Root>
                </Flex>
              )}
              <chakra.fieldset
                minW={0}
                borderTopWidth={recordingSetId ? '1px' : undefined}
                borderColor={border.default}
              >
                <chakra.legend pe="2" fontSize="xs" fontWeight="semibold">
                  Division colors
                </chakra.legend>
                <SimpleGrid columns={2} gap="2" mt="2">
                  {QURAN_COLORED_DIVISIONS.map((type) => (
                    <Flex
                      key={type}
                      as="label"
                      gap="1.5"
                      minH="36px"
                      px="2"
                      justify="space-between"
                      align="center"
                      bg={surface.content}
                      borderWidth="1px"
                      borderColor={border.default}
                      borderRadius="sm"
                      cursor={loading || pending ? 'default' : 'pointer'}
                    >
                      <Text fontSize="xs">{labels[type]}</Text>
                      <chakra.input
                        type="color"
                        value={draft[type] ?? colors[type]}
                        w="24px"
                        h="22px"
                        p="1"
                        borderWidth="1px"
                        borderColor={border.default}
                        borderRadius="sm"
                        bg="transparent"
                        appearance="none"
                        cursor="inherit"
                        focusVisibleRing="outside"
                        css={{
                          '&::-webkit-color-swatch-wrapper': { p: 0 },
                          '&::-webkit-color-swatch': {
                            border: 0,
                            borderRadius: '2px',
                          },
                          '&::-moz-color-swatch': {
                            border: 0,
                            borderRadius: '2px',
                          },
                        }}
                        disabled={loading || pending}
                        onChange={(event) =>
                          setDraft({ ...draft, [type]: event.target.value })
                        }
                      />
                    </Flex>
                  ))}
                </SimpleGrid>
              </chakra.fieldset>
              {failed && (
                <Text role="alert" fontSize="xs" color={border.error}>
                  Couldn’t save reading settings. Please try again.
                </Text>
              )}
            </Popover.Body>
            <Popover.Footer
              px="4"
              pt="2"
              pb="3"
              justifyContent="flex-end"
              borderTopWidth="1px"
              borderColor={border.default}
            >
              <Button
                size="sm"
                color="brand.900"
                borderWidth="1px"
                borderColor="transparent"
                _disabled={{
                  opacity: 1,
                  bg: { base: surface.content, _dark: surface.content },
                  color: icon.default,
                  borderColor: border.default,
                }}
                loading={pending}
                disabled={loading || !Object.keys(draft).length}
                onClick={() => void save()}
              >
                Save settings
              </Button>
            </Popover.Footer>
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}

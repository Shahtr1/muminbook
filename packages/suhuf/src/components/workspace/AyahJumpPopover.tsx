import { Field, Flex, Input, Popover, Portal, chakra } from '@chakra-ui/react';
import { QURAN_DIVISION_COUNTS, QuranDivisionType } from '@muminbook/core';
import type { Surah } from '@muminbook/web/reading/types';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { windowTabActionStyles } from '@muminbook/web/ui/theme/WindowTabAppearance';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { useRef, useState, type Ref } from 'react';
import { LuCheck, LuUndo2 } from 'react-icons/lu';
import { suhufWindowAppearance } from '../../suhufIdentity';

const surahLimit = QURAN_DIVISION_COUNTS[QuranDivisionType.Surah];

export function AyahJumpPopover({
  surah,
  ayah,
  surahs,
  onJump,
}: {
  surah: number;
  ayah: number;
  surahs: readonly Pick<Surah, 'uuid' | 'totalAyat'>[];
  onJump: (surah: number, ayah: number) => void;
}) {
  const { icon } = useSemanticColors();
  const surahInput = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<{ surah: string; ayah: string }>();
  const [blurred, setBlurred] = useState({ surah: false, ayah: false });
  const surahNumber = Number(draft?.surah);
  const ayahNumber = Number(draft?.ayah);
  const surahInRange = surahNumber >= 1 && surahNumber <= surahLimit;
  const ayahLimit = surahInRange
    ? surahs.find(({ uuid }) => uuid === surahNumber)?.totalAyat
    : undefined;
  const validAyah =
    ayahLimit !== undefined && ayahNumber >= 1 && ayahNumber <= ayahLimit;
  const surahError = surahInRange
    ? ayahLimit === undefined
      ? 'Unavailable'
      : undefined
    : draft?.surah || blurred.surah
      ? `Use 1–${surahLimit}`
      : undefined;
  const ayahError =
    ayahLimit !== undefined && !validAyah && (draft?.ayah || blurred.ayah)
      ? `Use 1–${ayahLimit}`
      : undefined;
  const actionStyles = {
    ...windowTabActionStyles,
    color: icon.default,
    _hover: { bg: icon.hover },
    _disabled: { opacity: 0.45, cursor: 'default' },
  };

  return (
    <Popover.Root
      lazyMount
      unmountOnExit
      open={draft !== undefined}
      initialFocusEl={() => surahInput.current}
      positioning={{ placement: 'left', strategy: 'fixed' }}
      onOpenChange={({ open }) => {
        setDraft(
          open ? { surah: String(surah), ayah: String(ayah) } : undefined
        );
        setBlurred({ surah: false, ayah: false });
      }}
    >
      <Popover.Trigger asChild>
        <chakra.button
          type="button"
          aria-label={`Jump from Surah ${surah}, Ayah ${ayah}`}
          css={suhufWindowAppearance.readerRail.button}
          h="auto"
          py="1"
          color={icon.default}
          _hover={{ bg: icon.hover }}
          fontSize={suhufWindowAppearance.readerRail.passageNumberFontSize}
          fontVariantNumeric="tabular-nums"
          lineHeight="1.2"
          dir="ltr"
        >
          {surah}:<wbr />
          {ayah}
        </chakra.button>
      </Popover.Trigger>
      <Portal>
        <Popover.Positioner>
          <XPopoverContent
            aria-label="Go to ayah"
            size="lg"
            showArrow
            p="2"
            css={{ '--popover-size': '226px' }}
          >
            {draft && (
              <chakra.form
                display="flex"
                alignItems="start"
                gap="2"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!validAyah) return;
                  setDraft(undefined);
                  onJump(surahNumber, ayahNumber);
                }}
              >
                {(['surah', 'ayah'] as const).map((field) => (
                  <PassageNumberField
                    key={field}
                    label={field === 'surah' ? 'Surah' : 'Ayah'}
                    inputRef={field === 'surah' ? surahInput : undefined}
                    value={draft[field]}
                    error={field === 'surah' ? surahError : ayahError}
                    onChange={(value) => {
                      if (/[^0-9]/.test(value)) return;
                      setDraft({ ...draft, [field]: value });
                      setBlurred((current) => ({ ...current, [field]: false }));
                    }}
                    onBlur={() =>
                      setBlurred((current) => ({ ...current, [field]: true }))
                    }
                  />
                ))}
                <Flex alignSelf="start" pt="4">
                  <chakra.button
                    type="submit"
                    aria-label="Go to ayah"
                    disabled={!validAyah}
                    css={actionStyles}
                  >
                    <LuCheck size={17} aria-hidden="true" />
                  </chakra.button>
                  <Popover.CloseTrigger asChild>
                    <chakra.button
                      type="button"
                      aria-label="Discard changes"
                      css={actionStyles}
                    >
                      <LuUndo2 size={16} aria-hidden="true" />
                    </chakra.button>
                  </Popover.CloseTrigger>
                </Flex>
              </chakra.form>
            )}
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}

function PassageNumberField({
  label,
  value,
  error,
  inputRef,
  onChange,
  onBlur,
}: {
  label: string;
  value: string;
  error?: string;
  inputRef?: Ref<HTMLInputElement>;
  onChange: (value: string) => void;
  onBlur: () => void;
}) {
  const { border } = useSemanticColors();
  const inputAppearance = useWindowInputAppearance();
  return (
    <Field.Root invalid={Boolean(error)} flex="1" minW="0" gap="1">
      <Field.Label fontSize="xs" lineHeight="16px" mb="0">
        {label}
      </Field.Label>
      <Input
        {...inputAppearance}
        ref={inputRef}
        size="xs"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        css={[
          inputAppearance?.css,
          {
            _invalid: {
              borderColor: border.error,
              _focus: { borderColor: border.error },
            },
          },
        ]}
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
      />
      {error && (
        <Field.ErrorText fontSize="10px" whiteSpace="nowrap">
          {error}
        </Field.ErrorText>
      )}
    </Field.Root>
  );
}

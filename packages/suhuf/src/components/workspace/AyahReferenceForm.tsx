import { Field, Input, chakra } from '@chakra-ui/react';
import { QURAN_DIVISION_COUNTS, QuranDivisionType } from '@muminbook/core';
import type { Surah } from '@muminbook/web/reading/types';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { useState, type ReactNode, type Ref } from 'react';

const surahLimit = QURAN_DIVISION_COUNTS[QuranDivisionType.Surah];

export function AyahReferenceForm({
  surahs,
  initialSurah,
  initialAyah,
  surahInput,
  disabled = false,
  onSubmit,
  renderActions,
}: {
  surahs: readonly Pick<Surah, 'uuid' | 'totalAyat'>[];
  initialSurah?: number;
  initialAyah?: number;
  surahInput?: Ref<HTMLInputElement>;
  disabled?: boolean;
  onSubmit: (surah: number, ayah: number) => void;
  renderActions: (valid: boolean) => ReactNode;
}) {
  const [draft, setDraft] = useState({
    surah: initialSurah === undefined ? '' : String(initialSurah),
    ayah: initialAyah === undefined ? '' : String(initialAyah),
  });
  const [blurred, setBlurred] = useState({ surah: false, ayah: false });
  const surahNumber = Number(draft.surah);
  const ayahNumber = Number(draft.ayah);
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
    : draft.surah || blurred.surah
      ? `Use 1–${surahLimit}`
      : undefined;
  const ayahError =
    ayahLimit !== undefined && !validAyah && (draft.ayah || blurred.ayah)
      ? `Use 1–${ayahLimit}`
      : undefined;

  return (
    <chakra.form
      display="flex"
      alignItems="start"
      gap="2"
      onSubmit={(event) => {
        event.preventDefault();
        if (validAyah && !disabled) onSubmit(surahNumber, ayahNumber);
      }}
    >
      {(['surah', 'ayah'] as const).map((field) => (
        <PassageNumberField
          key={field}
          label={field === 'surah' ? 'Surah' : 'Ayah'}
          inputRef={field === 'surah' ? surahInput : undefined}
          value={draft[field]}
          error={field === 'surah' ? surahError : ayahError}
          disabled={disabled}
          onChange={(value) => {
            if (/[^0-9]/.test(value)) return;
            setDraft((current) => ({ ...current, [field]: value }));
            setBlurred((current) => ({ ...current, [field]: false }));
          }}
          onBlur={() =>
            setBlurred((current) => ({ ...current, [field]: true }))
          }
        />
      ))}
      {renderActions(validAyah && !disabled)}
    </chakra.form>
  );
}

function PassageNumberField({
  label,
  value,
  error,
  inputRef,
  disabled,
  onChange,
  onBlur,
}: {
  label: string;
  value: string;
  error?: string;
  inputRef?: Ref<HTMLInputElement>;
  disabled: boolean;
  onChange: (value: string) => void;
  onBlur: () => void;
}) {
  const { border } = useSemanticColors();
  const inputAppearance = useWindowInputAppearance();
  return (
    <Field.Root
      invalid={Boolean(error)}
      flex="1"
      minW="0"
      gap="1"
      disabled={disabled}
    >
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

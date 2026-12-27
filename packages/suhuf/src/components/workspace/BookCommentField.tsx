import { Text, Textarea } from '@chakra-ui/react';
import { maxBookCommentLength, validateBookComment } from '@muminbook/core';
import { useId } from 'react';

export function BookCommentField({
  value,
  onChange,
  disabled,
  saveError,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  saveError: string;
}) {
  const descriptionId = useId();
  const error = value ? validateBookComment(value) : undefined;
  return (
    <>
      <Textarea
        aria-label="Private comment"
        aria-describedby={descriptionId}
        aria-invalid={error ? true : undefined}
        placeholder="Write a private comment"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
      <Text id={descriptionId} fontSize="xs" color="fg.muted" textAlign="end">
        {value.length} / {maxBookCommentLength}
      </Text>
      {(error || saveError) && (
        <Text role="alert" color="fg.error" fontSize="sm">
          {error || saveError}
        </Text>
      )}
    </>
  );
}

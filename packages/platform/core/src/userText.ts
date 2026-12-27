const visibleText =
  /[^\p{White_Space}\p{Default_Ignorable_Code_Point}\p{M}\p{Cc}]/u;
const controls = /\p{Cc}/gu;

export function validateUserText(
  value: string,
  {
    label,
    maxLength,
    multiline = false,
  }: {
    label: string;
    maxLength: number;
    multiline?: boolean;
  }
) {
  if (value.length > maxLength)
    return `${label} must be ${maxLength} characters or fewer.`;
  if (!visibleText.test(value)) return `${label} must contain visible text.`;
  if (
    value
      .match(controls)
      ?.some((character) => !multiline || !'\n\r\t'.includes(character))
  ) {
    return `${label} contains unsupported control characters.`;
  }
  return undefined;
}

export const maxBookCommentLength = 4_000;

export function validateBookComment(value: string) {
  return validateUserText(value, {
    label: 'Comment',
    maxLength: maxBookCommentLength,
    multiline: true,
  });
}

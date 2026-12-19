const previewLength = 1400;

export function bookPagePreview(text: string) {
  const excerpt = text.trim().slice(0, 350);
  if (!excerpt) return '';
  return `${excerpt} `
    .repeat(Math.ceil(previewLength / (excerpt.length + 1)))
    .slice(0, previewLength);
}

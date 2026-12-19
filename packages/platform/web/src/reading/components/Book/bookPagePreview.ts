const previewLength = 1400;

export function bookPagePreview(text: string, continuousExcerpt = false) {
  if (continuousExcerpt) return text.trim().slice(0, 3200);
  const excerpt = text.trim().slice(0, 350);
  if (!excerpt) return '';
  return `${excerpt} `
    .repeat(Math.ceil(previewLength / (excerpt.length + 1)))
    .slice(0, previewLength);
}

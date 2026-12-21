export function linkDestinationSurfaces(
  surface: { base: string; content: string },
  source?: string
) {
  // The Arabic Quran uses the content surface and translations and tafsir use the frame surface.
  const bookUsesFrame = Boolean(source && source !== 'indopak');
  return {
    section: bookUsesFrame ? surface.content : surface.base,
    field: bookUsesFrame ? surface.base : surface.content,
  };
}

export function linkDestinationSurfaces(surface: {
  base: string;
  content: string;
}) {
  return {
    section: surface.base,
    field: surface.content,
  };
}

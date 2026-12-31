const bookCovers = import.meta.glob<string>(
  ['./book-covers/*.jpg', './book-covers/*.png'],
  { eager: true, query: '?url', import: 'default' }
);

const requestedCovers = new Set<string>();

export function getBookCover(filename: string) {
  return bookCovers[`./book-covers/${filename}`];
}

export function preloadBookCovers() {
  for (const src of Object.values(bookCovers)) {
    if (requestedCovers.has(src)) continue;

    requestedCovers.add(src);
    const image = new Image();
    image.onerror = () => requestedCovers.delete(src);
    image.src = src;
  }
}

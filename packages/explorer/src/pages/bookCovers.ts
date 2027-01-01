const bookCovers = import.meta.glob<string>(
  ['./book-covers/*.jpg', './book-covers/*.png'],
  { eager: true, query: '?url', import: 'default' }
);
const bookCoverThumbnails = import.meta.glob<string>(
  './book-cover-thumbnails/*.webp',
  { eager: true, query: '?url', import: 'default' }
);
const bookSpines = import.meta.glob<string>('./book-spines/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

const requestedCovers = new Set<string>();

export function getBookCover(filename: string) {
  return bookCovers[`./book-covers/${filename}`];
}

export function getBookCoverThumbnail(filename: string) {
  const name = filename.replace(/\.(?:jpg|png)$/u, '');
  return bookCoverThumbnails[`./book-cover-thumbnails/${name}.webp`];
}

export function getBookSpine(filename: string) {
  const name = filename.replace(/\.(?:jpg|png)$/u, '');
  return bookSpines[`./book-spines/${name}.webp`];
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

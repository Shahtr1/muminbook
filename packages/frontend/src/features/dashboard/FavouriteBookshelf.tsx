import { getBookCoverThumbnail, getBookSpine } from '@muminbook/explorer';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import './favouriteBookshelf.css';

type ShelfBook = Pick<
  BookCatalogEntry,
  'uuid' | 'label' | 'image' | 'coverColor'
>;

export function FavouriteBookshelf({
  books,
  onOpen,
}: {
  books: ShelfBook[];
  onOpen?: (source: string, name: string) => void;
}) {
  const [preview, setPreview] = useState(books[0]?.uuid);
  const previewIndex = books.findIndex(({ uuid }) => uuid === preview);
  const featured = Math.max(0, previewIndex);
  const scrollRef = useRef<HTMLDivElement>(null);
  const settleTimer = useRef<number>(undefined);

  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  function previewCenteredBook(shelf: HTMLDivElement) {
    if (getComputedStyle(shelf).scrollSnapType === 'none') return;

    const center = shelf.getBoundingClientRect().left + shelf.clientWidth / 2;
    let closest: HTMLButtonElement | undefined;
    let distance = Infinity;
    for (const book of shelf.querySelectorAll<HTMLButtonElement>('button')) {
      const bounds = book.getBoundingClientRect();
      const gap = Math.abs(bounds.left + bounds.width / 2 - center);
      if (gap >= distance) continue;
      closest = book;
      distance = gap;
    }
    if (closest) setPreview(closest.dataset.source);
  }

  return (
    <div className="favourite-bookshelf">
      <div
        ref={scrollRef}
        className="favourite-bookshelf-scroll"
        data-bookshelf-scroll=""
        role="group"
        aria-label="Favourite books shelf"
        onScrollEnd={(event) => {
          window.clearTimeout(settleTimer.current);
          previewCenteredBook(event.currentTarget);
        }}
        onScroll={(event) => {
          const shelf = event.currentTarget;
          window.clearTimeout(settleTimer.current);
          settleTimer.current = window.setTimeout(
            () => previewCenteredBook(shelf),
            140
          );
        }}
      >
        <div className="favourite-bookshelf-track">
          {books.map(({ uuid, label, image, coverColor }, index) => {
            const cover = image && getBookCoverThumbnail(image);
            const spine = image && getBookSpine(image);
            return (
              <button
                type="button"
                key={uuid}
                className="favourite-bookshelf-book"
                data-source={uuid}
                data-cover={image}
                data-featured={index === featured || undefined}
                data-after-featured={index > featured || undefined}
                style={
                  {
                    '--book-color': coverColor,
                  } as CSSProperties
                }
                aria-label={label}
                onFocus={(event) => {
                  setPreview(uuid);
                  const shelf = scrollRef.current;
                  if (
                    shelf &&
                    event.currentTarget.matches(':focus-visible') &&
                    getComputedStyle(shelf).scrollSnapType !== 'none'
                  ) {
                    event.currentTarget.scrollIntoView({
                      block: 'nearest',
                      inline: 'center',
                    });
                  }
                }}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') setPreview(uuid);
                }}
                onClick={() => onOpen?.(uuid, label)}
              >
                <span className="favourite-bookshelf-volume" aria-hidden="true">
                  <span className="favourite-bookshelf-spine">
                    {spine ? (
                      <img
                        src={spine}
                        alt=""
                        decoding="async"
                        loading="lazy"
                        draggable={false}
                      />
                    ) : (
                      <span className="favourite-bookshelf-spine-title">
                        {label}
                      </span>
                    )}
                  </span>
                  <span className="favourite-bookshelf-cover">
                    <span>{label}</span>
                    {cover && (
                      <img
                        src={cover}
                        alt=""
                        decoding="async"
                        loading={index === featured ? 'eager' : 'lazy'}
                        draggable={false}
                      />
                    )}
                  </span>
                  <span className="favourite-bookshelf-pages" />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

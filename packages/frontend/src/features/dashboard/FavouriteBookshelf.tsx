import { getBookCoverThumbnail, getBookSpine } from '@muminbook/explorer';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import { useRef, useState, type CSSProperties } from 'react';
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
  const touchStart = useRef<{ id: number; x: number; y: number }>(undefined);
  const swiped = useRef(false);

  return (
    <div className="favourite-bookshelf">
      <div
        className="favourite-bookshelf-track"
        style={{ '--book-count': books.length } as CSSProperties}
        data-bookshelf-preview=""
        role="group"
        aria-label="Favourite books shelf"
        onPointerDown={(event) => {
          if (!event.isPrimary) return;
          swiped.current = false;
          if (event.pointerType === 'touch') {
            touchStart.current = {
              id: event.pointerId,
              x: event.clientX,
              y: event.clientY,
            };
          }
        }}
        onPointerCancel={(event) => {
          if (touchStart.current?.id === event.pointerId) {
            touchStart.current = undefined;
          }
        }}
        onPointerUp={(event) => {
          const start = touchStart.current;
          if (start?.id !== event.pointerId) return;
          touchStart.current = undefined;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (Math.abs(dx) < 28 || Math.abs(dx) <= Math.abs(dy)) return;

          swiped.current = true;
          const next = Math.min(
            books.length - 1,
            Math.max(0, featured + (dx < 0 ? 1 : -1))
          );
          setPreview(books[next]?.uuid);
        }}
        onClickCapture={(event) => {
          if (!swiped.current || event.detail === 0) return;
          event.stopPropagation();
        }}
      >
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
              onFocus={() => setPreview(uuid)}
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
  );
}

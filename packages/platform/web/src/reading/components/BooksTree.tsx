import {
  FileTree,
  type FileTreeAppearance,
  type FileTreeFolderContentsProps,
} from '../../ui/file-tree/FileTree';
import { ReadingSVG } from '../../ui/icons/ReadingSVG';
import type { IconProps } from '../../ui/icons/SVG';
import type { ComponentType } from 'react';
import { createContext, useContext } from 'react';
import { createNameSearch } from '@muminbook/core';
import { NoMatchingResults } from '../../ui/NoMatchingResults';
import { useBooks } from '../hooks/useBooks';

type BookEntry = { _id: string; name: string; type: 'file' };

const BookSearchContext = createContext('');

function BookContents({ children }: FileTreeFolderContentsProps<BookEntry>) {
  const { books, isPending, isError } = useBooks();
  const search = useContext(BookSearchContext);
  const filtered = search
    ? createNameSearch(search).filter(books, ({ label, author }) => [
        label,
        author,
      ])
    : books;
  if (search && !isPending && !isError && !filtered.length)
    return <NoMatchingResults />;
  return children({
    resources: filtered.map(({ uuid, label }) => ({
      _id: uuid,
      name: label,
      type: 'file',
    })),
    isPending,
    isError,
  });
}

export function BooksTree({
  onSelect,
  activeBookId,
  showRoot = true,
  appearance,
  bookIcon = ReadingSVG,
  search = '',
}: {
  search?: string;
  onSelect?: (source: string) => void;
  activeBookId?: string;
  showRoot?: boolean;
  appearance?: FileTreeAppearance;
  bookIcon?: ComponentType<IconProps>;
}) {
  return (
    <BookSearchContext.Provider value={search.trim()}>
      <FileTree<BookEntry>
        rootPath="books"
        rootLabel="Books"
        showRoot={showRoot}
        appearance={appearance}
        FolderContents={BookContents}
        fileIcon={bookIcon}
        activeFileId={activeBookId}
        onSelectFile={onSelect && ((book) => onSelect(book._id))}
      />
    </BookSearchContext.Provider>
  );
}

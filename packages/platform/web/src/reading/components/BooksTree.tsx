import {
  FileTree,
  type FileTreeAppearance,
  type FileTreeFolderContentsProps,
} from '../../ui/file-tree/FileTree';
import { ReadingSVG } from '../../ui/icons/ReadingSVG';
import type { IconProps } from '../../ui/icons/SVG';
import type { ComponentType } from 'react';
import { useBooks } from '../hooks/useBooks';

type BookEntry = { _id: string; name: string; type: 'file' };

function BookContents({ children }: FileTreeFolderContentsProps<BookEntry>) {
  const { books, isPending, isError } = useBooks();
  return children({
    resources: books.map(({ uuid, label }) => ({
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
}: {
  onSelect?: (source: string) => void;
  activeBookId?: string;
  showRoot?: boolean;
  appearance?: FileTreeAppearance;
  bookIcon?: ComponentType<IconProps>;
}) {
  return (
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
  );
}

import { ExplorerPanelTogglePreview } from './components/toolbar/ExplorerPanelTogglePreview';
import { ExplorerCreatePreview } from './components/toolbar/ExplorerCreatePreview';
import { BookPreview } from './pages/BookPreview';
import { BookWorkspacesDialogPreview } from './components/BookWorkspacesDialogPreview';
import { LibraryShowcasePreview } from './pages/LibraryShowcasePreview';
import { HStack } from '@chakra-ui/react';
import { createElement } from 'react';
import { FavouriteStar } from './components/icons/FavouriteStar';

export const explorerStudio = {
  specimens: [
    {
      category: 'patterns',
      name: 'Library favourite star',
      variants: 'Outline and filled',
      description: 'The star fills when a book is saved as a favourite.',
      usage: '<FavouriteStar filled={saved} />',
      Preview: () =>
        createElement(
          HStack,
          { gap: 4 },
          createElement(FavouriteStar, { filled: false }),
          createElement(FavouriteStar, { filled: true })
        ),
    },
    {
      category: 'patterns',
      name: 'Shared workspace chooser',
      variants: 'Existing studies, search, new Suhuf, cancel',
      description:
        'Shared dialog behavior with Explorer book actions: choose an existing Suhuf, search a long list, or create a new one.',
      usage:
        '<BookWorkspacesDialog book={name} workspaces={items} onSelect={open} onNew={create} onClose={close} onRetry={retry} />',
      Preview: BookWorkspacesDialogPreview,
    },
    {
      category: 'patterns',
      name: 'Library shelf and scroll cue',
      variants: 'Responsive cards, scrollable descriptions, reduced motion',
      description:
        'Scroll the shelf or use the arrow to browse more books. The cue disappears at the end.',
      usage: '<LibraryScrollCue itemCount={books.length} />',
      Preview: LibraryShowcasePreview,
    },
    {
      category: 'patterns',
      name: 'Library book',
      variants: 'Hardcover · Light paper · Dark mode parchment',
      description: 'Hover over the book on desktop to see its animated pages.',
      usage:
        '<Book uuid={book.uuid} captionTitle={book.label} imageSrc={cover} />',
      Preview: BookPreview,
    },
    {
      category: 'patterns',
      name: 'Explorer creation menu',
      variants: 'Document and Folder',
      description:
        'Create native Documents without extensions. Documents and folders share unique names within each folder. TXT and PDF are export formats in Suhuf.',
      usage: '<AddMenu onCreate={createResource} />',
      Preview: ExplorerCreatePreview,
    },
    {
      category: 'layout',
      name: 'Explorer panel toggles',
      variants: 'Navigation and Details · expanded and collapsed',
      description: 'Toggle the navigation and Details panels independently.',
      usage:
        '<ExplorerPanelToggle side="right" label="Details" expanded={open} controls={detailsId} onClick={toggle} />',
      Preview: ExplorerPanelTogglePreview,
    },
  ],
} as const;

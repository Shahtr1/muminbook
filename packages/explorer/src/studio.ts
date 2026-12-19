import { ExplorerPanelTogglePreview } from './components/toolbar/ExplorerPanelTogglePreview';
import { ExplorerCreatePreview } from './components/toolbar/ExplorerCreatePreview';
import { BookPreview } from './pages/BookPreview';
import { LibraryShowcasePreview } from './pages/LibraryShowcasePreview';

export const explorerStudio = {
  specimens: [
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

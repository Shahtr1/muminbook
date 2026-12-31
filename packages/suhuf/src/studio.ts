import { SuhufNavigationIcon } from './components/icons/SuhufNavigationIcon';
import { SourceLinkInterruptionPreview } from './components/workspace/SourceLinkInterruptionGuard';
import { MoveToOtherPaneIcon } from './components/icons/MoveToOtherPaneIcon';
import { SidebarRightIcon } from './components/icons/SidebarRightIcon';
import { ConnectionHistoryPreview } from './components/workspace/ConnectionHistorySidebar';
import {
  HiddenReadingToolbarsIcon,
  ReadingToolbarsIcon,
} from './components/icons/ReadingToolbarsIcon';
import { SuhufResizePreview } from './components/workspace/SuhufResizePreview';
import { SuhufPopoverPreview } from './components/workspace/SuhufPopoverPreview';
import { MaximizedReadingControlsPreview } from './components/workspace/MaximizedReadingControlsPreview';
import { QuranReadingPreview } from './components/workspace/QuranReadingPreview';
import { SahihReadingPreview } from './components/workspace/SahihReadingPreview';
import { OfflineLibraryPreview } from './components/workspace/OfflineLibraryPreview';
import { TafsirReadingPreview } from './components/workspace/TafsirReadingPreview';
import {
  SuhufSidebarRailPreview,
  SuhufTreePreview,
} from './components/sidebar/SuhufTreePreview';
import { suhufColors } from './suhufColors';
import { suhufIdentity } from './suhufIdentity';
import { DocumentEditorPreview } from './components/workspace/DocumentEditorPreview';
import { DocumentConflictReviewPreview } from './components/workspace/DocumentConflictReviewPreview';
import { BookCommentPopoverPreview } from './components/workspace/BookCommentPopover';
import { EditBookCommentPreview } from './components/workspace/EditBookComment';
import { BookmarksIcon } from './components/icons/BookmarksIcon';
import * as documentEditorIcons from './components/icons/DocumentEditorIcons';
import { createElement } from 'react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import {
  ConnectionsPreview,
  DocumentBacklinksPreview,
  PassageConnectionsPreview,
} from './components/workspace/ConnectionsPreview';
import * as connectionIcons from './components/icons/ConnectionIcons';
export { ConnectionReadingToolsMenuPreview } from './components/workspace/SahihReadingPreview';

export const suhufPlaybackSpecimen = {
  category: 'patterns',
  name: 'Suhuf recitation controls',
  variants: 'Light and dark sidebar rail',
  description:
    'Play, pause, or seek; the brand-colored surah and ayah reference follows playback.',
  usage:
    '<SadaWidget variant="rail" showIdle appearance={playbackAppearance}>{currentSurah}:{currentAyah}</SadaWidget>',
} as const;

export const suhufStudio = {
  tokens: Object.entries(suhufColors).map(
    ([role, colors]) =>
      ({
        name: `suhuf.${role}`,
        prop: `suhuf.${role}`,
        category: 'colors',
        section: 'colors',
        group: 'Suhuf palette',
        value: colors.light,
        conditions: { _dark: colors.dark },
      }) as const
  ),
  icons: [
    {
      name: 'Suhuf bookmarks',
      app: BookmarksIcon,
      searchTerms: 'reader saved passages bookmark list',
    },
    {
      name: 'Suhuf bookmark',
      app: ({ dimensions }: IconProps) =>
        createElement(BookmarksIcon, { dimensions, stacked: false }),
      searchTerms: 'reader toolbar bookmark',
    },
    ...Object.entries(connectionIcons).map(([name, Icon]) => ({
      name: name.replace(/([a-z])([A-Z])/g, '$1 $2'),
      app: ({ dimensions = '25px' }: IconProps) =>
        createElement(Icon, { size: dimensions }),
      searchTerms: 'connections book file source',
    })),
    ...Object.entries(documentEditorIcons).map(([name, Icon]) => ({
      name: `Document ${name.replace(/Icon$/, '').replace(/([a-z])([A-Z])/g, '$1 $2')}`,
      app: ({ dimensions = '25px' }: IconProps) =>
        createElement(Icon, { size: dimensions }),
      searchTerms: 'editor toolbar formatting font size',
    })),
    {
      name: 'Suhuf mark',
      app: suhufIdentity.icon,
      useOriginalColors: true,
      searchTerms: 'logo app loader',
    },
    {
      name: 'Suhuf navigation icon',
      app: SuhufNavigationIcon,
      searchTerms: 'sidebar features',
    },
    {
      name: 'Move to other pane',
      app: MoveToOtherPaneIcon,
      searchTerms: 'split document tab arrow',
    },
    {
      name: 'Suhuf history sidebar',
      app: SidebarRightIcon,
      searchTerms: 'connections history right sidebar',
    },
    {
      name: 'Reading toolbars',
      app: ReadingToolbarsIcon,
      searchTerms: 'reader sidebars focus',
    },
    {
      name: 'Hidden reading toolbars',
      app: HiddenReadingToolbarsIcon,
      searchTerms: 'reader sidebars focus slash',
    },
  ],
  specimens: [
    {
      category: 'patterns',
      name: 'Offline Suhuf',
      variants: 'One reader pane with saved book tabs',
      description: 'Choose a saved book and switch between editions.',
      usage:
        '<OfflineLibrary books={books} tabs={tabs} selected={selected} onOpen={open} />',
      Preview: OfflineLibraryPreview,
    },
    {
      category: 'patterns',
      name: 'Suhuf book comment',
      variants: 'Private comment on selected source wording',
      description: 'Write a private comment in an anchored Suhuf popover.',
      usage:
        '<BookCommentPopover source={source} passage={uuid} selectedText={selectedText} anchorRect={rect} onClose={close} />',
      Preview: BookCommentPopoverPreview,
    },
    {
      category: 'patterns',
      name: 'Suhuf edit comment',
      variants: 'Existing private comment, cancel and save',
      description:
        'Revise a saved comment without changing its selected source wording.',
      usage: '<EditBookComment id={id} comment={comment} onClose={close} />',
      Preview: EditBookCommentPreview,
    },
    {
      category: 'patterns',
      name: 'Suhuf reference repair',
      variants: 'Changed citation and preserved quotation provenance',
      description:
        'Open the sample citation or quotation and choose a replacement source.',
      usage:
        '<DocumentEditor onCitationOpen={followCitation} onChooseSource={chooseSource} />',
      Preview: () =>
        createElement(DocumentEditorPreview, { repairExample: true }),
    },
    {
      category: 'patterns',
      name: 'Suhuf Connections history',
      variants: 'Reading trail, back, forward, and current location',
      description:
        'Revisit saved Connections locations without changing the work panes.',
      usage:
        '<ConnectionHistoryPanel history={history} onNavigate={navigate} />',
      Preview: ConnectionHistoryPreview,
    },
    {
      category: 'patterns',
      name: 'Suhuf passage selection interruption',
      variants: 'Keep selecting or cancel selection',
      description:
        'Review the confirmation shown when leaving a passage selection task.',
      usage: '<SourceLinkInterruptionGuard />',
      Preview: SourceLinkInterruptionPreview,
    },
    {
      category: 'patterns',
      name: 'Suhuf passage connections',
      variants:
        'Search by category, multiple source selections, and the Document chooser',
      description:
        'Open related books, add a source link, or insert a quotation into an existing or new Document.',
      usage:
        '<PassageConnectionsContent books={relatedBooks} play={playAyah} onApply={openConnections} onCancel={dismiss} />',
      Preview: PassageConnectionsPreview,
    },
    {
      category: 'patterns',
      name: 'Suhuf Connections footnotes',
      variants: 'Reading controls menu and collapsible footnotes',
      description:
        'Quran, tafsir, and hadith books share the Connections toolbar and its mobile menu. Use it to adjust the current book’s size or check its reading position. Click the footnote strip to expand or collapse the footnotes.',
      usage:
        '<SahihFootnotes position="right" ayat={ayat} passageStore={passageStore} expanded={expanded} onToggle={toggle} />',
      Preview: () =>
        createElement(SahihReadingPreview, { footnotesPosition: 'right' }),
    },
    {
      category: 'patterns',
      name: 'Suhuf Connections',
      variants:
        'Source tabs, selection prompt, search by category, and panel toggle',
      description:
        'Search for books and Documents, open a matching folder’s results, and choose up to five sources. File destinations use an active line number without recoloring their text. Default book tabs wait for a passage selection.',
      usage:
        '<ConnectionSourcesPopover tabs={sources} books={books} onApply={saveSources} />',
      Preview: ConnectionsPreview,
    },
    {
      category: 'patterns',
      name: 'Suhuf Document backlinks',
      variants: 'Incoming private Documents, work-pane navigation',
      description:
        'Open Links in a work-pane Document and choose the sample note to return to its citing line.',
      usage: '<DocumentBacklinks fileId={fileId} />',
      Preview: DocumentBacklinksPreview,
    },
    {
      category: 'patterns',
      name: 'Suhuf saved-version review',
      variants:
        'Formatted read-only text, header, scrolling, saved/draft actions',
      description:
        'Compare the saved text below your draft. Choose either version or reset the example. The saved text keeps headings, formatting and direction.',
      usage:
        '<DocumentConflictReview saved={saved} onUseSaved={useSavedVersion} onKeepDraft={saveAfterReview} />',
      Preview: DocumentConflictReviewPreview,
    },
    {
      category: 'patterns',
      name: 'Suhuf document editor',
      variants:
        'Compact responsive tool groups, font dropdown, color swatches, nested alignment and direction, and checkmarks for active commands',
      description:
        'Edit the sample notes and select words to link to an ayah, book passage, or Document. Choose a font from the dropdown or a text color from the swatches. The sample quotation shows its edited status; compare or restore its original wording. Under Source, choose Book or Document to use the shared destination controls. Documents open read-only beside the note, with a searchable dropdown and optional line and column inputs. File destinations use the active line number. Resize to see tools move into categories and overflow.',
      usage:
        '<DocumentEditor name={name} content={content} onChange={setContent} />',
      Preview: DocumentEditorPreview,
    },
    {
      category: 'layout',
      name: 'Suhuf sidebar buttons',
      variants: 'Hover, selected, keyboard focus',
      description:
        'Select Library, My Files, or Search to see the sidebar highlight.',
      usage:
        '<WorkspaceSidebarRail openSection={openSection} selectedSection={selectedSection} onSelect={onSelect} />',
      Preview: SuhufSidebarRailPreview,
    },
    {
      category: 'layout',
      name: 'Suhuf file and book trees',
      variants:
        'File actions, nested folders, framed book icons, active book accents, scroll fades',
      description:
        'Select a book to see its active accent and open-book icon. Select a folder or file to try its actions, or resize My Files to see which actions fit. When Suhuf reopens with a file active, its file actions are available as soon as My Files loads.',
      usage:
        '<PersonalFilesHeading selected={resource} searchValue={search} onSearchChange={setSearch} onSelectRoot={clearSelection} onAction={runAction} />',
      Preview: SuhufTreePreview,
    },
    {
      category: 'layout',
      name: 'Suhuf maximized reading controls',
      variants:
        'Expanded, collapsed, restored, Quran playback, and ayah loading',
      description:
        'Show playback and select the sample ayah to see its reference while the recording loads. Restore the workspace to try the sidebar, bottom panel, and split toggles.',
      usage:
        '<MaximizedReadingControls title={title} playback={playback} splitControl={splitControl} toolbarsControl={toolbarsControl} onRestore={restore} />',
      Preview: MaximizedReadingControlsPreview,
    },
    {
      category: 'patterns',
      name: 'Suhuf Quran reading',
      variants:
        'Light, dark, global reading settings, text size, ayah jump, recitation word highlight',
      description:
        'Open Quran reading settings to search reciters and adjust division colors. Select the reading position to try the ayah jump, including its range errors, with sample positions in surahs 1 and 2.',
      usage:
        '<AyahJumpPopover surah={surah} ayah={ayah} surahs={surahs} onJump={navigate} />',
      Preview: QuranReadingPreview,
    },
    {
      category: 'patterns',
      name: 'Suhuf translation reading',
      variants: 'Light and dark, surah headings and numbered ayat',
      description:
        'Select an ayah under a surah heading, or select an inline footnote number to open its note in the bottom bar.',
      usage:
        '<EnglishContent data={ayat} surahs={surahs} appearance={sahihReadingAppearance} />',
      Preview: SahihReadingPreview,
    },
    {
      category: 'patterns',
      name: 'Suhuf tafsir reading',
      variants: 'Light and dark, passage coverage, paragraph selection',
      description: 'Browse a sample commentary passage with its ayah range.',
      usage:
        '<TafsirContent data={sections} viewport={viewport} textScale={100} />',
      Preview: TafsirReadingPreview,
    },
    {
      category: 'patterns',
      name: 'Suhuf popover',
      variants: 'Small, medium, large, optional arrow, file dialog',
      description:
        'Preview the Suhuf popover sizes or create a sample file in the Suhuf dialog.',
      usage: '<XPopoverContent size="md" showArrow={false}>…</XPopoverContent>',
      Preview: SuhufPopoverPreview,
    },
    {
      category: 'layout',
      name: 'Suhuf pane dividers',
      variants: 'Vertical ? horizontal ? hover ? drag ? keyboard focus',
      description:
        'Drag the dotted grip or use the arrow keys to resize panes with the shared workspace gutter. Select a tab to see how it joins the panel. Hover over a truncated title to read it in full.',
      usage:
        '<WorkspaceResizeHandle label="Resize sidebar" vertical {...props} />',
      Preview: SuhufResizePreview,
    },
  ],
} as const;

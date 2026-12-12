import { ExplorerPanelTogglePreview } from './components/toolbar/ExplorerPanelTogglePreview';

export const explorerStudio = {
  specimens: [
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

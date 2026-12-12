import { SuhufNavigationIcon } from './components/icons/SuhufNavigationIcon';
import { SuhufResizePreview } from './components/workspace/SuhufResizePreview';
import { suhufColors } from './suhufColors';
import { suhufIdentity } from './suhufIdentity';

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
  ],
  specimens: [
    {
      category: 'layout',
      name: 'Suhuf pane dividers',
      variants: 'Vertical ? horizontal ? hover ? drag ? keyboard focus',
      description:
        'Drag the dotted grip or use the arrow keys to resize the rounded panes. Select a tab to see how it joins the panel. Hover over a truncated title to read it in full.',
      usage: '<WorkspaceResizeHandle label="Resize sidebar" vertical ? />',
      Preview: SuhufResizePreview,
    },
  ],
} as const;

import type { SystemStyleObject } from '@chakra-ui/react';

export const workspaceDividerSize = 8;
export const workspaceSidebarRailWidth = { base: 40, sm: 48 };
export const workspaceTabMaxWidth = 180;
const workspaceHeaderHeight = 40;
export const workspacePaneMinHeight = workspaceHeaderHeight + 3;
export const workspaceHeaderActionWidth = { base: 26, md: 32 };
// Reserve space for the full action group, a tab label, and the overflow menu.
export const workspacePaneMinWidth = {
  base: workspaceHeaderActionWidth.base * 5 + 54,
  md: workspaceHeaderActionWidth.md * 5 + 54,
};

export function workspaceResizeRange(
  extent: number,
  minimumLeadingSize: number,
  minimumTrailingSize: number,
  maximum = 85
) {
  const available = extent - workspaceDividerSize;
  if (available <= 0) return { min: 15, max: maximum };
  const leading = Math.ceil((100 * minimumLeadingSize) / available);
  const trailing = 100 - Math.ceil((100 * minimumTrailingSize) / available);
  if (leading > trailing) {
    const fixed = Math.round(
      (100 * minimumLeadingSize) / (minimumLeadingSize + minimumTrailingSize)
    );
    return { min: fixed, max: fixed };
  }
  const max = Math.min(trailing, Math.max(leading, maximum));
  return { min: Math.min(max, Math.max(15, leading)), max };
}

export function workspacePaneBasis(percent: number) {
  return `0 0 var(--suhuf-resize-preview, calc(${percent}% - ${(percent * workspaceDividerSize) / 100}px))`;
}

export const workspaceFrame = {
  borderWidth: '1px',
  borderStyle: 'solid',
  borderRadius: '8px',
  overflow: 'hidden',
} as const;
export const workspaceTabList: SystemStyleObject = {
  alignItems: 'flex-end',
  justifyContent: 'flex-start',
  containerType: 'inline-size',
  h: `${workspaceHeaderHeight}px`,
  minH: `${workspaceHeaderHeight}px`,
  overflow: 'clip',
  '& [data-overflowed]': {
    visibility: 'hidden',
    position: 'absolute',
    insetInlineStart: 0,
    pointerEvents: 'none',
  },
};

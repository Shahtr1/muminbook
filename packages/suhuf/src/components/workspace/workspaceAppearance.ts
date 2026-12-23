import type { SystemStyleObject } from '@chakra-ui/react';

export const workspaceGutter = 6;
export const workspaceSidebarRailWidth = { base: 40, sm: 48 };
export const workspaceTabMaxWidth = 180;
const workspaceHeaderHeight = 40;
export const workspacePaneMinHeight = workspaceHeaderHeight + 3;
export const workspaceHeaderActionWidth = { base: 28, md: 32 };
const workspaceHeaderEndPadding = 4;
export const workspaceHeaderEndInset =
  workspaceGutter + 1 + workspaceHeaderEndPadding;
const mobileHeaderActionGap = 2;
export const workspaceHeaderActions = {
  alignItems: 'center',
  alignSelf: 'center',
  flexShrink: 0,
  h: '32px',
  pe: `${workspaceHeaderEndPadding}px`,
  gap: { base: `${mobileHeaderActionGap}px`, md: 0 },
} satisfies SystemStyleObject;
export const workspaceWindowHeaderAction = {
  w: { base: 'var(--window-header-control-width, 32px)', md: '28px' },
  h: { base: 'var(--window-header-control-height, 36px)', md: '28px' },
  minW: 0,
  flexShrink: 0,
  '& svg': {
    boxSize: { base: 'var(--window-header-icon-size, 22px)', md: '20px' },
  },
} satisfies SystemStyleObject;
// Leave room for pane actions, tabs, and the text column when resizing.
export const workspacePaneMinWidth = {
  base: 184,
  md: workspaceHeaderActionWidth.md * 5 + 54,
};

export function workspaceResizeRange(
  extent: number,
  minimumLeadingSize: number,
  minimumTrailingSize: number,
  maximum = 85
) {
  const available = extent - workspaceGutter;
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
  return `0 0 var(--suhuf-resize-preview, calc(${percent}% - ${(percent * workspaceGutter) / 100}px))`;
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

export const workspaceDividerSize = 8;

export function workspacePaneBasis(percent: number) {
  return `0 0 calc(${percent}% - ${(percent * workspaceDividerSize) / 100}px)`;
}

export const workspaceFrame = {
  borderWidth: '1px',
  borderStyle: 'solid',
  borderRadius: '8px',
  overflow: 'hidden',
} as const;
import type { SystemStyleObject } from '@chakra-ui/react';

export const workspaceTabList: SystemStyleObject = {
  alignItems: 'flex-start',
  h: '41px',
  minH: '41px',
  overflowX: 'auto',
  overflowY: 'hidden',
  // Flip the scrollport to move its native scrollbar above the tabs.
  transform: 'scaleY(-1)',
  '& [data-workspace-tab]': { transform: 'scaleY(-1)' },
  '&.suhuf-scrollbar::-webkit-scrollbar': { height: '5px' },
};

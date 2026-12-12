import type { SystemStyleObject } from '@chakra-ui/react';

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
export const workspaceTabList: SystemStyleObject = {
  alignItems: 'flex-end',
  justifyContent: 'flex-start',
  h: '40px',
  minH: '40px',
  overflow: 'clip',
  '& [data-overflowed]': {
    visibility: 'hidden',
    position: 'absolute',
    insetInlineStart: 0,
    pointerEvents: 'none',
  },
};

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

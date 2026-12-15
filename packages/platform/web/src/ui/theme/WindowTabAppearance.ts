import type { ComponentType } from 'react';
import type { SystemStyleObject } from '@chakra-ui/react';

export type WindowTabActionName = 'rename' | 'save' | 'cancel' | 'delete';

export const windowTabActionStyles = {
  display: 'grid',
  placeItems: 'center',
  h: '32px',
  w: { base: '36px', md: '32px' },
  p: 0,
  flexShrink: 0,
  borderRadius: 'sm',
  cursor: 'pointer',
  focusVisibleRing: 'inside',
} satisfies SystemStyleObject;

export interface WindowTabActionAppearance {
  icon?: ComponentType<{ size?: number }>;
  iconSize?: number;
  label?: string;
  tooltip?: string;
  styles?: SystemStyleObject;
}

export interface WindowTabAppearance {
  styles?: SystemStyleObject;
  activeStyles?: SystemStyleObject;
  iconStyles?: SystemStyleObject;
  iconSize?: string;
  /** Color or gradient for audio signals while this app is in the foreground. */
  audioIndicator?: { light: string; dark: string };
  playbackPopover?: SystemStyleObject;
  tooltipStyles?: SystemStyleObject;
  showDeleteOnActiveTab?: boolean;
  actions?: Partial<Record<WindowTabActionName, WindowTabActionAppearance>>;
}

import type { ComponentType } from 'react';
import type { SystemStyleObject } from '@chakra-ui/react';

export type WindowTabActionName = 'rename' | 'save' | 'cancel' | 'delete';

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
  tooltipStyles?: SystemStyleObject;
  closeDialogStyles?: SystemStyleObject;
  showDeleteOnActiveTab?: boolean;
  actions?: Partial<Record<WindowTabActionName, WindowTabActionAppearance>>;
}

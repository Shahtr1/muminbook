import { createContext, type ComponentType } from 'react';
import type {
  InputProps,
  Menu,
  SystemStyleObject,
  TextProps,
} from '@chakra-ui/react';
import type { IconProps } from '../icons/SVG';

export interface WindowAppearance {
  loadingIcon?: LoadingIcon;
  loadingIndicatorColor?: TextProps['color'];
  input?: Pick<InputProps, 'variant' | 'css'>;
  searchAdornmentColor?: TextProps['color'];
  searchActionStyles?: SystemStyleObject;
  header?: {
    appearanceToggleColor?: TextProps['color'];
    homeMark?: ComponentType;
    styles?: SystemStyleObject;
    fullNavigationMinWidth?: number;
  };
  popover?: SystemStyleObject;
  closeDialog?: SystemStyleObject;
  readerRail?: {
    surface: SystemStyleObject;
    button: SystemStyleObject;
    horizontalButton?: SystemStyleObject;
    labelFontSize?: TextProps['fontSize'];
    passageNumberFontSize?: TextProps['fontSize'];
  };
  menu?: {
    variant?: Menu.RootProps['variant'];
    showItemIcons?: boolean;
    content?: SystemStyleObject;
    item?: SystemStyleObject;
    labelColor?: TextProps['color'];
  };
  colors?: Partial<
    Record<
      | 'frame'
      | 'content'
      | 'divider'
      | 'icon'
      | 'iconHover'
      | 'iconActive'
      | 'gutter',
      { light: string; dark: string }
    >
  >;
}

type LoadingIcon = ComponentType<Pick<IconProps, 'dimensions'>>;

export const DefaultLoadingIconContext = createContext<LoadingIcon | undefined>(
  undefined
);

/** An undefined value represents a regular Muminbook page. */
export const WindowAppearanceContext = createContext<
  WindowAppearance | undefined
>(undefined);

import { createContext, type ComponentType } from 'react';
import type {
  InputProps,
  Menu,
  SystemStyleObject,
  TextProps,
} from '@chakra-ui/react';
import type { IconProps } from '@/ui/icons/SVG';

export interface WindowAppearance {
  loadingLogoSrc?: string;
  loadingIcon?: ComponentType<Pick<IconProps, 'dimensions'>>;
  input?: Pick<InputProps, 'variant' | 'css'>;
  menu?: {
    variant?: Menu.RootProps['variant'];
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

/** An undefined value represents a regular Muminbook page. */
export const WindowAppearanceContext = createContext<
  WindowAppearance | undefined
>(undefined);

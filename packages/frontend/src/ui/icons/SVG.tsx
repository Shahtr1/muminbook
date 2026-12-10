import { chakra, type BoxProps } from '@chakra-ui/react';
import { useState, type ReactNode } from 'react';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export interface IconProps {
  active?: boolean;
  activeColor?: string;
  dimensions?: string | number;
  absolute?: boolean;
  absoluteStyles?: Pick<BoxProps, 'top' | 'bottom' | 'left' | 'right'>;
}

export const SVG = ({
  dimensions,
  children,
  active = true,
  activeColor,
  defaultColor,
  viewBox,
  absolute = false,
  absoluteStyles,
  widthHeight = [],
}: IconProps & {
  children: ReactNode;
  defaultColor?: string;
  viewBox?: string;
  style?: BoxProps['style'];
  widthHeight?: number[];
}) => {
  let width = 0;
  let height = 0;
  if (widthHeight.length > 0) {
    width = widthHeight[0];
    height = widthHeight[1];
  }

  const { state } = useSemanticColors();

  const defaultActiveColor = state.active;
  const defaultDefaultColor = state.default;

  const computedActiveColor = activeColor ?? defaultActiveColor;
  const computedDefaultColor = defaultColor ?? defaultDefaultColor;

  const [isHovered, setIsHovered] = useState(false);

  const abStyles = {
    position: 'absolute' as const,
    ...absoluteStyles,
  };

  return (
    <chakra.svg
      width={width || dimensions}
      height={height || dimensions}
      viewBox={viewBox}
      fill={isHovered || active ? computedActiveColor : computedDefaultColor}
      xmlns="http://www.w3.org/2000/svg"
      cursor="pointer"
      overflow="visible"
      {...(absolute ? abStyles : {})}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {children}
    </chakra.svg>
  );
};

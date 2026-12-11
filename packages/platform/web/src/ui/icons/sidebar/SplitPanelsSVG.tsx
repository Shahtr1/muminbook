import { useToken } from '@chakra-ui/react';
import { useSemanticColors } from '../../theme/hooks/useSemanticColors';
import { SVG, type IconProps } from '../SVG';

export const SplitPanelsSVG = ({
  active,
  activeColor,
  dimensions = '20px',
  stacked = false,
}: IconProps & { stacked?: boolean }) => {
  const { surface } = useSemanticColors();
  const [bgColor] = useToken('colors', [surface.base]);

  return (
    <SVG
      dimensions={dimensions}
      active={active}
      activeColor={activeColor}
      viewBox="0 0 24 24"
    >
      <g transform={stacked ? 'rotate(90 12 12)' : undefined}>
        <rect
          x="2.5"
          y="2.5"
          width="19"
          height="19"
          rx="2"
          fill={active ? bgColor : activeColor}
        />
        <rect
          x={active ? 2.5 : 3.5}
          y={active ? 2.5 : 3.5}
          width={active ? 8.5 : 7.5}
          height={active ? 19 : 17}
          rx="1"
          fill={active ? activeColor : bgColor}
        />
        <rect
          x="13"
          y={active ? 2.5 : 3.5}
          width={active ? 8.5 : 7.5}
          height={active ? 19 : 17}
          rx="1"
          fill={active ? activeColor : bgColor}
        />
      </g>
    </SVG>
  );
};

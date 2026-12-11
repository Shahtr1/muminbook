import type { IconProps } from '../SVG';
import { SplitPanelsSVG } from './SplitPanelsSVG';

export const SplitVerticalSVG = (props: IconProps) => (
  <SplitPanelsSVG {...props} stacked />
);

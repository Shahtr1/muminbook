import { SVG, type IconProps } from '@muminbook/web/ui/icons/SVG';
import controller from './game-controller.svg?no-inline';

export function GamesIcon(props: IconProps) {
  return (
    <SVG dimensions="25px" viewBox="0 0 72 72" {...props}>
      <use href={`${controller}#controller`} />
    </SVG>
  );
}

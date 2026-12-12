import { useId } from 'react';
import type { IconBaseProps } from 'react-icons';
import { LuWrench } from 'react-icons/lu';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';

const slash = 'M3 3l18 18';

type ToolbarIconProps = IconBaseProps &
  Pick<IconProps, 'dimensions' | 'active' | 'activeColor'> & {
    monochrome?: boolean;
  };

export function ReadingToolbarsIcon({
  size = 20,
  dimensions,
  active = true,
  activeColor,
  monochrome,
  hidden,
  ...props
}: ToolbarIconProps & { hidden?: boolean }) {
  const maskId = useId();
  const stroke =
    active && !monochrome ? (activeColor ?? 'currentColor') : 'currentColor';

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={dimensions ?? size}
      height={dimensions ?? size}
      fill="none"
      stroke={stroke}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {hidden && (
        <mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="24"
          height="24"
        >
          <rect width="24" height="24" fill="white" stroke="none" />
          <path d={slash} stroke="black" strokeWidth="5" />
        </mask>
      )}
      <g mask={hidden ? `url(#${maskId})` : undefined}>
        <LuWrench size="100%" stroke={stroke} strokeWidth={1.8} />
      </g>
      {hidden && <path d={slash} />}
    </svg>
  );
}

export function HiddenReadingToolbarsIcon(props: ToolbarIconProps) {
  return <ReadingToolbarsIcon {...props} hidden />;
}

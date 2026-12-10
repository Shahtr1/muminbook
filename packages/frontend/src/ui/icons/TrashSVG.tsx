import { SVG, type IconProps } from '@/ui/icons/SVG';
import { useId } from 'react';

export const TrashSVG = ({
  activeColor = 'brand.700',
  dimensions = '25px',
  empty = true,
  monochrome = false,
  ...props
}: IconProps & { empty?: boolean; monochrome?: boolean }) => {
  const id = useId();
  const glassId = `${id}-glass`;
  const rim = monochrome ? 'currentColor' : '#4a7380';

  return (
    <SVG
      {...props}
      dimensions={dimensions}
      activeColor={activeColor}
      viewBox="0 0 32 32"
    >
      {!monochrome && (
        <defs>
          <linearGradient id={glassId} x2="100%" y2="32%">
            <stop stopColor="#a9ccd4" />
            <stop offset=".28" stopColor="#effafb" />
            <stop offset=".67" stopColor="#c8e9ed" />
            <stop offset="1" stopColor="#77a8b6" />
          </linearGradient>
        </defs>
      )}
      <ellipse
        cx="16"
        cy="10"
        rx="11.5"
        ry="4.4"
        fill={monochrome ? undefined : '#5d8995'}
        opacity={monochrome ? 0.28 : undefined}
      />
      {!empty && (
        <g stroke={rim} strokeWidth="1.15" strokeLinejoin="round">
          <path
            d="m16 12 1.8-8.3 5.1-1.6 3.7 3.6-1.8 5.7Z"
            fill={monochrome ? undefined : '#9bd3d8'}
          />
          <path
            d="m7.9 11.2-.8-6.7 5.6-2.3 4.4 2.6 2.2 7.4Z"
            fill={monochrome ? undefined : '#f4fcfd'}
          />
          {!monochrome && (
            <path
              d="m8.9 5 3.4.8.8-2.9m6.2 1.2 1.4 2.2 4.7.1"
              fill="none"
              stroke="#6b99a5"
            />
          )}
        </g>
      )}
      <path
        d="M4.5 10a11.5 4.4 0 0 0 23 0l-2.8 15.2c-.5 2.5-4.1 4.2-8.7 4.2s-8.2-1.7-8.7-4.2Z"
        fill={monochrome ? undefined : `url(#${glassId})`}
        fillOpacity={monochrome ? 0.18 : undefined}
        stroke={rim}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {!monochrome && (
        <path
          d="M5.2 10a10.8 3.7 0 0 0 21.6 0M8 13.4l1.9 10.8"
          fill="none"
          stroke="#f0fbfc"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      )}
      {[0, 120, 240].map((angle) => (
        <path
          key={angle}
          d="M11.8 18q1.8-3.5 4.3-3.3 1.8.1 3.2 1.9l.8-.9.2 3.6-3.6-.2 1-1.1q-1.7-2.2-3.9 1.1Z"
          transform={`rotate(${angle} 16 20.6) translate(1.6 1.7) scale(.9)`}
        />
      ))}
    </SVG>
  );
};

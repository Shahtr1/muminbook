import { Box, chakra } from '@chakra-ui/react';
import type { ReactNode } from 'react';

export function ProgressRing({
  value,
  size,
  thickness,
  color,
  trackColor,
  children,
}: {
  value: number;
  size: string;
  thickness: string;
  color: string;
  trackColor: string;
  children: ReactNode;
}) {
  const progress = Math.min(100, Math.max(0, value));
  const filled = 2.64 * progress;
  return (
    <Box
      display="inline-block"
      position="relative"
      fontSize={size}
      role="progressbar"
      aria-valuenow={progress}
    >
      <chakra.svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        aria-hidden="true"
      >
        <chakra.circle
          cx={50}
          cy={50}
          r={42}
          fill="none"
          stroke={trackColor}
          strokeWidth={thickness}
        />
        <chakra.circle
          cx={50}
          cy={50}
          r={42}
          fill="none"
          stroke={color}
          strokeWidth={thickness}
          strokeDasharray={`${filled} ${264 - filled}`}
          strokeDashoffset={66}
        />
      </chakra.svg>
      <Box
        position="absolute"
        top="50%"
        left="50%"
        width="full"
        transform="translate(-50%, -50%)"
        textAlign="center"
        fontSize="0.24em"
      >
        {children}
      </Box>
    </Box>
  );
}

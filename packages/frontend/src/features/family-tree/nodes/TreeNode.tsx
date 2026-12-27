import { Handle, Position } from '@xyflow/react';
import { useColorModeValue } from '@muminbook/web/ui/theme/ColorMode';
import type { ReactNode } from 'react';
import { Flex, Text } from '@chakra-ui/react';

export const CommonTextNode = ({
  data,
  width = '100%',
  color = useColorModeValue('node', 'whiteAlpha.900'),
}) => {
  return (
    <Flex
      w={width}
      flexDirection="column"
      fontSize="5px"
      justify="center"
      align="center"
    >
      {data.biblicalName !== data.islamicName && (
        <Text textAlign="center" color={color}>
          {data.biblicalName}
        </Text>
      )}
      <Text textAlign="center" color={color} fontSize="1.4em" fontWeight="bold">
        {data.islamicName}
      </Text>
      {data.arabicName && (
        <Text
          lang="ar"
          dir="rtl"
          fontFamily="ArabicFont, serif"
          textAlign="center"
          color={color}
          fontSize="13px"
          lineHeight="1.2"
        >
          {data.arabicName}
        </Text>
      )}
    </Flex>
  );
};

const handlePositions = {
  top: Position.Top,
  bottom: Position.Bottom,
  left: Position.Left,
  right: Position.Right,
};

export function TreeNode({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      {(['target', 'source'] as const).flatMap((type) =>
        Object.entries(handlePositions).map(([id, position]) => (
          <Handle
            key={type + id}
            id={id}
            type={type}
            position={position}
            isConnectable={false}
            isConnectableStart={false}
            isConnectableEnd={false}
            style={{
              background: 'transparent',
              border: 'none',
              width: 0,
              height: 0,
            }}
          />
        ))
      )}
    </>
  );
}

import { Box, Flex, Text } from '@chakra-ui/react';

import { Tooltip } from '../../ui/tooltip';
import { MdNumbers } from 'react-icons/md';
import { DivisionRowFrame } from './DivisionRowFrame';

export const OtherDivisionRow = ({
  item,
  style,
  ariaAttributes,
  isSelected,
  onClick,
  borderColor,
  hoverColor,
  activeColor,
  infoColor,
}) => {
  return (
    <DivisionRowFrame
      {...{
        style,
        ariaAttributes,
        isSelected,
        onClick,
        borderColor,
        hoverColor,
        activeColor,
      }}
      singleLine
    >
      <Text
        truncate
        minW={0}
        fontSize={{ base: 'text12', md: '13px' }}
        fontWeight={{ base: 'normal', md: 'medium' }}
      >
        {item.number}. {item.label}
      </Text>
      <Tooltip
        variant="inverted"
        content={`Total ayat: ${item.totalAyat}`}
        positioning={{
          placement: 'right',
        }}
      >
        <Flex
          align="center"
          flexShrink={0}
          fontSize={{ base: '10px', md: '11px' }}
          fontVariantNumeric="tabular-nums"
          gap="2px"
          color={infoColor}
        >
          <Box display="flex" alignItems="center">
            <MdNumbers size={10} />
          </Box>

          <Text lineHeight="1" color={infoColor}>
            {item.totalAyat}
          </Text>
        </Flex>
      </Tooltip>
    </DivisionRowFrame>
  );
};

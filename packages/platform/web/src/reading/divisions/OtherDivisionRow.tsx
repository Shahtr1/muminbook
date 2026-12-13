import React from 'react';
import { Box, chakra, Flex, Text } from '@chakra-ui/react';

import { Tooltip } from '../../ui/tooltip';
import { MdNumbers } from 'react-icons/md';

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
    <div style={style} {...ariaAttributes}>
      <Flex h="100%" borderBottom="1px solid" borderColor={borderColor} py={1}>
        <chakra.button
          type="button"
          aria-current={isSelected || undefined}
          display="flex"
          cursor="pointer"
          w="100%"
          minW={0}
          _hover={{ bgColor: isSelected ? activeColor : hoverColor }}
          bgColor={isSelected ? activeColor : 'transparent'}
          borderRadius="sm"
          p={1}
          onClick={onClick}
          justifyContent="space-between"
          alignItems="center"
          gap={2}
        >
          <Text truncate fontSize="text12">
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
              fontSize="10px"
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
        </chakra.button>
      </Flex>
    </div>
  );
};

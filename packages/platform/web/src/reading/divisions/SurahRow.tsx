import React from 'react';
import { Box, chakra, Flex, Text } from '@chakra-ui/react';

import { Tooltip } from '../../ui/tooltip';
import { MdNumbers } from 'react-icons/md';

const SurahRow = ({
  surah,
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
      <Flex w="100%" borderBottom="1px solid" borderColor={borderColor} py={1}>
        <chakra.button
          type="button"
          aria-current={isSelected || undefined}
          display="flex"
          cursor="pointer"
          w="100%"
          _hover={{ bgColor: isSelected ? activeColor : hoverColor }}
          bgColor={isSelected ? activeColor : 'transparent'}
          borderRadius="sm"
          flexDirection="column"
          p={1}
          onClick={onClick}
        >
          <Flex justify="space-between" align="center">
            <Text whiteSpace="nowrap" fontSize="10px">
              {surah.uuid}. {surah.transliteration}
            </Text>

            <Text color={infoColor} fontSize="10px">
              {surah.revelationPlace === 'mecca' ? 'Meccan' : 'Medinan'}
            </Text>
          </Flex>

          <Flex justify="space-between" align="center">
            <Tooltip
              variant="inverted"
              content={surah.meaning}
              positioning={{
                placement: 'right',
              }}
            >
              <Text
                color={infoColor}
                fontSize="10px"
                whiteSpace="nowrap"
                overflow="hidden"
                textOverflow="ellipsis"
              >
                {surah.meaning}
              </Text>
            </Tooltip>

            <Tooltip
              variant="inverted"
              content={`Total ayat: ${surah.totalAyat}`}
              positioning={{
                placement: 'right',
              }}
            >
              <Flex align="center" color={infoColor} fontSize="10px" gap="2px">
                <Box display="flex" alignItems="center">
                  <MdNumbers size={10} />
                </Box>

                <Text lineHeight="1" color={infoColor}>
                  {surah.totalAyat}
                </Text>
              </Flex>
            </Tooltip>
          </Flex>
        </chakra.button>
      </Flex>
    </div>
  );
};

export default SurahRow;

import React from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';

import { Tooltip } from '@/components/ui/tooltip';
import { MdNumbers } from 'react-icons/md';

const SurahRow = ({
  surah,
  style,
  ariaAttributes,
  isSelected,
  onClick,
  borderColor,
  hoverColor,
  infoColor,
}) => {
  return (
    <div style={style} {...ariaAttributes}>
      <Flex w="100%" borderBottom="1px solid" borderColor={borderColor} py={1}>
        <Flex
          cursor="pointer"
          w="100%"
          _hover={{ bgColor: hoverColor }}
          bgColor={isSelected ? hoverColor : 'transparent'}
          borderRadius="sm"
          direction="column"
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
        </Flex>
      </Flex>
    </div>
  );
};

export default SurahRow;

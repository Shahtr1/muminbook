import { Box, Flex, Text } from '@chakra-ui/react';

import { Tooltip } from '../../ui/tooltip';
import { MdNumbers } from 'react-icons/md';
import { DivisionRowFrame } from './DivisionRowFrame';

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
    >
      <Flex
        justify="space-between"
        align="center"
        minW={0}
        gap={{ base: 0, md: 2 }}
      >
        <Text
          truncate
          minW={0}
          fontSize={{ base: '10px', md: '13px' }}
          fontWeight={{ base: 'normal', md: 'medium' }}
        >
          {surah.uuid}. {surah.transliteration}
        </Text>

        <Text
          color={infoColor}
          fontSize={{ base: '10px', md: '11px' }}
          flexShrink={0}
        >
          {surah.revelationPlace === 'mecca' ? 'Meccan' : 'Medinan'}
        </Text>
      </Flex>

      <Flex
        justify="space-between"
        align="center"
        minW={0}
        gap={{ base: 0, md: 2 }}
      >
        <Tooltip
          variant="inverted"
          content={surah.meaning}
          positioning={{
            placement: 'right',
          }}
        >
          <Text
            color={infoColor}
            fontSize={{ base: '10px', md: '12px' }}
            minW={0}
            truncate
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
          <Flex
            align="center"
            flexShrink={0}
            color={infoColor}
            fontSize={{ base: '10px', md: '11px' }}
            gap="2px"
          >
            <Box display="flex" alignItems="center">
              <MdNumbers size={10} />
            </Box>

            <Text lineHeight="1" color={infoColor}>
              {surah.totalAyat}
            </Text>
          </Flex>
        </Tooltip>
      </Flex>
    </DivisionRowFrame>
  );
};

export default SurahRow;

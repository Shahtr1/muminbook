import { Box, Flex, Text } from '@chakra-ui/react';

import { Tooltip } from '../../ui/tooltip';
import { MdNumbers } from 'react-icons/md';
import { DivisionRowFrame } from './DivisionRowFrame';

const JuzRow = ({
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
    >
      <Flex align="center" minW={0}>
        <Text
          truncate
          minW={0}
          fontSize={{ base: '10px', md: '13px' }}
          fontWeight={{ base: 'normal', md: 'medium' }}
        >
          {item.uuid}. {item.transliteration}
        </Text>
      </Flex>

      <Flex
        justify="space-between"
        align="center"
        minW={0}
        gap={{ base: 0, md: 2 }}
      >
        <Text
          fontSize={{ base: 'text13', md: '15px' }}
          minW={0}
          truncate
          fontFamily="ArabicFont"
        >
          {item.name}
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
      </Flex>
    </DivisionRowFrame>
  );
};

export default JuzRow;

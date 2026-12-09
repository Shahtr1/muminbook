import { Box, chakra, Collapsible, Flex, Icon, Text } from '@chakra-ui/react';

import { Tooltip } from '@/components/ui/tooltip';
import { ChevronDownIcon, ChevronRightIcon } from '@/ui/icons/chakraIcons';
import { useState } from 'react';
import { FolderSVG } from '@/ui/icons/FolderSVG';
import { FileSVG } from '@/ui/icons/FileSVG';
import { useReadings } from '@/features/reading/hooks/useReadings';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const ReadingsTree = ({ onSelect }) => {
  const { text } = useSemanticColors();
  const defaultTextColor = text.primary;
  const [isExpanded, setIsExpanded] = useState(false);

  const { readings, isPending } = useReadings();

  const toggle = () => {
    const nextExpanded = !isExpanded;
    setIsExpanded(nextExpanded);
  };

  return (
    <Box w="full">
      <chakra.button
        type="button"
        aria-expanded={isExpanded}
        display="flex"
        width="full"
        alignItems="center"
        textAlign="start"
        p={1}
        cursor="pointer"
        borderRadius="sm"
        data-group=""
        onClick={toggle}
      >
        <Icon
          mr={2}
          fontSize="text13"
          color={defaultTextColor}
          as={isExpanded ? ChevronDownIcon : ChevronRightIcon}
        />
        <Flex as="span" align="center" gap="5px" overflow="hidden">
          <FolderSVG dimensions="13px" />
          <Tooltip
            content="Readings"
            variant="inverted"
            positioning={{
              placement: 'right-end',
            }}
          >
            <Text
              as="span"
              whiteSpace="nowrap"
              fontSize="text12"
              _groupHover={{ color: 'brand.600' }}
            >
              Readings
            </Text>
          </Tooltip>
        </Flex>
      </chakra.button>

      <Collapsible.Root open={isExpanded}>
        <Collapsible.Content>
          {!isPending &&
            readings?.map((res) => {
              const source = res.uuid;
              return (
                <Box key={source} pl={2}>
                  <Flex
                    align="center"
                    p={1}
                    cursor="pointer"
                    gap="5px"
                    onClick={
                      typeof onSelect === 'function'
                        ? () => onSelect(source)
                        : undefined
                    }
                    borderRadius="sm"
                    role="group"
                  >
                    <FileSVG dimensions="12px" activeColor="brand.500" />

                    <Tooltip
                      content={res.label}
                      variant="inverted"
                      positioning={{
                        placement: 'right-end',
                      }}
                    >
                      <Text
                        fontSize="text12"
                        whiteSpace="nowrap"
                        _groupHover={{ color: 'brand.600' }}
                      >
                        {res.label}
                      </Text>
                    </Tooltip>
                  </Flex>
                </Box>
              );
            })}
        </Collapsible.Content>
      </Collapsible.Root>
    </Box>
  );
};

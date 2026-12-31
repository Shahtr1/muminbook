import { explorerScrollbarClassName } from './scrollbar/ExplorerScrollbar';
import { Box, Flex, Icon, Text } from '@chakra-ui/react';
import { FileSVG } from '@muminbook/web/ui/icons/FileSVG';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { TrashSVG } from '@muminbook/web/ui/icons/TrashSVG';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { IconType } from 'react-icons';
import type { Resource } from '../files/types';

export function ExplorerDetails({
  open,
  title,
  summaryIcon: SummaryIcon,
  resource,
  count,
  inBin,
}: {
  open: boolean;
  title: string;
  summaryIcon?: IconType;
  resource?: Resource;
  count?: number;
  inBin: boolean;
}) {
  const { border, brand, surface, icon } = useSemanticColors();

  return (
    <Box
      as="aside"
      id="explorer-details"
      aria-label="Details"
      className={explorerScrollbarClassName}
      display={{ base: 'none', lg: open ? 'block' : 'none' }}
      w="clamp(248px, 24%, 360px)"
      flexShrink={0}
      bg={surface.base}
      borderInlineStartWidth="1px"
      borderColor={border.light}
      overflowY="auto"
    >
      <Flex
        minH="174px"
        justify="center"
        align="center"
        bg={surface.subtle}
        borderBottomWidth="1px"
        borderColor={border.light}
      >
        {!resource && SummaryIcon ? (
          <Icon
            as={SummaryIcon}
            boxSize="64px"
            strokeWidth={1.25}
            color={{ base: brand.dark, _dark: brand.primary }}
            aria-hidden="true"
          />
        ) : resource?.type === 'file' ? (
          <FileSVG dimensions="72px" activeColor="brand.500" />
        ) : inBin && !resource ? (
          <TrashSVG dimensions="76px" empty={!count} />
        ) : (
          <FolderSVG dimensions="78px" />
        )}
      </Flex>
      <Box p={5}>
        <Text
          as="h2"
          fontSize="md"
          fontWeight="semibold"
          overflowWrap="anywhere"
        >
          {resource?.name ?? title}
        </Text>
        {resource ? (
          <Box as="dl" mt={4}>
            <Text as="dt" fontWeight="semibold">
              Type
            </Text>
            <Text as="dd" mt={1} color={icon.muted}>
              {resource.type === 'folder' ? 'Folder' : 'File'}
            </Text>
            {resource.path && (
              <>
                <Text as="dt" mt={4} fontWeight="semibold">
                  Location
                </Text>
                <Text as="dd" mt={1} color={icon.muted} overflowWrap="anywhere">
                  {resource.path}
                </Text>
              </>
            )}
          </Box>
        ) : (
          count !== undefined && (
            <>
              <Text color={icon.muted} mt={1}>
                {count} {count === 1 ? 'item' : 'items'}
              </Text>
              <Text
                mt={4}
                borderWidth="1px"
                borderColor={border.light}
                rounded="md"
                p={3}
              >
                Select a file or folder to see its details.
              </Text>
            </>
          )
        )}
      </Box>
    </Box>
  );
}

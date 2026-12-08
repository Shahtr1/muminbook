import type { FlexProps } from '@chakra-ui/react';
import type {
  ResourceItemData,
  ResourceActions,
} from '@/features/explorer/types';
import { useEffect, useState } from 'react';
import { Flex, Text, useBreakpointValue } from '@chakra-ui/react';
import { Tooltip } from '@/components/ui/tooltip';
import { FileSVG } from '@/ui/icons/FileSVG';
import { ItemToolbar } from '@/features/explorer/components/toolbar/ItemToolbar';
import { ResourcesActionItems } from '@/features/explorer/components/ResourcesActionItems';

interface FileProps
  extends
    ResourceActions,
    Omit<FlexProps, keyof ResourceActions | 'onClick' | 'resource'> {
  onClick?: FlexProps['onClick'];
  folderPath?: string;
  resource: ResourceItemData;
}
export const File = ({
  onClick,
  width,
  folderPath,
  resource,
  onRename,
  onMoveToTrash,
  onRestore,
  onDelete,
  onMove,
  onCopy,
  ...rest
}: FileProps) => {
  const dimensions = useBreakpointValue({
    base: '40px',
    sm: '60px',
  });

  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted) return null;

  return (
    <Flex
      data-testid="file-item"
      data-resource-id={resource.id ?? resource._id}
      data-resource-name={resource.name}
      width={width}
      cursor="pointer"
      position="relative"
      justify="center"
      align="center"
      {...rest}
    >
      <ItemToolbar
        children={
          <ResourcesActionItems
            resource={resource}
            pathFromUrl={folderPath}
            onRename={onRename}
            onMoveToTrash={onMoveToTrash}
            onRestore={onRestore}
            onDelete={onDelete}
            onMove={onMove}
            onCopy={onCopy}
          />
        }
      />
      <Flex
        justify="center"
        align="center"
        flexDirection="column"
        onClick={onClick}
        overflow="hidden"
      >
        <FileSVG dimensions={dimensions} activeColor="brand.500" />
        <Tooltip
          content={resource.name}
          showArrow
          positioning={{
            placement: 'bottom',
          }}
        >
          <Text
            fontSize={{ base: '10px', sm: 'text13' }}
            color="brand.500"
            fontWeight="medium"
            overflow="hidden"
            textOverflow="ellipsis"
            whiteSpace="nowrap"
            maxW="100%"
          >
            {resource.name}
          </Text>
        </Tooltip>
      </Flex>
    </Flex>
  );
};

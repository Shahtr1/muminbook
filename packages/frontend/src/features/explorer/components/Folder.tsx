import type { FlexProps } from '@chakra-ui/react';
import type {
  ResourceItemData,
  ResourceActions,
} from '@/features/explorer/types';
import { useEffect, useState } from 'react';
import { FolderSVG } from '@/ui/icons/FolderSVG';
import { Flex, Text, useBreakpointValue } from '@chakra-ui/react';
import { Tooltip } from '@/components/ui/tooltip';
import { ItemToolbar } from '@/features/explorer/components/toolbar/ItemToolbar';
import { ResourcesActionItems } from '@/features/explorer/components/ResourcesActionItems';
import { useAccessTracker } from '@/features/explorer/hooks/useAccessTracker';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import { useLocation, useNavigate } from 'react-router-dom';

interface FolderProps
  extends
    ResourceActions,
    Omit<FlexProps, keyof ResourceActions | 'onClick' | 'resource'> {
  onClick?: () => void;
  folderPath?: string;
  resource: ResourceItemData;
  dimensions?: string;
  isMainEntry?: boolean;
  showLabel?: boolean;
}
export const Folder = ({
  onClick,
  width,
  folderPath,
  resource,
  dimensions: customDimensions,
  bgColor,
  shadow,
  onRename,
  onMoveToTrash,
  onRestore,
  onDelete,
  onMove,
  onCopy,
  isMainEntry = false,
  showLabel = true,
  ...rest
}: FolderProps) => {
  const { surface } = useSemanticColors();
  const { updateAccessedAt } = useAccessTracker();
  const location = useLocation();
  const navigate = useNavigate();
  const { id, name = '', empty = true } = resource;
  const lostAndFound = resource.name === 'lost+found';
  const myFiles = isMainEntry || resource.name === 'my-files' || !resource.name;
  const showItemToolbar = !lostAndFound && !myFiles;

  const isTrashView = location.pathname.startsWith('/library/trash');
  const isFolderView =
    location.pathname.startsWith('/library/my-files') || isTrashView;

  bgColor = bgColor || surface.elevated;
  const isSmallScreen = useBreakpointValue({
    base: true,
    sm: false,
  });
  const responsiveDimensions = useBreakpointValue({
    base: '40px',
    sm: isFolderView ? '60px' : '150px',
  });

  const dimensions = customDimensions ?? responsiveDimensions;

  shadow = shadow || (isSmallScreen && !isFolderView ? 'md' : 'none');

  const [hasMounted, setHasMounted] = useState(false);

  const handleClick = () => {
    if (!lostAndFound && !myFiles && !isTrashView) updateAccessedAt(id);
    if (isMainEntry) {
      navigate('/library/my-files');
      return;
    }
    if (onClick) onClick();
  };

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted) return null;

  return (
    <Flex
      data-testid="folder-item"
      data-resource-id={id}
      data-resource-name={name}
      width={width}
      align="center"
      justify="center"
      px={isSmallScreen && !isFolderView ? '10px' : 0}
      py={isSmallScreen && !isFolderView ? '5px' : 0}
      borderRadius={isSmallScreen && !isFolderView ? 'lg' : '0'}
      shadow={shadow}
      bgColor={isSmallScreen && !isFolderView ? bgColor : 'unset'}
      cursor="pointer"
      position="relative"
      {...rest}
    >
      {showItemToolbar && (
        <ItemToolbar
          right={isSmallScreen ? '-5px' : '5px'}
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
      )}
      <Flex
        width="100%"
        justify={isSmallScreen && !isFolderView ? 'start' : 'center'}
        align="center"
        flexDirection={isSmallScreen && !isFolderView ? 'row' : 'column'}
        onClick={handleClick}
        gap={isSmallScreen && !isFolderView ? 5 : 'unset'}
        overflow="hidden"
      >
        <FolderSVG dimensions={dimensions} empty={empty} />
        {showLabel && name && (
          <Tooltip
            content={name}
            showArrow
            positioning={{
              placement: 'bottom',
            }}
          >
            <Text
              fontSize={
                isFolderView
                  ? { base: '10px', sm: 'text13' }
                  : { base: 'text13', sm: '15px' }
              }
              color="brand.500"
              fontWeight={isFolderView ? 'medium' : 'bold'}
              overflow="hidden"
              textOverflow="ellipsis"
              whiteSpace="nowrap"
              maxWidth="100%"
            >
              {name}
            </Text>
          </Tooltip>
        )}
      </Flex>
    </Flex>
  );
};

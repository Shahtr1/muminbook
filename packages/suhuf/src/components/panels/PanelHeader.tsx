import { Box, Flex, Popover } from '@chakra-ui/react';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { RiCloseCircleFill, RiInformationFill } from 'react-icons/ri';

export function PanelHeader({
  description,
  onClose,
}: {
  description?: string;
  onClose: () => void;
}) {
  const { surface, border } = useSemanticColors();
  return (
    <Flex
      align="center"
      gap={2}
      px={2}
      flexShrink={0}
      alignSelf="flex-end"
      h="36px"
    >
      <Popover.Root positioning={{ placement: 'bottom' }}>
        <Popover.Trigger asChild>
          <Box cursor="pointer" color="brand.500" asChild>
            <button type="button" aria-label="About this book">
              <RiInformationFill size="12px" />
            </button>
          </Box>
        </Popover.Trigger>
        <Popover.Positioner>
          <Popover.Content
            maxW="250px"
            fontSize="xs"
            border="1px solid"
            borderColor={border.subtle}
            borderRadius="sm"
          >
            <Popover.Arrow bgColor={surface.base} />
            <Popover.Body bgColor={surface.base}>{description}</Popover.Body>
          </Popover.Content>
        </Popover.Positioner>
      </Popover.Root>
      <Tooltip
        variant="inverted"
        content="Close book"
        positioning={{ placement: 'bottom' }}
      >
        <Box
          cursor="pointer"
          _hover={{ color: 'red.500' }}
          color="red.600"
          asChild
        >
          <button type="button" aria-label="Close book" onClick={onClose}>
            <RiCloseCircleFill size="12px" />
          </button>
        </Box>
      </Tooltip>
    </Flex>
  );
}

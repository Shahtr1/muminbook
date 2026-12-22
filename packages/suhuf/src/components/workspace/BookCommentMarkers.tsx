import { Button, Popover, Portal, Text } from '@chakra-ui/react';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useState } from 'react';
import { FaComment } from 'react-icons/fa';
import type { BookCommentMarker } from './hooks/useBookHighlights';

export function BookCommentMarkers({
  markers,
}: {
  markers: BookCommentMarker[];
}) {
  const { icon, text } = useSemanticColors();
  const [openId, setOpenId] = useState<string>();
  return (
    <>
      {markers.map((marker) => (
        <Popover.Root
          key={marker.id}
          open={openId === marker.id}
          onOpenChange={({ open }) => setOpenId(open ? marker.id : undefined)}
          positioning={{ placement: 'bottom-start', gutter: 4 }}
        >
          <Popover.Trigger asChild>
            <Button
              position="absolute"
              zIndex={4}
              left={`${marker.x}px`}
              top={`${marker.y}px`}
              size="xs"
              variant="solid"
              minW="5"
              w="5"
              h="5"
              p="0"
              color={icon.active}
              bg="brand.500"
              aria-label={`Open comment on ${marker.label}`}
            >
              <FaComment aria-hidden="true" size={11} />
            </Button>
          </Popover.Trigger>
          <Portal>
            <Popover.Positioner>
              <XPopoverContent
                aria-label="Book comment"
                w="min(280px, calc(100vw - 24px))"
                p="3"
                showArrow
              >
                <Text fontSize="xs" color={text.secondary} mb="2">
                  {marker.label}
                </Text>
                <Text
                  fontSize="sm"
                  whiteSpace="pre-wrap"
                  overflowWrap="anywhere"
                >
                  {marker.comment}
                </Text>
              </XPopoverContent>
            </Popover.Positioner>
          </Portal>
        </Popover.Root>
      ))}
    </>
  );
}

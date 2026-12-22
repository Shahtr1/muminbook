import { Button, Flex, Popover, Portal, Text } from '@chakra-ui/react';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { FaComment } from 'react-icons/fa';
import { LuX } from 'react-icons/lu';
import { suhufWindowAppearance } from '../../suhufIdentity';
import { annotationQueryKey, deleteBookAnnotation } from '../../suhuf.service';
import type { BookAnnotationMarker } from './hooks/useBookHighlights';

export function BookAnnotationMarkers({
  markers,
  controlSize,
  controlGap,
}: {
  markers: BookAnnotationMarker[];
  controlSize: number;
  controlGap: number;
}) {
  const { text, icon, border } = useSemanticColors();
  const [openId, setOpenId] = useState<string>();
  const [deletingId, setDeletingId] = useState<string>();
  const queryClient = useQueryClient();
  const toast = useXToast();
  const controlStyle = {
    size: 'xs',
    variant: 'ghost',
    p: '0',
    css: [
      suhufWindowAppearance.readerRail.button,
      {
        w: `${controlSize}px`,
        minW: `${controlSize}px`,
        h: `${controlSize}px`,
        flexShrink: 0,
      },
    ],
  } as const;
  async function remove(id: string) {
    setDeletingId(id);
    try {
      await deleteBookAnnotation(id);
      if (openId === id) setOpenId(undefined);
      await queryClient.invalidateQueries({ queryKey: annotationQueryKey });
    } catch {
      toast.error('Could not delete this annotation. Try again.');
    } finally {
      setDeletingId(undefined);
    }
  }
  return (
    <>
      {markers.map((marker) =>
        createPortal(
          <Flex
            data-annotation-controls=""
            dir="ltr"
            position="absolute"
            zIndex={1}
            align="center"
            left={`${marker.x}px`}
            top={`${marker.y}px`}
            gap={`${controlGap}px`}
            bg="rgba(0, 0, 0, 0.55)"
            userSelect="none"
            borderRadius="sm"
            outlineWidth="1px"
            outlineStyle="solid"
            outlineColor={border.default}
          >
            {marker.comment && (
              <Popover.Root
                open={openId === marker.id}
                onOpenChange={({ open }) =>
                  setOpenId(open ? marker.id : undefined)
                }
                positioning={{ placement: 'bottom-start', gutter: 4 }}
              >
                <Popover.Trigger asChild>
                  <Button
                    {...controlStyle}
                    color="orange.400"
                    bg="transparent"
                    _hover={{ bg: icon.hover }}
                    aria-label={`Open comment on ${marker.label}`}
                  >
                    <FaComment aria-hidden="true" />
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
            )}
            <Button
              {...controlStyle}
              color="red.400"
              bg="transparent"
              _hover={{ bg: 'blackAlpha.400' }}
              aria-label={`Delete ${marker.comment ? 'comment' : 'highlight'} on ${marker.label}`}
              disabled={deletingId === marker.id}
              onClick={() => void remove(marker.id)}
            >
              <LuX aria-hidden="true" />
            </Button>
          </Flex>,
          marker.container,
          marker.id
        )
      )}
    </>
  );
}

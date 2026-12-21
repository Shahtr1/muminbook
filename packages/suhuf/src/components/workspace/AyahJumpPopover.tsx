import { Flex, Popover, Portal, chakra } from '@chakra-ui/react';
import type { Surah } from '@muminbook/web/reading/types';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { windowTabActionStyles } from '@muminbook/web/ui/theme/WindowTabAppearance';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useRef, useState } from 'react';
import { LuCheck, LuUndo2 } from 'react-icons/lu';
import { suhufWindowAppearance } from '../../suhufIdentity';

import { AyahReferenceForm } from './AyahReferenceForm';

export function AyahJumpPopover({
  surah,
  ayah,
  surahs,
  onJump,
}: {
  surah: number;
  ayah: number;
  surahs: readonly Pick<Surah, 'uuid' | 'totalAyat'>[];
  onJump: (surah: number, ayah: number) => void;
}) {
  const { icon } = useSemanticColors();
  const surahInput = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const actionStyles = {
    ...windowTabActionStyles,
    color: icon.default,
    _hover: { bg: icon.hover },
    _disabled: { opacity: 0.45, cursor: 'default' },
  };

  return (
    <Popover.Root
      lazyMount
      unmountOnExit
      open={open}
      initialFocusEl={() => surahInput.current}
      positioning={{ placement: 'left', strategy: 'fixed' }}
      onOpenChange={({ open }) => setOpen(open)}
    >
      <Popover.Trigger asChild>
        <chakra.button
          type="button"
          aria-label={`Jump from Surah ${surah}, Ayah ${ayah}`}
          css={suhufWindowAppearance.readerRail.button}
          h="auto"
          py="1"
          color={icon.default}
          _hover={{ bg: icon.hover }}
          fontSize={suhufWindowAppearance.readerRail.passageNumberFontSize}
          fontVariantNumeric="tabular-nums"
          lineHeight="1.2"
          dir="ltr"
        >
          {surah}:<wbr />
          {ayah}
        </chakra.button>
      </Popover.Trigger>
      <Portal>
        <Popover.Positioner>
          <XPopoverContent
            aria-label="Go to ayah"
            size="lg"
            showArrow
            p="2"
            css={{ '--popover-size': '226px' }}
          >
            {open && (
              <AyahReferenceForm
                surahs={surahs}
                initialSurah={surah}
                initialAyah={ayah}
                surahInput={surahInput}
                onSubmit={(surahNumber, ayahNumber) => {
                  setOpen(false);
                  onJump(surahNumber, ayahNumber);
                }}
                renderActions={(validAyah) => (
                  <Flex alignSelf="start" pt="4">
                    <chakra.button
                      type="submit"
                      aria-label="Go to ayah"
                      disabled={!validAyah}
                      css={actionStyles}
                    >
                      <LuCheck size={17} aria-hidden="true" />
                    </chakra.button>
                    <Popover.CloseTrigger asChild>
                      <chakra.button
                        type="button"
                        aria-label="Discard changes"
                        css={actionStyles}
                      >
                        <LuUndo2 size={16} aria-hidden="true" />
                      </chakra.button>
                    </Popover.CloseTrigger>
                  </Flex>
                )}
              />
            )}
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}

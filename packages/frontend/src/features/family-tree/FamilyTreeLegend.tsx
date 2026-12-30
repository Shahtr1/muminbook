import {
  Box,
  Flex,
  Heading,
  IconButton,
  Link,
  Popover,
  Stack,
  Text,
} from '@chakra-ui/react';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { useFamilyTreeReferenceColors } from './FamilyTreeReferenceDialog';
import { LuInfo } from './icons/ReferenceIcons';
import { SurahRevelation } from './SurahRevelation';
import { prophetFrames } from './prophetFrames';

export function ProphetFrameLegend() {
  const { accent, accentBorder, accentSurface, surface, text } =
    useFamilyTreeReferenceColors();
  return (
    <Stack as="section" gap={2} aria-labelledby="tree-legend-frames">
      <Flex align="center" gap={1}>
        <Heading id="tree-legend-frames" size="sm">
          Prophet card frames
        </Heading>
        <Popover.Root
          positioning={{ placement: 'bottom-start', strategy: 'fixed' }}
          lazyMount
          unmountOnExit
        >
          <Popover.Trigger asChild>
            <IconButton
              aria-label="About prophet card categories"
              variant="ghost"
              size="xs"
              color={accent}
              _hover={{ bg: accentSurface }}
            >
              <LuInfo aria-hidden="true" />
            </IconButton>
          </Popover.Trigger>
          <Popover.Positioner>
            <XPopoverContent
              showArrow
              bg={surface.elevated}
              borderColor={accentBorder}
              color={text.primary}
              css={{
                '--popover-bg': surface.elevated,
                '--popover-size': '20rem',
                maxW: 'min(var(--popover-size), var(--available-width))',
              }}
            >
              <Popover.Body>
                <Stack gap={2} fontSize="sm">
                  <Popover.Title color={accent}>
                    Prophet and messenger
                  </Popover.Title>
                  <Text>
                    A prophet (nabi) receives revelation from Allah. A messenger
                    (rasul) is a prophet sent with a message to convey. Scholars
                    differ on how they define the distinction.
                  </Text>
                  <Text>
                    Gold highlights the five messengers known as Ulul Azm, the
                    messengers of great resolve. Red and green show the chart’s
                    messenger and prophet categories.
                  </Text>
                  <Flex gap={3} wrap="wrap">
                    <Link
                      color={accent}
                      href="https://quran.com/46/35"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Quran 46:35
                    </Link>
                    <Link
                      color={accent}
                      href="https://quran.com/33/7"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Quran 33:7
                    </Link>
                    <Link
                      color={accent}
                      href="https://islamqa.info/en/answers/276445"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Scholarly views
                    </Link>
                  </Flex>
                </Stack>
              </Popover.Body>
            </XPopoverContent>
          </Popover.Positioner>
        </Popover.Root>
      </Flex>
      {Object.values(prophetFrames).map(({ label, color }) => (
        <Flex key={label} gap={3} align="center">
          <Box aria-hidden="true" boxSize="4" flexShrink={0} bg={color} />
          <Text fontSize="sm">{label}</Text>
        </Flex>
      ))}
    </Stack>
  );
}

export function FamilyTreeLegend() {
  const { border } = useFamilyTreeReferenceColors();
  return (
    <Stack gap={4} overflowY="auto">
      <Stack as="section" gap={2} aria-labelledby="tree-legend-lineage">
        <Heading id="tree-legend-lineage" size="sm">
          Lineage
        </Heading>
        {['Direct lineage', 'Indirect lineage'].map((label, index) => (
          <Flex key={label} gap={3} align="center">
            <Box
              aria-hidden="true"
              w="8"
              borderTopWidth="2px"
              borderTopColor="node"
              borderTopStyle={index === 0 ? 'solid' : 'dotted'}
            />
            <Text fontSize="sm">{label}</Text>
          </Flex>
        ))}
      </Stack>
      <Stack gap={2} pt={4} borderTopWidth="1px" borderColor={border.default}>
        <ProphetFrameLegend />
      </Stack>
      <Stack
        as="section"
        gap={2}
        pt={4}
        borderTopWidth="1px"
        borderColor={border.default}
        aria-labelledby="tree-legend-revelation"
      >
        <Heading id="tree-legend-revelation" size="sm">
          Surah revelation
        </Heading>
        <Flex wrap="wrap" gap={2}>
          <SurahRevelation place="mecca" />
          <SurahRevelation place="medina" />
        </Flex>
      </Stack>
    </Stack>
  );
}

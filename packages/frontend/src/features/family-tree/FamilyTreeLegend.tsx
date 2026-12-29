import { Box, Flex, Heading, Image, Stack, Text } from '@chakra-ui/react';
import { useFamilyTreeReferenceColors } from './FamilyTreeReferenceDialog';
import { SurahRevelation } from './SurahRevelation';

const frames = [
  { id: 'antediluvian', label: 'Early prophets' },
  { id: 'arabic', label: 'Arabian lineages and peoples' },
  { id: 'israelite', label: 'Israelite branch' },
  { id: 'other', label: 'Other branches' },
];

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
      <Stack
        as="section"
        gap={2}
        pt={4}
        borderTopWidth="1px"
        borderColor={border.default}
        aria-labelledby="tree-legend-frames"
      >
        <Heading id="tree-legend-frames" size="sm">
          Prophet card frames
        </Heading>
        {frames.map(({ id, label }) => (
          <Flex key={id} gap={3} align="center">
            <Image w="8" h="8" src={`/images/frames/${id}.png`} alt="" />
            <Text fontSize="sm">{label}</Text>
          </Flex>
        ))}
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

import { DashboardSVG } from '@muminbook/web/ui/icons/DashboardSVG';
import { FeaturesSVG } from '@muminbook/web/ui/icons/FeaturesSVG';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { ReadingSVG } from '@muminbook/web/ui/icons/ReadingSVG';
import { Sidebar } from '@muminbook/web/ui/sidebar/Sidebar';
import { SidebarTab } from '@muminbook/web/ui/sidebar/SidebarTab';
import { SidebarTabBar } from '@muminbook/web/ui/sidebar/SidebarTabBar';
import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { XDivider } from '@muminbook/web/ui/XDivider';
import {
  Box,
  Card,
  Flex,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
} from '@chakra-ui/react';
import { useState, type ComponentProps } from 'react';

const destinations = [
  { label: 'Books', link: '/books', icon: ReadingSVG },
  { label: 'Files', link: '/files', icon: FolderSVG },
];

export function ScrollFadePreview() {
  return (
    <ScrollFade
      h="132px"
      maxW="320px"
      edges={['top', 'bottom', 'left', 'right']}
      fadeSize={{ top: 12, bottom: 16, left: 12, right: 16 }}
      viewportProps={{ 'aria-label': 'Scrollable study schedule', tabIndex: 0 }}
    >
      <SimpleGrid columns={3} gap={2} w="480px" p={2}>
        {[
          'Quran',
          'Arabic',
          'Hadith',
          'Tafsir',
          'Revision',
          'Questions',
          'Notes',
          'Sources',
          'Reading plan',
        ].map((item) => (
          <Box key={item} borderWidth="1px" borderRadius="md" p={3}>
            {item}
          </Box>
        ))}
      </SimpleGrid>
    </ScrollFade>
  );
}

export function SidebarPreview() {
  const [selected, setSelected] = useState(destinations[0]);
  return (
    <SidebarExample
      name="Sidebar preview"
      navigationLabel="Sample sidebar"
      label="Library"
      selection={selected.label}
      activePath={selected.link}
      items={destinations.map((item) => ({
        ...item,
        action: () => setSelected(item),
      }))}
    />
  );
}

export function SidebarTabPreview() {
  const [active, setActive] = useState('Overview');
  return (
    <SidebarTabBar as="nav" aria-label="Sample sidebar tab links" sticky>
      {['Overview', 'Reports'].map((label) => (
        <SidebarTab key={label} active={active === label} asChild>
          <button
            type="button"
            aria-pressed={active === label}
            onClick={() => setActive(label)}
          >
            {label}
          </button>
        </SidebarTab>
      ))}
    </SidebarTabBar>
  );
}

export function NestedSidebarPreview() {
  const [selected, setSelected] = useState({
    label: 'Overview',
    link: '/overview',
  });
  const destination = (label: string, link: string) => ({
    label,
    link,
    action: () => setSelected({ label, link }),
  });

  return (
    <SidebarExample
      name="Multi-level sidebar preview"
      navigationLabel="Sample admin sidebar"
      label="Admin"
      desktopHeight="18rem"
      selection={selected.label}
      activePath={selected.link}
      items={[
        { ...destination('Overview', '/overview'), icon: DashboardSVG },
        {
          label: 'Features',
          link: '/features',
          icon: FeaturesSVG,
          items: [
            destination('Family Tree', '/features/family-tree'),
            destination('Books', '/library/books'),
          ],
        },
      ]}
    />
  );
}

function SidebarExample({
  name,
  navigationLabel,
  selection,
  ...sidebarProps
}: Pick<
  ComponentProps<typeof Sidebar>,
  'label' | 'activePath' | 'items' | 'desktopHeight'
> & {
  name: string;
  navigationLabel: string;
  selection: string;
}) {
  const { border, surface } = useSemanticColors();
  return (
    <Flex
      role="group"
      aria-label={name}
      direction={{ base: 'column', sm: 'row' }}
      bg={surface.content}
      rounded="md"
    >
      <Box
        as="nav"
        aria-label={navigationLabel}
        flexShrink={0}
        pe={{ sm: 4 }}
        borderInlineEndWidth={{ base: '0', sm: '1px' }}
        borderBlockEndWidth={{ base: '1px', sm: '0' }}
        borderColor={border.default}
      >
        <Sidebar
          desktopHeight="13rem"
          expandedWidth="10rem"
          {...sidebarProps}
        />
      </Box>
      <Text role="status" p={3} fontSize="sm" flex={1}>
        {selection} view
      </Text>
    </Flex>
  );
}

export function TabsPreview() {
  return (
    <Tabs.Root defaultValue="overview" unstyled>
      <SidebarTabBar asChild gap={{ base: 2, sm: 5 }}>
        <Tabs.List aria-label="Sample content tabs">
          <SidebarTab asChild>
            <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
          </SidebarTab>
          <SidebarTab asChild>
            <Tabs.Trigger value="notes">Notes</Tabs.Trigger>
          </SidebarTab>
          <SidebarTab asChild>
            <Tabs.Trigger value="history" disabled>
              History
            </Tabs.Trigger>
          </SidebarTab>
        </Tabs.List>
      </SidebarTabBar>
      <Tabs.Content value="overview" pt={3}>
        <Text fontSize="sm">Books and references for this collection.</Text>
      </Tabs.Content>
      <Tabs.Content value="notes" pt={3}>
        <Text fontSize="sm">Reflections from your last study session.</Text>
      </Tabs.Content>
      <Tabs.Content value="history" />
    </Tabs.Root>
  );
}

export function ResponsiveGridPreview() {
  return (
    <Stack gap={3}>
      <Text fontWeight="semibold" fontSize="sm">
        Study collection
      </Text>
      <XDivider orientation="horizontal" />
      <SimpleGrid minChildWidth="8rem" gap={2}>
        {['Books', 'Notes', 'References'].map((label) => (
          <Card.Root key={label} size="sm" variant="outline">
            <Card.Body>{label}</Card.Body>
          </Card.Root>
        ))}
      </SimpleGrid>
    </Stack>
  );
}

import type { WindowTab } from '@/app/windows/types';
import { WindowTabBar } from '@/app/windows/WindowTabBar';
import { suhufIdentity } from '@muminbook/suhuf';
import { DashboardSVG } from '@muminbook/web/ui/icons/DashboardSVG';
import { FeaturesSVG } from '@muminbook/web/ui/icons/FeaturesSVG';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { ReadingSVG } from '@muminbook/web/ui/icons/ReadingSVG';
import { Sidebar } from '@muminbook/web/ui/sidebar/Sidebar';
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
            destination('Readings', '/features/readings'),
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
    <Tabs.Root defaultValue="overview" variant="line" size="sm">
      <Tabs.List aria-label="Sample content tabs" colorPalette="teal">
        <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
        <Tabs.Trigger value="notes">Notes</Tabs.Trigger>
        <Tabs.Trigger value="history" disabled>
          History
        </Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="overview">
        <Text fontSize="sm">Readings and references for this collection.</Text>
      </Tabs.Content>
      <Tabs.Content value="notes">
        <Text fontSize="sm">Reflections from your last study session.</Text>
      </Tabs.Content>
      <Tabs.Content value="history" />
    </Tabs.Root>
  );
}

const sampleWindows = [
  { id: 'reading', title: 'Reading notes' },
  { id: 'reference', title: 'Study references' },
];

export function WindowTabBarPreview() {
  const [windows, setWindows] = useState(sampleWindows);
  const [activeId, setActiveId] = useState<string | undefined>(
    sampleWindows[0].id
  );

  function close(id: string) {
    const remaining = windows.filter((window) => window.id !== id);
    setWindows(remaining);
    if (id === activeId) setActiveId(undefined);
  }

  const tabs: WindowTab[] = windows.map((window) => ({
    ...window,
    identity: suhufIdentity,
    path: '',
    rename: (title) => {
      setWindows((current) =>
        current.map((item) =>
          item.id === window.id ? { ...item, title } : item
        )
      );
    },
    delete: () => close(window.id),
  }));

  return (
    <Box h="window-tab-bar-height" minW={0}>
      <WindowTabBar
        label="Sample window tab bar"
        tabs={tabs}
        tabAppearance={{ showDeleteOnActiveTab: true }}
        activeWindowId={activeId}
        onOpen={(tab) => setActiveId(tab.id)}
        onClose={close}
      />
    </Box>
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
        {['Readings', 'Notes', 'References'].map((label) => (
          <Card.Root key={label} size="sm" variant="outline">
            <Card.Body>{label}</Card.Body>
          </Card.Root>
        ))}
      </SimpleGrid>
    </Stack>
  );
}

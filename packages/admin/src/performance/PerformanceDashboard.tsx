import { Tabs } from '@chakra-ui/react';
import { SadaPerformance } from './SadaPerformance';
import { SuhufPerformance } from './SuhufPerformance';

export function PerformanceDashboard() {
  return (
    <Tabs.Root
      defaultValue="suhuf"
      lazyMount
      display="flex"
      flex="1"
      flexDirection="column"
    >
      <Tabs.List aria-label="Performance benchmarks">
        <Tabs.Trigger value="suhuf">Suhuf API</Tabs.Trigger>
        <Tabs.Trigger value="sada">Sada playback</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content
        value="suhuf"
        flex="1"
        css={{
          '&[data-state=active]': { display: 'flex', flexDirection: 'column' },
        }}
      >
        <SuhufPerformance />
      </Tabs.Content>
      <Tabs.Content
        value="sada"
        flex="1"
        css={{
          '&[data-state=active]': { display: 'flex', flexDirection: 'column' },
        }}
      >
        <SadaPerformance />
      </Tabs.Content>
    </Tabs.Root>
  );
}

import { Tabs } from '@chakra-ui/react';
import { PlaybackPerformance } from './PlaybackPerformance';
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
        <Tabs.Trigger value="suhuf-playback">Suhuf playback</Tabs.Trigger>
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
        <PlaybackPerformance benchmark="sada" />
      </Tabs.Content>
      <Tabs.Content
        value="suhuf-playback"
        flex="1"
        css={{
          '&[data-state=active]': { display: 'flex', flexDirection: 'column' },
        }}
      >
        <PlaybackPerformance benchmark="suhuf-playback" />
      </Tabs.Content>
    </Tabs.Root>
  );
}

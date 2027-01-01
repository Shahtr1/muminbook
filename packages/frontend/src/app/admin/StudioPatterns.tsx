import { useExplorerFileTreeAppearance } from '@muminbook/explorer';
import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import { suhufFileTreeAppearance } from '@muminbook/suhuf';
import type { Resource } from '@muminbook/web/files/types';
import {
  FileTree,
  type FileTreeFolderContentsProps,
} from '@muminbook/web/ui/file-tree/FileTree';
import { Button, Flex, Grid, Stack, Text, chakra } from '@chakra-ui/react';
import { defaultAppsDashboard } from '@muminbook/core';
import { FeatureCatalogToolbar } from '../FeatureCatalogToolbar';
import { AppTile } from '@/features/apps/AppTile';
import { findApps } from '@/features/apps/appsCatalog';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DashboardAppTile } from '@/features/dashboard/DashboardTile';
import { CompassDial } from '@/features/dashboard/CompassDial';
import { DashboardGreeting } from '@/features/dashboard/DashboardGreeting';
import { FavouriteBooksCard } from '@/features/dashboard/DashboardFavourites';
import { FavouriteBookshelf } from '@/features/dashboard/FavouriteBookshelf';
import {
  PrayerCard,
  QiblaCompass,
} from '@/features/dashboard/DashboardPrayerCards';
import { DashboardSadaTile } from '@/features/dashboard/Dashboard';
import {
  GameAgeFilters,
  type GameAge,
} from '@/features/games/components/GameAgeFilters';
import { suhufIdentity } from '@muminbook/suhuf';
import { AndroidQuickActions } from '../platform/android/AndroidQuickActions';
import { CaliphMedallion } from '@/features/family-tree/nodes/CaliphNode';
import { FamilyTreeSearch } from '@/features/family-tree/FamilyTreeSearch';
import { ProphetFrameLegend } from '@/features/family-tree/FamilyTreeLegend';
import {
  ProphetFrame,
  ProphetFrameTooltip,
} from '@/features/family-tree/nodes/ProphetFrame';

const caliphs = [
  { uuid: 'abubakr', name: 'Abu Bakr', arabicName: 'أبو بكر' },
  { uuid: 'umar', name: 'Umar', arabicName: 'عمر' },
  { uuid: 'uthman', name: 'Uthman', arabicName: 'عثمان' },
  { uuid: 'ali', name: 'Ali', arabicName: 'علي' },
];

const sampleFamilyTreeMembers = caliphs.map(({ uuid, name, arabicName }) => ({
  _id: uuid,
  uuid,
  islamicName: name,
  arabicName,
  lineages: [],
}));

export function FamilyTreeSearchPreview() {
  const [member, setMember] = useState('');
  return (
    <Stack maxW="20rem" minH="15rem" gap="3">
      <FamilyTreeSearch
        members={sampleFamilyTreeMembers}
        onSelect={(result) => setMember(result.islamicName || result.uuid)}
      />
      {member && <Text role="status">Selected {member}</Text>}
    </Stack>
  );
}

export function CaliphMedallionPreview() {
  return (
    <Flex wrap="wrap" gap="4">
      {caliphs.map(({ uuid, name }) => (
        <Stack key={uuid} align="center" gap="1">
          <CaliphMedallion uuid={uuid} />
          <Text fontSize="sm">{name}</Text>
        </Stack>
      ))}
    </Flex>
  );
}

export function ProphetFramePreview() {
  return (
    <Stack gap={4}>
      <Flex gap={3} wrap="wrap">
        {(
          [
            ['gold', 'muhammad', 'Muhammad'],
            ['red', 'lut', 'Lut'],
            ['green', 'yahya', 'Yahya'],
          ] as const
        ).map(([tone, uuid, name]) => (
          <ProphetFrameTooltip key={uuid} tone={tone}>
            <chakra.button
              type="button"
              display="grid"
              boxSize="16"
              aria-label={name}
            >
              <ProphetFrame tone={tone} uuid={uuid} />
            </chakra.button>
          </ProphetFrameTooltip>
        ))}
      </Flex>
      <ProphetFrameLegend />
    </Stack>
  );
}

export function DashboardAppTilePreview() {
  const [opened, setOpened] = useState(false);
  return (
    <Stack gap={3}>
      <Flex wrap="wrap" gap={4}>
        <Stack w="min(100%, 160px)" h="104px">
          <DashboardAppTile
            title={suhufIdentity.name}
            tone="olive"
            onOpen={() => setOpened(true)}
          >
            <suhufIdentity.icon dimensions="100%" />
          </DashboardAppTile>
        </Stack>
      </Flex>
      {opened && <Text role="status">Opened the sample Suhuf window.</Text>}
    </Stack>
  );
}

export function DashboardGreetingPreview() {
  return (
    <DashboardGreeting name="Abdullah" date={new Date(2026, 11, 26, 13, 30)} />
  );
}

const sampleFavouriteBooks = [
  {
    uuid: 'indopak',
    label: 'The Holy Quran',
    image: 'quran-cover.jpg',
    coverColor: '#0d2019',
  },
  {
    uuid: 'ibn-kathir',
    label: 'Ibn Kathir — Abridged',
    image: 'ibn-kathir-cover.png',
    coverColor: '#9b773c',
  },
  {
    uuid: 'sahih',
    label: 'Saheeh International',
    image: 'sahih-int-cover.jpg',
    coverColor: '#112642',
  },
];

export function DashboardFavouriteBooksPreview() {
  const [book, setBook] = useState<string>();
  return (
    <Stack gap="3">
      <Stack w="min(100%, 540px)" h="270px">
        <FavouriteBooksCard>
          <FavouriteBookshelf
            books={sampleFavouriteBooks}
            onOpen={(_source, name) => setBook(name)}
          />
        </FavouriteBooksCard>
      </Stack>
      {book && <Text role="status">Selected {book}</Text>}
    </Stack>
  );
}
export function DashboardCompassPreview() {
  const [heading, setHeading] = useState(0);
  return (
    <Stack align="center" gap="3">
      <CompassDial bearing={119} heading={heading} />
      <Text>119° from true north</Text>
      <Button
        size="sm"
        variant="outline"
        onClick={() => setHeading((current) => (current + 30) % 360)}
      >
        Turn sample phone
      </Button>
    </Stack>
  );
}

export function DashboardSadaPreview() {
  const [opened, setOpened] = useState(false);
  return (
    <Stack w="min(100%, 420px)">
      <DashboardSadaTile onOpen={() => setOpened(true)} />
      {opened && <Text role="status">Opened the sample Sada window.</Text>}
    </Stack>
  );
}

export function AppsSelectorTilePreview() {
  const [query, setQuery] = useState('');
  const [config, setConfig] = useState(defaultAppsDashboard);
  const [opened, setOpened] = useState<string>();
  const apps = findApps(query, config.sort);
  return (
    <Stack gap={3}>
      <FeatureCatalogToolbar
        catalog="Apps"
        query={query}
        onQueryChange={setQuery}
        config={config}
        onConfigChange={(patch) =>
          setConfig((current) => ({ ...current, ...patch }))
        }
      />
      <Grid
        templateColumns="repeat(auto-fit, minmax(min(205px, 100%), 1fr))"
        gap={3}
      >
        {apps.map((app) => (
          <AppTile
            key={app.id}
            app={app}
            view={config.view}
            onOpen={() => setOpened(app.name)}
          />
        ))}
      </Grid>
      {apps.length === 0 && <Text>No apps match your search.</Text>}
      {opened && <Text role="status">Opened the sample {opened} window.</Text>}
    </Stack>
  );
}

export function GamesAgeFiltersPreview() {
  const [age, setAge] = useState<GameAge>();

  return (
    <Stack maxW="220px">
      <GameAgeFilters selected={age} onChange={setAge} />
      <Text role="status" fontSize="sm">
        {age ?? 'All ages'}
      </Text>
    </Stack>
  );
}

export function PrayerShortcutPreview() {
  const { hash } = useLocation();
  const [qiblaOpen, setQiblaOpen] = useState(false);
  return (
    <Stack gap={3}>
      <PrayerCard title="Adhan" name="Asr" time="4:15 PM" minutes={28}>
        <Button asChild variant="plain" className="dashboard-pill">
          <Link to="#sample-prayers">Prayer times</Link>
        </Button>
      </PrayerCard>
      <Stack maxW="23rem">
        <AndroidQuickActions
          preview
          onPreviewQibla={() => setQiblaOpen(true)}
        />
      </Stack>
      {qiblaOpen && (
        <QiblaCompass
          location={{ latitude: 51.5, longitude: -0.1, label: 'London' }}
          onClose={() => setQiblaOpen(false)}
        />
      )}
      <Text id="sample-prayers" role="status" fontSize="sm">
        {hash === '#sample-prayers' && 'Opened the sample prayer schedule.'}
      </Text>
      <Text id="sample-sada" role="status" fontSize="sm">
        {hash === '#sample-sada' && 'Opened the sample Sada downloads.'}
      </Text>
      <Text id="sample-suhuf" role="status" fontSize="sm">
        {hash === '#sample-suhuf' && 'Opened the sample Offline Suhuf.'}
      </Text>
    </Stack>
  );
}

const sampleResource = {
  pinned: false,
  deleted: false,
  createdAt: '',
  updatedAt: '',
};
const sampleFolders: Record<string, Resource[]> = {
  'my-files': [
    {
      ...sampleResource,
      _id: 'folder',
      path: 'my-files',
      name: 'Study',
      type: 'folder',
    },
  ],
  'my-files/Study': [
    {
      ...sampleResource,
      _id: 'notes',
      path: 'my-files/Study',
      name: 'Notes.txt',
      type: 'file',
    },
  ],
};

function SampleFolderContents({ path, children }: FileTreeFolderContentsProps) {
  return children({ resources: path ? (sampleFolders[path] ?? []) : [] });
}

export function FileTreePreview() {
  const explorerAppearance = useExplorerFileTreeAppearance();
  const [activePath, setActivePath] = useState('my-files');
  const [file, setFile] = useState<Resource>();
  return (
    <Flex gap={6} wrap="wrap">
      <Stack gap={2} minW="9rem">
        <Text fontWeight="semibold">Explorer</Text>
        <ScrollFade maxH="104px">
          <FileTree
            FolderContents={SampleFolderContents}
            activePath={activePath}
            appearance={explorerAppearance}
            showFiles={false}
            onSelectFolder={setActivePath}
          />
        </ScrollFade>
      </Stack>
      <Stack gap={2} minW="9rem">
        <Text fontWeight="semibold">Suhuf</Text>
        <FileTree
          FolderContents={SampleFolderContents}
          appearance={suhufFileTreeAppearance}
          activeFileId={file?._id}
          onSelectFile={setFile}
        />
        {file && <Text role="status">Opened {file.name}</Text>}
      </Stack>
    </Flex>
  );
}

import { Flex, Text } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { PlaybackTransport } from '@muminbook/web/ui/PlaybackControls';
import { useState, type ReactNode } from 'react';
import { LuMaximize, LuMinimize } from 'react-icons/lu';
import { useSuhufPlaybackAppearance } from '../../recitation/hooks/useSuhufPlaybackAppearance';
import {
  usePendingSuhufAyah,
  type SuhufRecitationPlayer,
} from '../../recitation/SuhufRecitationContext';
import { CollapsibleWorkspaceBar } from './CollapsibleWorkspaceBar';
import { WorkspaceAction } from './WorkspaceAction';
import { workspaceWindowHeaderAction } from './workspaceAppearance';

export function MaximizeReadingAction({ onClick }: { onClick: () => void }) {
  return (
    <WorkspaceAction
      label="Maximize reading area"
      icon={LuMaximize}
      windowHeaderControl
      css={workspaceWindowHeaderAction}
      onClick={onClick}
    />
  );
}

export function MaximizedReadingControls({
  title,
  playback,
  splitControl,
  toolbarsControl,
  onRestore,
}: {
  title: string;
  playback?: SuhufRecitationPlayer['transport'];
  splitControl?: ReactNode;
  toolbarsControl?: ReactNode;
  onRestore: () => void;
}) {
  const { text } = useSemanticColors();
  const selection = usePendingSuhufAyah();
  const { palette } = useSuhufPlaybackAppearance();
  const [expanded, setExpanded] = useState(true);

  return (
    <CollapsibleWorkspaceBar
      position="top"
      label="Maximized reading controls"
      controlsLabel="reading controls"
      expanded={expanded}
      onToggle={() => setExpanded((open) => !open)}
    >
      <Flex
        display={playback ? 'grid' : 'flex'}
        gridTemplateColumns={
          playback ? 'minmax(0, 1fr) auto minmax(0, 1fr)' : undefined
        }
        h={playback ? '48px' : '40px'}
        mx="auto"
        maxW={
          playback
            ? { base: 'calc(100% - 8px)', md: 'calc(100% - 24px)' }
            : 'calc(100% - 24px)'
        }
        w={playback ? 'full' : 'fit-content'}
        align="center"
        gap={1}
        css={
          playback && {
            '--playback-accent': palette.control,
            '--playback-primary-text': palette.controlText,
            '--playback-focus': palette.focus,
            '& .playback-transport button': {
              minW: { base: '28px', md: '34px' },
              minH: '36px',
              borderRadius: 'sm',
            },
          }
        }
      >
        <Text
          minW={0}
          truncate
          fontSize="sm"
          fontWeight="medium"
          color={text.primary}
        >
          {title}
        </Text>
        {playback && (
          <Flex
            align="center"
            gap={1}
            role="group"
            aria-label="Recitation playback"
          >
            <PlaybackTransport
              {...playback}
              disabled={Boolean(selection) || playback.disabled}
            />
            <Text
              as="span"
              minW="34px"
              fontSize="xs"
              fontVariantNumeric="tabular-nums"
              color={palette.controlText}
            >
              {selection ? (
                <span
                  role="status"
                  aria-label={`Loading Surah ${selection.surah}, ayah ${selection.ayah}`}
                >
                  {selection.surah}:{selection.ayah}
                </span>
              ) : (
                playback.elapsed
              )}
            </Text>
          </Flex>
        )}
        <Flex
          align="center"
          gap={playback ? { base: 0, md: 1 } : 1}
          flexShrink={0}
          justifySelf="end"
        >
          {splitControl}
          {toolbarsControl}
          <WorkspaceAction
            label="Restore workspace"
            icon={LuMinimize}
            onClick={onRestore}
          />
        </Flex>
      </Flex>
    </CollapsibleWorkspaceBar>
  );
}

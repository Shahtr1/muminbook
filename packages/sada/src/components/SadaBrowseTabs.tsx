import type { Ref } from 'react';
import { Popover, Portal } from '@chakra-ui/react';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import {
  quranRecitationStyles,
  type QuranRecitationStyle,
} from '@muminbook/core';
import { LuDownload, LuInfo } from '../icons/SadaIcons';
import { useSadaPalette } from '../hooks/useSadaPalette';
import {
  sadaBrowseCategories,
  type SadaWorkspaceConfig,
} from '../sadaWorkspace';
import { SadaAction } from './SadaAction';

export function SadaBrowseTabs({
  category,
  onChange,
  downloadsOnly,
  onToggleDownloads,
  toggleRef,
}: {
  category: SadaWorkspaceConfig['category'];
  onChange: (category: SadaWorkspaceConfig['category']) => void;
  downloadsOnly?: boolean;
  onToggleDownloads?: () => void;
  toggleRef?: Ref<HTMLButtonElement>;
}) {
  const tabs = (
    <SadaTabs
      label="Browse by"
      items={sadaBrowseCategories}
      selected={category}
      onChange={onChange}
      className={
        onToggleDownloads || downloadsOnly
          ? 'sada-toggle sada-download-tabs'
          : 'sada-toggle'
      }
    />
  );
  if (!onToggleDownloads) return tabs;
  return (
    <div className="sada-browse-tabs-row">
      {tabs}
      <SadaAction
        ref={toggleRef}
        label="Downloaded only"
        aria-pressed={Boolean(downloadsOnly)}
        highlighted={downloadsOnly}
        crossedOut={!downloadsOnly}
        onClick={onToggleDownloads}
      >
        <LuDownload />
      </SadaAction>
    </div>
  );
}

export function SadaTabs<T extends string>({
  label,
  items,
  selected,
  onChange,
  className = 'sada-toggle',
}: {
  label: string;
  items: readonly T[];
  selected: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div className={className} role="group" aria-label={label}>
      {items.map((item) => (
        <button
          key={item}
          type="button"
          aria-pressed={selected === item}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

export function SadaReciterStyles({
  value,
  onChange,
  count,
}: {
  value: QuranRecitationStyle;
  onChange: (value: QuranRecitationStyle) => void;
  count: number;
}) {
  const palette = useSadaPalette();
  return (
    <>
      <div className="sada-reciter-style-actions">
        <SadaTabs
          label="Recitation style"
          items={quranRecitationStyles}
          selected={value}
          onChange={onChange}
          className="sada-toggle sada-reciter-styles"
        />
        <Popover.Root positioning={{ placement: 'bottom', gutter: 10 }}>
          <Popover.Trigger asChild>
            <SadaAction
              label="About recitation styles"
              className="sada-reciter-style-info"
            >
              <LuInfo />
            </SadaAction>
          </Popover.Trigger>
          <Portal>
            <Popover.Positioner>
              <XPopoverContent
                className="sada-ui"
                style={palette}
                aria-label="Recitation styles"
                showArrow
                p="4"
                w="279px"
                maxW="min(var(--available-width), calc(100vw - 24px))"
                css={{
                  bg: 'var(--sada-content)',
                  borderColor: 'var(--sada-divider)',
                  borderRadius: 'xl',
                  '& [data-part="arrow"]': {
                    '--arrow-background': 'var(--sada-content)',
                  },
                  '& [data-part="arrow-tip"]': {
                    borderColor: 'var(--sada-divider)',
                  },
                }}
              >
                <dl className="sada-reciter-style-details">
                  <dt>Murattal</dt>
                  <dd>
                    Measured, steady recitation often used for reading along,
                    study, and practice.
                  </dd>
                  <dt>Mujawwad</dt>
                  <dd>
                    Expressive recitation with more melodic variation and
                    deliberate phrasing.
                  </dd>
                </dl>
              </XPopoverContent>
            </Popover.Positioner>
          </Portal>
        </Popover.Root>
      </div>
      <span>{count}</span>
    </>
  );
}

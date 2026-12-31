import type {
  ConnectionSource,
  Direction,
  SuhufPanel,
  SuhufPosition,
} from '../types';

export type PositionIdentity = (string | number | undefined)[];

export function positionKey(identity: PositionIdentity) {
  // MongoDB field paths need a key without punctuation.
  return Array.from(
    new TextEncoder().encode(JSON.stringify(identity)),
    (byte) => byte.toString(16).padStart(2, '0')
  ).join('');
}

export function panelPositionIdentity(panel: SuhufPanel): PositionIdentity {
  return [
    panel.fileType,
    panel.source,
    panel.division?.divisionType ?? 'surah',
    panel.division?.divisionNumber ?? 1,
  ];
}

export function sourcePositionIdentity(panel: SuhufPanel): PositionIdentity {
  if (panel.fileType === 'user' && panel.source) return ['file', panel.source];
  return panelPositionIdentity(panel);
}

export function connectionPositionIdentity(
  tab: ConnectionSource
): PositionIdentity {
  return ['connections', tab.kind, tab.source];
}

export function legacyPanePositions(
  direction: Direction,
  identity: PositionIdentity
): PositionIdentity[] {
  return [
    [direction, ...identity],
    [direction === 'left' ? 'right' : 'left', ...identity],
  ];
}

export function findSavedPosition(
  positions: Record<string, SuhufPosition> | undefined,
  identity: PositionIdentity,
  legacy: PositionIdentity[] = []
) {
  for (const candidate of [identity, ...legacy]) {
    const saved = positions?.[positionKey(candidate)];
    if (saved) return saved;
  }
}

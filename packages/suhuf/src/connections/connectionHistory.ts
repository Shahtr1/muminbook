import type { ConnectionHistory, ConnectionHistoryEntry } from '../types';

export const maxConnectionHistory = 50;

export function connectionHistoryAge(
  visitedAt: string | undefined,
  now: number
): string {
  if (!visitedAt) return '—';
  const age = now - Date.parse(visitedAt);
  if (!Number.isFinite(age)) return '—';
  const seconds = Math.max(0, Math.floor(age / 1000));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  if (days < 30) return `${Math.floor(days / 7)}w`;
  if (days < 365) return `${Math.floor(days / 30)}mo`;
  return `${Math.floor(days / 365)}y`;
}

function samePlace(
  first: ConnectionHistoryEntry,
  second: ConnectionHistoryEntry
) {
  return (
    first.source.kind === second.source.kind &&
    first.source.source === second.source.source &&
    first.position.id === second.position.id &&
    first.position.uuid === second.position.uuid &&
    first.position.word === second.position.word &&
    first.position.offset === second.position.offset
  );
}

export function appendConnectionHistory(
  history: ConnectionHistory | undefined,
  from: ConnectionHistoryEntry | undefined,
  destination: ConnectionHistoryEntry
): ConnectionHistory {
  const visitedAt = new Date().toISOString();
  const entries = [
    ...(history?.entries.slice(0, (history.cursor ?? -1) + 1) ?? []),
  ];
  if (from) {
    const last = entries.at(-1);
    if (
      last &&
      last.source.kind === from.source.kind &&
      last.source.source === from.source.source
    )
      entries[entries.length - 1] = {
        ...from,
        matches: from.matches ?? last.matches,
        visitedAt: last.visitedAt ?? visitedAt,
      };
    else if (!last || !samePlace(last, from))
      entries.push({ ...from, visitedAt: from.visitedAt ?? visitedAt });
  }
  if (!entries.length || !samePlace(entries.at(-1)!, destination))
    entries.push({ ...destination, visitedAt });
  return {
    entries: entries.slice(-maxConnectionHistory),
    cursor: Math.min(entries.length, maxConnectionHistory) - 1,
  };
}

export function connectionHistoryAt(
  history: ConnectionHistory | undefined,
  index: number
): ConnectionHistoryEntry | undefined {
  return Number.isSafeInteger(index) && index >= 0
    ? history?.entries[index]
    : undefined;
}

export function moveConnectionHistory(
  history: ConnectionHistory,
  from: ConnectionHistoryEntry | undefined,
  cursor: number
): ConnectionHistory {
  const entries = [...history.entries];
  if (
    from &&
    entries[history.cursor]?.source.kind === from.source.kind &&
    entries[history.cursor]?.source.source === from.source.source
  )
    entries[history.cursor] = {
      ...from,
      matches: from.matches ?? entries[history.cursor].matches,
      visitedAt: entries[history.cursor].visitedAt,
    };
  return { entries, cursor };
}

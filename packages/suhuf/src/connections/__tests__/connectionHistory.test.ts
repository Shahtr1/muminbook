import { describe, expect, it } from 'vitest';
import {
  appendConnectionHistory,
  connectionHistoryAge,
  connectionHistoryAt,
  moveConnectionHistory,
} from '../connectionHistory';
import type { ConnectionHistoryEntry } from '../../types';

const place = (source: string, uuid: number): ConnectionHistoryEntry => ({
  source: { kind: 'book', source, name: source },
  position: { id: `ayah-${uuid}`, uuid, offset: 0 },
});

describe('Connections history', () => {
  it('shows compact relative ages across every unit', () => {
    const now = Date.parse('2026-12-21T10:00:00.000Z');
    const age = (seconds: number) =>
      connectionHistoryAge(new Date(now - seconds * 1000).toISOString(), now);
    expect([
      age(1),
      age(61),
      age(3601),
      age(86401),
      age(8 * 86400),
      age(32 * 86400),
      age(370 * 86400),
    ]).toEqual(['1s', '1m', '1h', '1d', '1w', '1mo', '1y']);
    expect(connectionHistoryAge(undefined, now)).toBe('—');
  });
  it('records the actual previous location, then supports replay without a new entry', () => {
    const first = appendConnectionHistory(
      undefined,
      place('sahih', 20),
      place('indopak', 30)
    );
    expect(first.entries).toMatchObject([
      place('sahih', 20),
      place('indopak', 30),
    ]);
    expect(first.entries[0].visitedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    const next = appendConnectionHistory(
      first,
      place('indopak', 31),
      place('indopak', 40)
    );
    expect(next.entries[1].position.uuid).toBe(31);
    expect(next.entries[1].visitedAt).toBe(first.entries[1].visitedAt);
    expect(next.cursor).toBe(2);
    const replayed = moveConnectionHistory(next, place('indopak', 41), 0);
    expect(replayed.entries).toHaveLength(3);
    expect(replayed.entries[2].position.uuid).toBe(41);
    expect(replayed.cursor).toBe(0);
  });

  it('discards forward history on a new jump and caps the trail at 50 places', () => {
    let history = appendConnectionHistory(
      undefined,
      undefined,
      place('sahih', 1)
    );
    for (let uuid = 2; uuid <= 55; uuid++)
      history = appendConnectionHistory(
        history,
        undefined,
        place('sahih', uuid)
      );
    expect(history.entries).toHaveLength(50);
    expect(history.entries[0].position.uuid).toBe(6);
    expect(history.cursor).toBe(49);
    history = moveConnectionHistory(history, undefined, 10);
    history = appendConnectionHistory(history, undefined, place('indopak', 99));
    expect(history.entries).toHaveLength(12);
    expect(history.entries.at(-1)?.position.uuid).toBe(99);
    expect(connectionHistoryAt(history, -1)).toBeUndefined();
    expect(connectionHistoryAt(history, 99)).toBeUndefined();
  });
});

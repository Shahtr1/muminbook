import {
  playbackTransportIndex,
  type PlaybackState,
  type PlaybackTransportAction,
} from '@muminbook/sada';

export interface SadaWidgetControl {
  action: PlaybackTransportAction;
  sessionId: string;
  recordingId: string;
}

let pending: SadaWidgetControl | undefined;
const listeners = new Set<() => void>();

export function stageSadaWidgetControl(event: {
  control?: unknown;
  sessionId?: unknown;
  recordingId?: unknown;
}) {
  const { control, sessionId, recordingId } = event;
  pending =
    (control === 'toggle' || control === 'previous' || control === 'next') &&
    typeof sessionId === 'string' &&
    sessionId &&
    typeof recordingId === 'string' &&
    recordingId
      ? { action: control, sessionId, recordingId }
      : undefined;
  listeners.forEach((listener) => listener());
}

export function getSadaWidgetControl() {
  return pending;
}

export function subscribeToSadaWidgetControl(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function consumeSadaWidgetControl(control: SadaWidgetControl) {
  if (pending !== control) return false;
  stageSadaWidgetControl({});
  return true;
}

export function sadaWidgetPlaybackTarget(
  state: PlaybackState,
  control: SadaWidgetControl
) {
  if (state.queue[state.index]?.id !== control.recordingId) return;
  const target = playbackTransportIndex(state, control.action);
  return target === undefined ? undefined : state.queue[target];
}

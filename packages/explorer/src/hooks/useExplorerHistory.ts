import { useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

interface ExplorerHistory {
  start: number;
  index: number;
  keys: string[];
}

function getHistoryIndex(key: string): number | null {
  const entry = window.history.state;
  return Number.isInteger(entry?.idx) && (entry.key ?? 'default') === key
    ? entry.idx
    : null;
}

function recordEntry(
  history: ExplorerHistory | null,
  index: number,
  key: string
): ExplorerHistory {
  if (history?.keys[index - history.start] === key) {
    return { ...history, index };
  }

  if (history && index === history.index) {
    const keys = [...history.keys];
    keys[index - history.start] = key;
    return { ...history, keys };
  }

  if (history && index === history.index + 1) {
    return {
      start: history.start,
      index,
      keys: [...history.keys.slice(0, index - history.start), key],
    };
  }

  return { start: index, index, keys: [key] };
}

export function useExplorerHistory() {
  const { key } = useLocation();
  const navigate = useNavigate();
  const index = getHistoryIndex(key);
  const [history, setHistory] = useState<ExplorerHistory | null>(null);
  const moving = useRef(false);

  // Track the contiguous history entries seen while the file explorer is open.
  if (
    index !== null &&
    (history?.index !== index || history.keys[index - history.start] !== key)
  ) {
    setHistory(recordEntry(history, index, key));
  }

  useLayoutEffect(() => {
    moving.current = false;
  }, [key]);

  const current = history?.index === index ? history : null;
  const canGoBack = !!current && current.index > current.start;
  const canGoForward =
    !!current && current.index < current.start + current.keys.length - 1;

  function move(delta: -1 | 1) {
    const allowed = delta === -1 ? canGoBack : canGoForward;
    if (!allowed || moving.current || getHistoryIndex(key) !== index) return;

    // Browser history changes asynchronously. Wait for the next entry before
    // moving again so a fast double-click cannot cross the Explorer boundary.
    moving.current = true;
    navigate(delta);
  }

  return { canGoBack, canGoForward, move };
}

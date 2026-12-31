import { useCallback, useEffect, useState } from 'react';

export function useBookPaneTools(
  source: string,
  shortcutsEnabled: boolean,
  setConnectionPopoverOpen: (open: boolean) => void
) {
  const [activeTool, setActiveTool] = useState<
    'text-select' | 'comment' | 'highlight'
  >('text-select');
  const chooseTool = useCallback(
    (tool: typeof activeTool) => {
      window.getSelection()?.removeAllRanges();
      setConnectionPopoverOpen(false);
      setActiveTool(tool);
    },
    [setConnectionPopoverOpen]
  );
  useEffect(() => setActiveTool('text-select'), [source]);
  useEffect(() => {
    if (!shortcutsEnabled) return;
    const choose = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat)
        return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest(
          'input, textarea, select, [contenteditable="true"], [role="dialog"]'
        )
      )
        return;
      const key = event.key.toLowerCase();
      const tool =
        !event.shiftKey && key === 'v'
          ? 'text-select'
          : !event.shiftKey && key === 's'
            ? 'comment'
            : event.shiftKey && key === 'h'
              ? 'highlight'
              : undefined;
      if (tool) {
        event.preventDefault();
        chooseTool(tool);
      }
    };
    document.addEventListener('keydown', choose);
    return () => document.removeEventListener('keydown', choose);
  }, [chooseTool, shortcutsEnabled]);
  return { activeTool, chooseTool };
}

import { Box } from '@chakra-ui/react';
import { ReactQueryDevtoolsPanel } from '@tanstack/react-query-devtools';
import { useEffect, useState } from 'react';

export default function LocalQueryDevtools() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    function toggleDevtools(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) return;
      if (event.ctrlKey === event.metaKey || event.getModifierState('AltGraph'))
        return;

      const shiftShortcut =
        event.code === 'Period' && event.shiftKey && !event.altKey;
      const altShortcut =
        event.code === 'KeyQ' && event.altKey && !event.shiftKey;
      if (!shiftShortcut && !altShortcut) return;

      event.preventDefault();
      setIsOpen((open) => !open);
    }

    window.addEventListener('keydown', toggleDevtools, true);
    return () => window.removeEventListener('keydown', toggleDevtools, true);
  }, []);

  return isOpen ? (
    <Box
      as="section"
      aria-label="TanStack Query Devtools"
      position="fixed"
      insetInline={0}
      bottom={0}
      zIndex={10000}
    >
      <ReactQueryDevtoolsPanel
        onClose={() => setIsOpen(false)}
        style={{ height: 'min(420px, 55dvh)' }}
      />
    </Box>
  ) : null;
}

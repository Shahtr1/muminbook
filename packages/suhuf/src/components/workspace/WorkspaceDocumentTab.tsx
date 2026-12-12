import { chakra, Tabs } from '@chakra-ui/react';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { useLayoutEffect, useRef, useState } from 'react';

export function WorkspaceDocumentTab({
  value,
  title,
  onClick,
}: {
  value: string;
  title: string;
  onClick?: () => void;
}) {
  const label = useRef<HTMLSpanElement>(null);
  const [overflowing, setOverflowing] = useState(false);

  useLayoutEffect(() => {
    const element = label.current;
    if (!element) return;

    const measure = () => {
      if (label.current === element)
        setOverflowing(element.scrollWidth > element.clientWidth);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    void document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, [title]);

  return (
    <Tooltip
      content={title}
      disabled={!overflowing}
      contentStyles={{ overflowWrap: 'anywhere' }}
    >
      <Tabs.Trigger
        value={value}
        data-workspace-tab=""
        maxW="min(100%, 180px)"
        onClick={onClick}
      >
        <chakra.span ref={label} minW={0} truncate>
          {title}
        </chakra.span>
      </Tabs.Trigger>
    </Tooltip>
  );
}

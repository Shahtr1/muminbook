import { chakra, Tabs, useTabsContext } from '@chakra-ui/react';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { WorkspaceTabOverflow } from './WorkspaceTabOverflow';
import { workspaceTabList, workspaceTabMaxWidth } from './workspaceAppearance';

function WorkspaceTab({
  value,
  title,
  onClick,
  icon,
}: {
  value: string;
  title: string;
  onClick?: () => void;
  icon?: ReactNode;
}) {
  const label = useRef<HTMLSpanElement>(null);
  const [overflowing, setOverflowing] = useState(false);
  const triggerId = useTabsContext().getTriggerProps({ value }).id;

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
      ids={{ trigger: triggerId }}
      content={title}
      disabled={!overflowing && !icon}
      contentStyles={{ overflowWrap: 'anywhere' }}
    >
      <Tabs.Trigger
        value={value}
        aria-label={title}
        data-workspace-tab=""
        maxW={`min(100%, ${workspaceTabMaxWidth}px)`}
        minW={0}
        onClick={onClick}
      >
        <chakra.span ref={label} minW={0} truncate>
          {icon && (
            <chakra.span
              display="inline-flex"
              verticalAlign="middle"
              me="1"
              aria-hidden="true"
            >
              {icon}
            </chakra.span>
          )}
          {title}
        </chakra.span>
      </Tabs.Trigger>
    </Tooltip>
  );
}

export function WorkspaceTabStrip({
  tabs,
  additionalTabs,
  selected,
  label,
  overflowLabel,
  onSelect,
  onTabClick,
}: {
  tabs: readonly { value: string; label: string; icon?: ReactNode }[];
  additionalTabs?: readonly { value: string; label: string }[];
  selected: string;
  label: string;
  overflowLabel: string;
  onSelect: (value: string) => void;
  onTabClick?: (value: string) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  return (
    <>
      <Tabs.List
        ref={list}
        aria-label={label}
        css={workspaceTabList}
        flex="1"
        minW={0}
      >
        {tabs.map(({ value, label, icon }) => (
          <WorkspaceTab
            key={value}
            value={value}
            title={label}
            icon={icon}
            onClick={() => onTabClick?.(value)}
          />
        ))}
      </Tabs.List>
      <WorkspaceTabOverflow
        list={list}
        tabs={tabs}
        additionalTabs={additionalTabs}
        selected={selected}
        label={overflowLabel}
        onSelect={onSelect}
      />
    </>
  );
}

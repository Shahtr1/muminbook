import { Box, chakra, Popover, Portal } from '@chakra-ui/react';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import {
  suhufScrollbarClassName,
  suhufScrollbarStyles,
} from '../scrollbar/SuhufScrollbar';
import { useWorkspaceActionStyles } from './hooks/useWorkspaceActionStyles';
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { LuEllipsis } from 'react-icons/lu';
import { suhufWindowAppearance } from '../../suhufIdentity';
import { workspaceTabMaxWidth } from './workspaceAppearance';

const triggerWidth = 28;
const triggerGap = 2;
const triggerSpace = triggerWidth + triggerGap;

export function WorkspaceTabOverflow({
  list,
  tabs,
  additionalTabs,
  selected,
  label,
  onSelect,
}: {
  list: RefObject<HTMLDivElement | null>;
  tabs: readonly { value: string; label: string }[];
  additionalTabs?: readonly { value: string; label: string }[];
  selected: string;
  label: string;
  onSelect: (value: string) => void;
}) {
  const [overflow, setOverflow] = useState(false);
  const [open, setOpen] = useState(false);
  const [hiddenTabs, setHiddenTabs] = useState<string[]>([]);
  const trigger = useRef<HTMLButtonElement>(null);
  const styles = useWorkspaceActionStyles();
  const hasAdditionalTabs = Boolean(additionalTabs?.length);
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    const measure = () => {
      if (!element.clientWidth) return;
      const items = Array.from(element.children);
      const triggerVisible = Boolean(trigger.current?.offsetWidth);
      const openWidth =
        element.getBoundingClientRect().width +
        (triggerVisible ? triggerSpace : 0);
      // Measure the untruncated labels so showing the menu cannot change whether it is needed.
      const range = document.createRange();
      const widths = items.map((tab) => {
        const width = tab.getBoundingClientRect().width;
        const label = tab.firstElementChild;
        if (!label) return width;
        range.selectNodeContents(label);
        const fullWidth =
          width -
          label.getBoundingClientRect().width +
          range.getBoundingClientRect().width;
        return Math.min(fullWidth, openWidth, workspaceTabMaxWidth);
      });
      const needsMenu =
        hasAdditionalTabs ||
        widths.reduce((total, width) => total + width, 0) > openWidth + 0.5;
      const selectedIndex = tabs.findIndex(({ value }) => value === selected);
      let remaining =
        openWidth -
        (needsMenu ? triggerSpace : 0) -
        (widths[selectedIndex] ?? 0);
      const hidden: string[] = [];
      // Reserve space for the active tab, then fit complete tabs in order.
      items.forEach((tab, index) => {
        const hide =
          needsMenu &&
          index !== selectedIndex &&
          widths[index] > remaining + 0.5;
        tab.toggleAttribute('data-overflowed', hide);
        if (hide && tabs[index]) hidden.push(tabs[index].value);
        else if (index !== selectedIndex) remaining -= widths[index];
      });
      setOverflow(needsMenu);
      if (!needsMenu) setOpen(false);
      setHiddenTabs((previous) =>
        previous.length === hidden.length &&
        previous.every((value, index) => value === hidden[index])
          ? previous
          : hidden
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const tab of element.children) observer.observe(tab);
    return () => observer.disconnect();
  }, [hasAdditionalTabs, list, tabs, selected]);

  return (
    <Popover.Root
      open={open && overflow}
      onOpenChange={({ open }) => setOpen(open)}
      positioning={{ placement: 'bottom-end', gutter: 2 }}
    >
      <Popover.Trigger asChild>
        <chakra.button
          ref={trigger}
          type="button"
          aria-label={label}
          css={{
            ...styles,
            display: overflow ? 'grid' : 'none',
            w: `${triggerWidth}px`,
            flexShrink: 0,
            ms: `${triggerGap}px`,
            alignSelf: 'center',
          }}
        >
          <LuEllipsis size={20} aria-hidden="true" />
        </chakra.button>
      </Popover.Trigger>
      <Portal>
        <Popover.Positioner>
          <XPopoverContent
            aria-label={label}
            size="md"
            w="max-content"
            maxH="min(60dvh, var(--available-height))"
          >
            <Box
              className={suhufScrollbarClassName}
              css={suhufScrollbarStyles}
              overflowY="auto"
              minH={0}
              p="1"
            >
              {[
                ...tabs.filter((tab) => hiddenTabs.includes(tab.value)),
                ...(additionalTabs ?? []),
              ].map((tab) => (
                <chakra.button
                  key={tab.value}
                  type="button"
                  display="block"
                  w="100%"
                  px="2.5"
                  py="1.5"
                  textAlign="left"
                  borderRadius="sm"
                  overflowWrap="anywhere"
                  cursor="pointer"
                  focusVisibleRing="inside"
                  _hover={suhufWindowAppearance.menu.item._highlighted}
                  onClick={() => {
                    onSelect(tab.value);
                    setOpen(false);
                  }}
                >
                  {tab.label}
                </chakra.button>
              ))}
            </Box>
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}

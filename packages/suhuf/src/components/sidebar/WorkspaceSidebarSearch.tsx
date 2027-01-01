import { chakra, Flex, Icon } from '@chakra-ui/react';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { LuSearch, LuX } from 'react-icons/lu';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useWorkspaceActionStyles } from '../workspace/hooks/useWorkspaceActionStyles';

export function WorkspaceSidebarSearch({
  label,
  closeLabel,
  value,
  onChange,
  renderHeading,
}: {
  label: string;
  closeLabel: string;
  value?: string;
  onChange: (value: string | undefined) => void;
  renderHeading: (searchButton: ReactNode) => ReactNode;
}) {
  const { border } = useSemanticColors();
  const { w: _width, h: _height, ...actionStyles } = useWorkspaceActionStyles();
  const searchButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  useLayoutEffect(() => {
    if (value === undefined && restoreFocus.current) {
      searchButton.current?.focus();
      restoreFocus.current = false;
    }
  }, [value]);

  function closeSearch() {
    restoreFocus.current = true;
    onChange(undefined);
  }

  if (value === undefined)
    return renderHeading(
      <Tooltip content={label}>
        <chakra.button
          ref={searchButton}
          type="button"
          aria-label={label}
          css={actionStyles}
          boxSize="26px"
          flexShrink={0}
          onClick={() => onChange('')}
        >
          <Icon boxSize="15px" asChild>
            <LuSearch />
          </Icon>
        </chakra.button>
      </Tooltip>
    );

  return (
    <Flex
      align="center"
      gap="1"
      px="1.5"
      pt="1"
      pb="2"
      mb="1.5"
      flexShrink={0}
      borderBottomWidth="1px"
      borderColor={border.subtle}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          closeSearch();
        }
      }}
    >
      <XSearch
        focused
        size="xs"
        inputAriaLabel={label}
        placeholder={label}
        value={value}
        onChange={onChange}
      />
      <Tooltip content={closeLabel}>
        <chakra.button
          type="button"
          aria-label={closeLabel}
          css={actionStyles}
          boxSize="26px"
          flexShrink={0}
          onClick={closeSearch}
        >
          <Icon boxSize="15px" asChild>
            <LuX />
          </Icon>
        </chakra.button>
      </Tooltip>
    </Flex>
  );
}

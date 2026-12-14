import { chakra, type SystemStyleObject } from '@chakra-ui/react';
import { LuCheck, LuSquarePen, LuUndo2, LuX } from 'react-icons/lu';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import type { WindowTabActionAppearance, WindowTabActionName } from './types';
import { windowTabActionStyles } from '@muminbook/web/ui/theme/WindowTabAppearance';

const defaults = {
  rename: { icon: LuSquarePen, label: 'Rename window', size: 15 },
  save: {
    icon: LuCheck,
    label: 'Confirm rename',
    tooltip: 'Save title',
    size: 17,
  },
  cancel: {
    icon: LuUndo2,
    label: 'Cancel rename',
    tooltip: 'Discard changes',
    size: 16,
  },
  delete: { icon: LuX, label: 'Delete window', size: 16 },
};

export function WindowTabAction({
  action,
  appearance,
  tooltipStyles,
  windowTitle,
  color,
  hoverBackground,
  hoverColor,
  onClick,
  disabled,
}: {
  action: WindowTabActionName;
  appearance?: WindowTabActionAppearance;
  tooltipStyles?: SystemStyleObject;
  windowTitle: string;
  color: string;
  hoverBackground: string;
  hoverColor?: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  const fallback = defaults[action];
  const ActionIcon = appearance?.icon ?? fallback.icon;
  const label = appearance?.label ?? fallback.label;
  const tooltip =
    appearance?.tooltip ??
    appearance?.label ??
    ('tooltip' in fallback ? fallback.tooltip : fallback.label);

  return (
    <Tooltip content={tooltip} contentStyles={tooltipStyles}>
      <chakra.button
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-description={windowTitle}
        data-window-tab-action={action}
        css={[
          {
            ...windowTabActionStyles,
            color,
            _hover: { bg: hoverBackground, color: hoverColor },
            _disabled: { opacity: 0.45, cursor: 'default' },
          },
          appearance?.styles,
        ]}
        onMouseDown={
          action === 'save' || action === 'cancel'
            ? (event) => event.preventDefault()
            : undefined
        }
        onClick={onClick}
      >
        <ActionIcon
          size={appearance?.iconSize ?? fallback.size}
          aria-hidden="true"
        />
      </chakra.button>
    </Tooltip>
  );
}

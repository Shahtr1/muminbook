import { Flex, useBreakpointValue } from '@chakra-ui/react';
import {
  documentFontFamilies,
  documentFontSizes,
  documentTextColors,
  documentSourceLink,
} from '@muminbook/core';
import {
  ResponsiveActionBar,
  type ResponsiveAction,
  type ResponsiveActionGroup,
} from '@muminbook/web/ui/ResponsiveActionBar';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { type Editor, useEditorState } from '@tiptap/react';
import * as icons from '../icons/DocumentEditorIcons';
import { suhufSidebarHover } from '../../suhufIdentity';
import { useWorkspaceActionStyles } from './hooks/useWorkspaceActionStyles';
import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import { flushSync } from 'react-dom';
import type { ReactNode } from 'react';
import { DocumentFontDropdown } from './DocumentFontDropdown';
import { DocumentTextColorPicker } from './DocumentTextColorPicker';

type EditorIcon = typeof icons.BoldIcon;

function action(
  label: string,
  Icon: EditorIcon,
  onSelect: () => void,
  options?: Pick<
    ResponsiveAction,
    'pressed' | 'disabled' | 'hint' | 'labelStyle'
  >
): ResponsiveAction {
  return {
    id: label,
    label,
    icon: <Icon aria-hidden="true" />,
    onSelect,
    ...options,
  };
}

export function DocumentToolbar({
  editor,
  editingLink,
  onLink,
  onSearch,
  onGoToLine,
  shading,
  onToggleShading,
  onText,
  onPdf,
}: {
  editor: Editor;
  editingLink: boolean;
  onLink: () => void;
  onSearch: (mode: 'find' | 'replace') => void;
  onGoToLine: () => void;
  shading: boolean;
  onToggleShading: () => void;
  onText: () => void;
  onPdf: () => void;
}) {
  const { border, icon, surface, text } = useSemanticColors();
  const { colorMode } = useColorMode();
  const touchLayout = useBreakpointValue({ base: true, md: false }) ?? false;
  const { w: _width, h: _height, ...actionStyle } = useWorkspaceActionStyles();
  const selection = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      strike: editor.isActive('strike'),
      highlight: editor.isActive('highlight'),
      bulletList: editor.isActive('bulletList'),
      orderedList: editor.isActive('orderedList'),
      quote: editor.isActive('blockquote'),
      heading: Number(editor.getAttributes('heading').level ?? 0),
      block: editor.isActive('heading')
        ? editor.getAttributes('heading')
        : editor.getAttributes('paragraph'),
      link: editor.isActive('link') || editor.isActive(documentSourceLink),
      selected: !editor.state.selection.empty,
      undo: editor.can().undo(),
      redo: editor.can().redo(),
      indent: editor.can().sinkListItem('listItem'),
      outdent: editor.can().liftListItem('listItem'),
      font: editor.getAttributes('textStyle'),
    }),
  });

  const group = (
    label: string,
    Icon: EditorIcon,
    actions: (ResponsiveAction | ResponsiveActionGroup)[],
    expandPriority?: number,
    renderMenu?: (close: () => void) => ReactNode
  ): ResponsiveActionGroup => ({
    id: label,
    label,
    icon: <Icon aria-hidden="true" />,
    actions,
    expandPriority,
    renderMenu,
  });
  const focused = () => editor.chain().focus();
  const fontSize = Number(
    selection.font.fontSize ??
      (selection.heading === 1 ? 20 : selection.heading === 2 ? 18 : 16)
  );
  const sizeUp = documentFontSizes.find((size) => size > fontSize);
  const sizeDown = [...documentFontSizes]
    .reverse()
    .find((size) => size < fontSize);
  const setFont = (attrs: {
    fontFamily?: string | null;
    fontSize?: number | null;
    color?: string | null;
  }) => focused().setMark('textStyle', attrs).run();
  const actions = [
    group(
      'Format text',
      icons.FormattingIcon,
      [
        action('Bold', icons.BoldIcon, () => focused().toggleBold().run(), {
          pressed: selection.bold,
        }),
        action(
          'Italic',
          icons.ItalicIcon,
          () => focused().toggleItalic().run(),
          { pressed: selection.italic }
        ),
        action(
          'Underline',
          icons.UnderlineIcon,
          () => focused().toggleUnderline().run(),
          { pressed: selection.underline }
        ),
        action(
          'Strikethrough',
          icons.StrikeIcon,
          () => focused().toggleStrike().run(),
          { pressed: selection.strike }
        ),
        action(
          'Highlight',
          icons.HighlightIcon,
          () => focused().toggleHighlight().run(),
          { pressed: selection.highlight }
        ),
        action(
          'Clear formatting',
          icons.ClearFormattingIcon,
          () => focused().unsetAllMarks().clearNodes().run(),
          { disabled: !selection.selected }
        ),
      ],
      1
    ),
    action('Link', icons.LinkIcon, onLink, {
      pressed: editingLink || selection.link,
      disabled: !selection.selected && !selection.link,
    }),
    action('Undo', icons.UndoIcon, () => focused().undo().run(), {
      disabled: !selection.undo,
    }),
    action('Redo', icons.RedoIcon, () => focused().redo().run(), {
      disabled: !selection.redo,
    }),
    group(
      'Font family',
      icons.FontFamilyIcon,
      [
        action(
          'Default font',
          icons.FontFamilyIcon,
          () => setFont({ fontFamily: null }),
          { pressed: !selection.font.fontFamily }
        ),
        ...documentFontFamilies.map((family) =>
          action(
            family,
            icons.FontFamilyIcon,
            () => setFont({ fontFamily: family }),
            {
              pressed: selection.font.fontFamily === family,
              labelStyle: { fontFamily: family },
            }
          )
        ),
      ],
      undefined,
      (close) => (
        <DocumentFontDropdown
          value={selection.font.fontFamily}
          onChange={(family) => {
            flushSync(close);
            setFont({ fontFamily: family });
          }}
        />
      )
    ),
    group('Font size', icons.FontSizeIcon, [
      action(
        'Default size',
        icons.FontSizeIcon,
        () => setFont({ fontSize: null }),
        { pressed: !selection.font.fontSize }
      ),
      ...documentFontSizes.map((size) =>
        action(
          `${size} px`,
          icons.FontSizeIcon,
          () => setFont({ fontSize: size }),
          { pressed: selection.font.fontSize === size }
        )
      ),
    ]),
    group(
      'Text color',
      icons.TextColorIcon,
      [
        action(
          'Default text color',
          icons.TextColorIcon,
          () => setFont({ color: null }),
          { pressed: !selection.font.color }
        ),
        ...documentTextColors.map((choice) =>
          action(
            choice.label,
            icons.TextColorIcon,
            () => setFont({ color: choice.value }),
            {
              pressed: selection.font.color === choice.value,
              labelStyle: {
                color: colorMode === 'dark' ? choice.dark : choice.light,
              },
            }
          )
        ),
      ],
      undefined,
      (close) => (
        <DocumentTextColorPicker
          value={selection.font.color}
          onChange={(color) => {
            flushSync(close);
            setFont({ color });
          }}
        />
      )
    ),
    group(
      'Text size',
      icons.TextSizeIcon,
      [
        action(
          'Increase font size',
          icons.IncreaseFontSizeIcon,
          () => {
            if (sizeUp) setFont({ fontSize: sizeUp });
          },
          { disabled: !sizeUp }
        ),
        action(
          'Decrease font size',
          icons.DecreaseFontSizeIcon,
          () => {
            if (sizeDown) setFont({ fontSize: sizeDown });
          },
          { disabled: !sizeDown }
        ),
      ],
      2
    ),
    group('Paragraph style', icons.ParagraphIcon, [
      action(
        'Normal text',
        icons.ParagraphIcon,
        () => focused().setParagraph().run(),
        { pressed: selection.heading === 0 }
      ),
      ...([1, 2, 3] as const).map((level) =>
        action(
          `Heading ${level}`,
          icons.HeadingIcon,
          () => focused().setHeading({ level }).run(),
          {
            pressed: selection.heading === level,
            labelStyle: {
              fontSize: { 1: 'xl', 2: 'lg', 3: 'md' }[level],
              fontWeight: 'semibold',
            },
          }
        )
      ),
      action(
        'Quote',
        icons.QuoteIcon,
        () => focused().toggleBlockquote().run(),
        { pressed: selection.quote }
      ),
      action('Divider', icons.HorizontalRuleIcon, () =>
        focused().setHorizontalRule().run()
      ),
    ]),
    group(
      'Lists',
      icons.BulletListIcon,
      [
        action(
          'Bullets',
          icons.BulletListIcon,
          () => focused().toggleBulletList().run(),
          { pressed: selection.bulletList }
        ),
        action(
          'Numbered list',
          icons.NumberedListIcon,
          () => focused().toggleOrderedList().run(),
          { pressed: selection.orderedList }
        ),
        action(
          'Indent list item',
          icons.IndentIcon,
          () => focused().sinkListItem('listItem').run(),
          { disabled: !selection.indent }
        ),
        action(
          'Outdent list item',
          icons.OutdentIcon,
          () => focused().liftListItem('listItem').run(),
          { disabled: !selection.outdent }
        ),
      ],
      3
    ),
    group('Alignment and direction', icons.AlignLeftIcon, [
      group(
        'Alignment',
        icons.AlignLeftIcon,
        (
          [
            ['left', 'Align left', icons.AlignLeftIcon],
            ['center', 'Align center', icons.AlignCenterIcon],
            ['right', 'Align right', icons.AlignRightIcon],
            ['justify', 'Justify', icons.AlignJustifyIcon],
          ] as const
        ).map(([align, label, Icon]) =>
          action(label, Icon, () => focused().setTextAlign(align).run(), {
            pressed: selection.block.textAlign === align,
          })
        )
      ),
      group(
        'Direction',
        icons.ParagraphIcon,
        (
          [
            ['auto', 'Auto direction', icons.ParagraphIcon],
            ['ltr', 'Left to right', icons.IndentIcon],
            ['rtl', 'Right to left', icons.OutdentIcon],
          ] as const
        ).map(([direction, label, Icon]) =>
          action(
            label,
            Icon,
            () => focused().setTextDirection(direction).run(),
            { pressed: (selection.block.dir ?? 'auto') === direction }
          )
        )
      ),
    ]),
    group(
      'Search',
      icons.FindIcon,
      [
        action('Find', icons.FindIcon, () => onSearch('find')),
        action('Find and replace', icons.ReplaceIcon, () =>
          onSearch('replace')
        ),
        action('Go to line', icons.GoToLineIcon, onGoToLine, {
          hint: 'Go to line (Ctrl+G)',
        }),
      ],
      4
    ),
    group('View', icons.DocumentViewIcon, [
      action('Alternate row shading', icons.RowShadingIcon, onToggleShading, {
        pressed: shading,
      }),
    ]),
    group('Export', icons.DocumentExportIcon, [
      action('Plain text (.txt)', icons.TextFileIcon, onText),
      action('Save as PDF', icons.PdfFileIcon, onPdf),
    ]),
  ];

  return (
    <Flex
      px="1"
      py="1"
      borderBottomWidth="1px"
      borderColor={border.default}
      bg={surface.base}
    >
      <ResponsiveActionBar
        label="Document tools"
        overflowLabel="More document tools"
        actions={actions}
        maxVisible={actions.reduce(
          (count, entry) =>
            count +
            ('actions' in entry && entry.expandPriority !== undefined
              ? entry.actions.length
              : 1),
          0
        )}
        buttonSize={touchLayout ? 28 : 30}
        gap={touchLayout ? 2 : 3}
        align="start"
        appearance={{
          tooltipPlacement: 'bottom',
          showPopoverArrow: false,
          showGroupChevrons: true,
          iconButton: {
            unstyled: true,
            ...actionStyle,
            css: {
              '& svg': { boxSize: '20px' },
              '&[aria-expanded=true]': {
                bg: icon.hover,
                color: text.primary,
              },
              '&:disabled': { opacity: 0.45, cursor: 'default' },
            },
          },
          popoverButton: {
            unstyled: true,
            display: 'flex',
            alignItems: 'center',
            gap: '2',
            px: '2',
            minH: touchLayout ? '44px' : '30px',
            fontSize: 'text13',
            color: text.primary,
            borderRadius: 'sm',
            focusVisibleRing: 'inside',
            _hover: { bg: suhufSidebarHover },
            _disabled: { opacity: 0.45, cursor: 'default' },
            css: { '& svg': { color: icon.default, boxSize: '16px' } },
          },
        }}
      />
    </Flex>
  );
}

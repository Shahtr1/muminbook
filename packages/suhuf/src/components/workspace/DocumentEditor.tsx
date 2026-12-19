import { Box, Button, Flex, Input } from '@chakra-ui/react';
import { maxDocumentLines, type DocumentNode } from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import UniqueID from '@tiptap/extension-unique-id';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { SuhufPosition } from '../../types';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { DocumentToolbar } from './DocumentToolbar';
import { DocumentSearchPanel } from './DocumentSearchPanel';
import { DocumentSearchHighlights } from './documentSearch';
import { downloadDocumentText, printDocument } from './documentExport';
import { useDocumentLineGuides } from './hooks/useDocumentLineGuides';
import { DocumentFontStyle } from './documentFontStyle';
import { DocumentLineLimit } from './documentLineLimit';

function webUrl(value: string) {
  const url = URL.parse(value);
  return (
    value.length <= 2048 &&
    (url?.protocol === 'https:' || url?.protocol === 'http:')
  );
}

const extensions = [
  StarterKit.configure({
    code: false,
    codeBlock: false,
    heading: { levels: [1, 2, 3] },
    link: {
      openOnClick: false,
      autolink: false,
      linkOnPaste: false,
      isAllowedUri: webUrl,
    },
  }),
  Highlight,
  DocumentFontStyle,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  DocumentSearchHighlights,
  UniqueID.configure({ types: ['paragraph', 'heading'] }),
];

export function DocumentEditor({
  name,
  content,
  onChange,
  position,
  onPositionChange,
  status,
}: {
  name: string;
  content: DocumentNode;
  onChange: (content: DocumentNode) => void;
  position?: SuhufPosition;
  onPositionChange?: (position: SuhufPosition) => void;
  status?: ReactNode;
}) {
  const { border, surface, text, brand, overlay } = useSemanticColors();
  const inputAppearance = useWindowInputAppearance();
  const toast = useXToast();
  const viewport = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [numbers, setNumbers] = useState(true);
  const [shading, setShading] = useState(true);
  const [search, setSearch] = useState<'find' | 'replace'>();
  const [goToLineOpen, setGoToLineOpen] = useState(false);
  const [line, setLine] = useState('1');
  const initialPosition = useRef(position);
  const editorContent = useRef(content);
  const [editingLink, setEditingLink] = useState(false);
  const [url, setUrl] = useState('');
  const editor = useEditor({
    extensions: [
      ...extensions,
      DocumentLineLimit.configure({
        onLimit: () =>
          toast.error({
            message: `A document can contain up to ${maxDocumentLines} lines.`,
          }),
      }),
    ],
    textDirection: 'auto',
    content,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': 'Document text',
      },
    },
    onUpdate({ editor }) {
      const next = editor.getJSON() as DocumentNode;
      editorContent.current = next;
      onChange(next);
    },
    onBlur({ editor }) {
      onPositionChange?.({
        id: 'document',
        word: editor.state.selection.from,
        offset: viewport.current?.scrollTop ?? 0,
      });
    },
  });
  const hasLink = useEditorState({
    editor,
    selector: ({ editor }) => editor.isActive('link'),
  });
  const { rows, cursor } = useDocumentLineGuides(editor, canvas);
  const numberSize = (size: number) => Math.max(10, size * 0.8);
  const gutterWidth = Math.ceil(
    Math.max(10, ...rows.map((row) => numberSize(row.fontSize))) *
      String(Math.max(1, rows.length)).length *
      0.65 +
      16
  );
  function openGoToLine() {
    setSearch(undefined);
    setLine(String(cursor.line));
    setGoToLineOpen(true);
  }

  useEffect(() => {
    if (content === editorContent.current) return;
    editorContent.current = content;
    editor.commands.setContent(content, { emitUpdate: false });
  }, [content, editor]);

  useEffect(() => {
    const saved = initialPosition.current;
    if (!saved) return;
    if (saved.word) editor.commands.setTextSelection(saved.word);
    if (viewport.current) viewport.current.scrollTop = saved.offset;
  }, [editor]);

  return (
    <Flex
      flex="1"
      minH="0"
      minW="0"
      direction="column"
      bg={surface.content}
      onKeyDown={(event) => {
        if (
          (event.metaKey || event.ctrlKey) &&
          !event.altKey &&
          ['f', 'g'].includes(event.key.toLowerCase())
        ) {
          event.preventDefault();
          if (event.key.toLowerCase() === 'g') openGoToLine();
          else {
            setGoToLineOpen(false);
            setSearch(event.shiftKey ? 'replace' : 'find');
          }
        }
      }}
    >
      <DocumentToolbar
        editor={editor}
        editingLink={editingLink}
        onLink={() => {
          setUrl(String(editor.getAttributes('link').href ?? ''));
          setEditingLink(!editingLink);
        }}
        onSearch={(mode) => {
          setGoToLineOpen(false);
          setSearch(mode);
        }}
        onGoToLine={openGoToLine}
        numbers={numbers}
        shading={shading}
        onToggleNumbers={() => setNumbers(!numbers)}
        onToggleShading={() => setShading(!shading)}
        onText={() =>
          void downloadDocumentText(name, editor).catch(toast.error)
        }
        onPdf={() => void printDocument(name, editor).catch(toast.error)}
      />
      {editingLink && (
        <Flex
          as="form"
          p="2"
          gap="1"
          wrap="wrap"
          onSubmit={(event) => {
            event.preventDefault();
            if (webUrl(url)) {
              editor
                .chain()
                .focus()
                .extendMarkRange('link')
                .setLink({
                  href: url,
                  target: '_blank',
                  rel: 'noopener noreferrer nofollow',
                  class: null,
                })
                .run();
              setEditingLink(false);
            }
          }}
        >
          <Input
            {...inputAppearance}
            size="xs"
            w="auto"
            type="url"
            aria-label="Link URL"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
          <Button size="xs" type="submit" disabled={!webUrl(url)}>
            Apply link
          </Button>
          {hasLink && (
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                editor
                  .chain()
                  .focus()
                  .extendMarkRange('link')
                  .unsetLink()
                  .run();
                setEditingLink(false);
              }}
            >
              Remove link
            </Button>
          )}
          <Button
            size="xs"
            variant="ghost"
            onClick={() => setEditingLink(false)}
          >
            Cancel
          </Button>
        </Flex>
      )}
      <Box
        ref={viewport}
        flex="1"
        minH="0"
        overflow="auto"
        className={suhufScrollbarClassName}
        onScroll={(event) =>
          onPositionChange?.({
            id: 'document',
            word: editor.state.selection.from,
            offset: event.currentTarget.scrollTop,
          })
        }
      >
        <Box
          ref={canvas}
          data-document-canvas=""
          position="relative"
          minH="full"
          display="flex"
          flexDirection="column"
          color={text.primary}
          css={{
            '--document-gutter': numbers
              ? `max(3rem, ${gutterWidth}px)`
              : '0rem',
            '& > div[data-document-content]': {
              flex: '1',
              minWidth: '0',
              display: 'flex',
              flexDirection: 'column',
            },
            '& .tiptap': {
              flex: '1',
              width: '100%',
              position: 'relative',
              paddingBlock: '3',
              paddingLeft: 'calc(var(--document-gutter) + 12px)',
              paddingRight: '3',
              outline: 'none',
              cursor: 'text',
              overflowWrap: 'anywhere',
              whiteSpace: 'pre-wrap',
              lineHeight: '1.65',
              caretColor: brand.primary,
            },
            '& .tiptap:focus, & .tiptap:focus-visible': {
              outline: 'none',
              boxShadow: 'none',
            },
            '& .tiptap p, & .tiptap h1, & .tiptap h2, & .tiptap h3': {
              lineHeight: '1.65',
            },
            '& h1, & h2, & h3': { fontWeight: 'semibold' },
            '& h1': { fontSize: 'xl' },
            '& h2': { fontSize: 'lg' },
            '& h3': { fontSize: 'md' },
            '& ul, & ol': { paddingInlineStart: '6' },
            '& ul': { listStyleType: 'disc' },
            '& ol': { listStyleType: 'decimal' },
            '& blockquote': {
              borderInlineStartWidth: '2px',
              borderColor: border.default,
              paddingInlineStart: '3',
              color: text.secondary,
            },
            '& hr': { borderColor: border.default, marginBlock: '2' },
            '& a': { textDecoration: 'underline' },
            '& mark, & .suhuf-find-match': {
              bg: 'yellow.300',
              color: 'gray.950',
            },
            '& .suhuf-find-current': { bg: 'orange.300', color: 'gray.950' },
          }}
        >
          {(numbers || shading) && (
            <Box
              aria-hidden="true"
              data-document-line-guides=""
              position="absolute"
              inset="0"
              pointerEvents="none"
            >
              {numbers && (
                <Box
                  position="absolute"
                  insetBlock="0"
                  left="0"
                  w="var(--document-gutter)"
                  bg={surface.base}
                  borderRightWidth="1px"
                  borderColor={border.default}
                />
              )}
              {rows.map((row, index) => (
                <Box
                  key={index}
                  position="absolute"
                  top={`${row.top}px`}
                  h={`${row.height}px`}
                  insetInline="0"
                >
                  {shading && index % 2 === 1 && (
                    <Box
                      data-document-row-shade=""
                      position="absolute"
                      left="var(--document-gutter)"
                      right="0"
                      h="full"
                      bg={overlay.subtle}
                      opacity={0.22}
                    />
                  )}
                  {numbers && (
                    <Box
                      data-document-line-number=""
                      position="absolute"
                      left="0"
                      w="var(--document-gutter)"
                      textAlign="end"
                      pr="2"
                      dir="ltr"
                      color={
                        cursor.line === index + 1
                          ? text.primary
                          : text.secondary
                      }
                      fontFamily="mono"
                      fontSize={`${numberSize(row.fontSize)}px`}
                      lineHeight={`${row.height}px`}
                      whiteSpace="nowrap"
                      overflowWrap="normal"
                    >
                      {index + 1}
                    </Box>
                  )}
                </Box>
              ))}
            </Box>
          )}
          <EditorContent editor={editor} data-document-content="" />
        </Box>
      </Box>
      {search && (
        <DocumentSearchPanel
          editor={editor}
          mode={search}
          onClose={() => {
            setSearch(undefined);
            editor.commands.focus();
          }}
        />
      )}
      {goToLineOpen && (
        <Flex
          as="form"
          gap="2"
          align="center"
          px="2"
          py="1"
          borderTopWidth="1px"
          borderColor={border.default}
          bg={surface.base}
          onSubmit={(event) => {
            event.preventDefault();
            const target = rows[Number(line) - 1];
            if (!target) return;
            editor
              .chain()
              .focus()
              .setTextSelection(target.position)
              .scrollIntoView()
              .run();
            setGoToLineOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              setGoToLineOpen(false);
              editor.commands.focus();
            }
          }}
        >
          <Input
            {...inputAppearance}
            autoFocus
            size="xs"
            aria-label="Go to line"
            type="number"
            min={1}
            max={rows.length}
            value={line}
            onChange={(event) => setLine(event.target.value)}
          />
          <Button
            type="submit"
            size="xs"
            disabled={
              !Number.isInteger(Number(line)) ||
              Number(line) < 1 ||
              Number(line) > rows.length
            }
          >
            Go
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => {
              setGoToLineOpen(false);
              editor.commands.focus();
            }}
          >
            Cancel
          </Button>
        </Flex>
      )}
      <Flex
        px="3"
        py="1"
        minH="7"
        align="center"
        gap="2"
        bg={surface.base}
        borderTopWidth="1px"
        borderColor={border.default}
        color={text.secondary}
        fontSize="xs"
      >
        <Flex flex="1" gap="2" align="center" wrap="wrap" minW="0">
          {status}
        </Flex>
        <Box
          as="span"
          flexShrink={0}
          fontVariantNumeric="tabular-nums"
          aria-label={`Line ${cursor.line}, column ${cursor.column}`}
        >
          Ln {cursor.line}, Col {cursor.column}
        </Box>
      </Flex>
    </Flex>
  );
}

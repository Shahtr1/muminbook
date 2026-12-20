import {
  documentContentExtensions,
  isDocumentWebUrl as webUrl,
} from './documentContentExtensions';
import { useDocumentTypography } from './hooks/useDocumentTypography';
import { Box, Button, Flex, Input, Tabs, Text } from '@chakra-ui/react';
import { Loader } from '@muminbook/web/ui/Loader';
import {
  maxDocumentLines,
  documentSourceLink,
  type BookPassageAddress,
  type DocumentCitation,
  type DocumentNode,
} from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { Selection } from '@tiptap/pm/state';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { CitationInsertion, SuhufPosition } from '../../types';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { DocumentToolbar } from './DocumentToolbar';
import { DocumentSearchPanel } from './DocumentSearchPanel';
import { DocumentSearchHighlights } from './documentSearch';
import { downloadDocumentText, printDocument } from './documentExport';
import { useDocumentLineGuides } from './hooks/useDocumentLineGuides';
import { DocumentLineLimit } from './documentLineLimit';
import { citationFromControl } from './documentCitation';

const extensions = [...documentContentExtensions, DocumentSearchHighlights];

export function DocumentEditor({
  name,
  content,
  onChange,
  position,
  onPositionChange,
  status,
  onTextSelection,
  citationRequest,
  consumeCitation,
  onCitationOpen,
  choosingSource = false,
  onChooseSource,
}: {
  name: string;
  content: DocumentNode;
  onChange: (content: DocumentNode) => void;
  position?: SuhufPosition;
  onPositionChange?: (position: SuhufPosition) => void;
  status?: ReactNode;
  onTextSelection?: () => void;
  citationRequest?: CitationInsertion;
  consumeCitation?: (request: CitationInsertion) => boolean;
  onCitationOpen?: (address: BookPassageAddress) => void;
  choosingSource?: boolean;
  onChooseSource?: (
    text: string,
    finish: (citation?: DocumentCitation) => void
  ) => void;
}) {
  const { border, surface, text, brand, overlay } = useSemanticColors();
  const inputAppearance = useWindowInputAppearance();
  const typography = useDocumentTypography();
  const toast = useXToast();
  const viewport = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [numbers, setNumbers] = useState(true);
  const [shading, setShading] = useState(true);
  const [search, setSearch] = useState<'find' | 'replace'>();
  const [goToLineOpen, setGoToLineOpen] = useState(false);
  const [line, setLine] = useState('1');
  const initialPosition = useRef(position);
  const editingCursor = useRef<number | undefined>(undefined);
  const editorContent = useRef(content);
  const [editingLink, setEditingLink] = useState(false);
  const linkSelection = useRef<{
    from: number;
    to: number;
    doc: NonNullable<ReturnType<typeof useEditor>>['state']['doc'];
  } | null>(null);
  const [url, setUrl] = useState('');
  const editor = useEditor({
    immediatelyRender: false,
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
    onSelectionUpdate({ editor }) {
      if (editor.isFocused) editingCursor.current = editor.state.selection.to;
      if (!editor.state.selection.empty) onTextSelection?.();
    },
    onBlur() {
      onPositionChange?.({
        id: 'document',
        word: editingCursor.current ?? initialPosition.current?.word,
        offset: viewport.current?.scrollTop ?? 0,
      });
    },
  });
  const hasLink = useEditorState({
    editor,
    selector: ({ editor }) =>
      Boolean(editor?.isActive('link') || editor?.isActive(documentSourceLink)),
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
    editor?.setEditable(!choosingSource, false);
  }, [choosingSource, editor]);

  useEffect(() => {
    if (!editor || content === editorContent.current) return;
    editorContent.current = content;
    editor.commands.setContent(content, { emitUpdate: false });
    editingCursor.current = undefined;
  }, [content, editor]);

  useEffect(() => {
    const saved = initialPosition.current;
    if (!editor || !saved) return;
    if (saved.word) editor.commands.setTextSelection(saved.word);
    if (viewport.current) viewport.current.scrollTop = saved.offset;
  }, [editor]);

  useEffect(() => {
    if (!editor || !citationRequest || !consumeCitation?.(citationRequest))
      return;
    const { doc } = editor.state;
    const cursor = editingCursor.current;
    const end = doc.content.size;
    const remembered =
      citationRequest.placement === 'cursor' &&
      cursor !== undefined &&
      cursor <= end &&
      doc.resolve(cursor).parent.inlineContent
        ? cursor
        : undefined;
    const target =
      remembered ?? Selection.findFrom(doc.resolve(end), -1, true)?.to;
    const citation = { type: 'citation', attrs: citationRequest.citation };
    const inserted = editor
      .chain()
      .insertContentAt(
        target ?? end,
        target === undefined
          ? { type: 'paragraph', content: [citation] }
          : citation
      )
      .focus()
      .scrollIntoView()
      .run();
    if (inserted) editingCursor.current = editor.state.selection.to;
  }, [editor, citationRequest, consumeCitation]);

  if (!editor) return <Loader role="status" aria-label="Loading Document" />;

  function chooseSource() {
    const saved = linkSelection.current;
    if (
      !editor ||
      !saved ||
      saved.from === saved.to ||
      editor.state.doc !== saved.doc
    )
      return;
    const selectedText = saved.doc
      .textBetween(saved.from, saved.to, ' ')
      .trim();
    if (!selectedText) return;
    setEditingLink(false);
    onChooseSource?.(selectedText, (citation) => {
      if (editor.isDestroyed) return;
      editor.setEditable(true, false);
      if (editor.state.doc !== saved.doc) {
        if (citation)
          toast.error({
            message:
              'The Document changed. Select the words again to add a source link.',
          });
        editor.commands.focus();
        return;
      }
      const edit = editor
        .chain()
        .setTextSelection({ from: saved.from, to: saved.to });
      if (citation)
        edit
          .unsetLink()
          .setMark(documentSourceLink, { ...citation })
          .setTextSelection(saved.to);
      edit.focus().run();
    });
  }

  return (
    <Flex
      flex="1"
      minH="0"
      minW="0"
      direction="column"
      bg={surface.content}
      onKeyDown={(event) => {
        if (choosingSource) return;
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
      <Box inert={choosingSource}>
        <DocumentToolbar
          editor={editor}
          editingLink={editingLink}
          onLink={() => {
            const { from, to } = editor.state.selection;
            linkSelection.current = { from, to, doc: editor.state.doc };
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
      </Box>
      {editingLink && (
        <Tabs.Root defaultValue={onChooseSource ? 'source' : 'web'} size="sm">
          <Tabs.List aria-label="Link type">
            {onChooseSource && (
              <Tabs.Trigger value="source">Source</Tabs.Trigger>
            )}
            <Tabs.Trigger value="web">Web address</Tabs.Trigger>
          </Tabs.List>
          {onChooseSource && (
            <Tabs.Content value="source" p="2">
              <Flex gap="2" align="center">
                <Button
                  size="sm"
                  onClick={chooseSource}
                  disabled={
                    !linkSelection.current ||
                    linkSelection.current.from === linkSelection.current.to
                  }
                >
                  Choose book passage
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditingLink(false);
                    editor.commands.focus();
                  }}
                >
                  Cancel
                </Button>
              </Flex>
              {linkSelection.current?.from === linkSelection.current?.to && (
                <Text fontSize="xs">
                  Select Document text to add a source link.
                </Text>
              )}
            </Tabs.Content>
          )}
          <Tabs.Content value="web" p="0">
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
                    .unsetMark(documentSourceLink)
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
                      .extendMarkRange(documentSourceLink)
                      .unsetMark(documentSourceLink)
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
          </Tabs.Content>
        </Tabs.Root>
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
            word: editingCursor.current ?? initialPosition.current?.word,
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
            ...typography,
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
          <EditorContent
            editor={editor}
            data-document-content=""
            onPointerDown={(event) => {
              if (!citationFromControl(event.target))
                editingCursor.current = editor.state.selection.to;
            }}
            onClick={(event) => {
              const address = citationFromControl(event.target);
              if (address && !choosingSource) onCitationOpen?.(address);
            }}
            onKeyDown={(event) => {
              if (
                event.key !== 'Enter' ||
                !(event.target instanceof HTMLElement) ||
                event.target.getAttribute('role') !== 'link'
              )
                return;
              const address = citationFromControl(event.target);
              if (!address || choosingSource) return;
              event.preventDefault();
              onCitationOpen?.(address);
            }}
          />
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

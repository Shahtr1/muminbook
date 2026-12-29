import {
  documentContentExtensions,
  isDocumentWebUrl as webUrl,
} from './documentContentExtensions';
import { DocumentCanvas } from './DocumentCanvas';
import { Box, Button, Flex, Input, Tabs, Text } from '@chakra-ui/react';
import { Loader } from '@muminbook/web/ui/Loader';
import {
  maxDocumentLines,
  documentSourceLink,
  type DocumentCitationAddress,
  type DocumentCitation,
  type DocumentNode,
  quranReferenceSource,
} from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { Selection } from '@tiptap/pm/state';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { CitationInsertion, SuhufPosition } from '../../types';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { DocumentToolbar } from './DocumentToolbar';
import { DocumentSearchPanel } from './DocumentSearchPanel';
import { DocumentSearchHighlights } from './documentSearch';
import { downloadDocumentText, printDocument } from './documentExport';
import { useDocumentLineGuides } from './hooks/useDocumentLineGuides';
import { DocumentLineLimit } from './documentLineLimit';
import {
  citationFromControl,
  citationControlRect,
  DocumentSourceLinkContext,
} from './documentCitation';
import { useSuhufTabTextStyles } from './hooks/useSuhufTabTextStyles';
import { AyahReferenceForm } from './AyahReferenceForm';
import type { Surah } from '@muminbook/web/reading/types';
import { referenceRepairTarget } from './documentReferenceRepair';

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
  surahs,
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
  onCitationOpen?: (
    address: DocumentCitationAddress,
    rect?: DOMRect,
    onRepair?: (message: string) => void
  ) => void;
  surahs?: readonly Pick<Surah, 'uuid' | 'totalAyat'>[];
  choosingSource?: boolean;
  onChooseSource?: (
    text: string,
    finish: (citation?: DocumentCitation) => void,
    kind?: 'book' | 'document'
  ) => void;
}) {
  const { border, surface, text } = useSemanticColors();
  const tabText = useSuhufTabTextStyles();
  const inputAppearance = useWindowInputAppearance();
  const toast = useXToast();
  const viewport = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [shading, setShading] = useState(true);
  const [search, setSearch] = useState<'find' | 'replace'>();
  const [goToLineOpen, setGoToLineOpen] = useState(false);
  const [line, setLine] = useState('1');
  const initialPosition = useRef(position);
  const editingCursor = useRef<number | undefined>(undefined);
  const editorContent = useRef(content);
  const [editingLink, setEditingLink] = useState(false);
  const [repair, setRepair] = useState<{
    message: string;
    target: NonNullable<ReturnType<typeof referenceRepairTarget>>;
  }>();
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
  function openGoToLine() {
    setSearch(undefined);
    setLine(String(cursor.line));
    setGoToLineOpen(true);
  }

  useEffect(() => {
    editor?.setEditable(!choosingSource, false);
  }, [choosingSource, editor]);

  const openCitation = useCallback(
    (
      address: DocumentCitationAddress,
      rect?: DOMRect,
      target?: EventTarget | null,
      quotationPosition?: number
    ) => {
      if (!editor || !onCitationOpen || choosingSource) return;
      const saved = onChooseSource
        ? referenceRepairTarget(editor, address, target, quotationPosition)
        : undefined;
      onCitationOpen(
        address,
        rect,
        saved
          ? (message) => {
              if (!editor.isDestroyed) setRepair({ message, target: saved });
            }
          : undefined
      );
    },
    [editor, onCitationOpen, choosingSource, onChooseSource]
  );

  useEffect(() => {
    if (!editor || !onCitationOpen || choosingSource) return;
    const open = (event: Event) => {
      const { address, rect, position } = (
        event as CustomEvent<{
          address: DocumentCitationAddress;
          rect: DOMRect;
          position?: number;
        }>
      ).detail;
      openCitation(address, rect, undefined, position);
    };
    editor.view.dom.addEventListener('document-quotation-open', open);
    return () =>
      editor.view.dom.removeEventListener('document-quotation-open', open);
  }, [editor, onCitationOpen, choosingSource, openCitation]);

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
    const quotation = citationRequest.quotation;
    const inserted = editor
      .chain()
      .insertContentAt(
        target ?? end,
        quotation
          ? [
              {
                type: 'quotation',
                attrs: {
                  ...citationRequest.citation,
                  original: quotation,
                },
                content: [
                  {
                    type: 'paragraph',
                    content: [{ type: 'text', text: quotation }],
                  },
                ],
              },
              { type: 'paragraph' },
            ]
          : target === undefined
            ? { type: 'paragraph', content: [citation] }
            : citation
      )
      .focus()
      .scrollIntoView()
      .run();
    if (inserted) editingCursor.current = editor.state.selection.to;
  }, [editor, citationRequest, consumeCitation]);

  if (!editor) return <Loader role="status" aria-label="Loading Document" />;

  function startRepair(kind: 'book' | 'document') {
    const target = repair?.target;
    setRepair(undefined);
    if (!editor || !target || !onChooseSource) return;
    const changed = () =>
      toast.error({
        message: 'The Document changed. Open the reference again to repair it.',
      });
    if (editor.state.doc !== target.doc) {
      changed();
      return;
    }
    onChooseSource(
      target.text,
      (citation) => {
        if (editor.isDestroyed) return;
        editor.setEditable(true, false);
        if (citation && !target.apply(citation)) changed();
        editor.commands.focus();
      },
      kind
    );
  }

  function chooseSource(kind: 'book' | 'document') {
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
    onChooseSource?.(
      selectedText,
      (citation) => finishLink(saved, citation),
      kind
    );
  }

  function finishLink(
    saved: NonNullable<typeof linkSelection.current>,
    citation?: DocumentCitation
  ) {
    if (!editor) return;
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
  }

  function addAyahLink(surah: number, ayah: number) {
    const saved = linkSelection.current;
    if (!saved || saved.from === saved.to) return;
    setEditingLink(false);
    finishLink(saved, {
      address: { kind: quranReferenceSource, surah, ayah },
      label: `Quran · ${surah}:${ayah}`,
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
          shading={shading}
          onToggleShading={() => setShading(!shading)}
          onText={() =>
            void downloadDocumentText(name, editor).catch(toast.error)
          }
          onPdf={() => void printDocument(name, editor).catch(toast.error)}
        />
      </Box>
      {editingLink && (
        <Tabs.Root
          defaultValue={surahs ? 'ayah' : onChooseSource ? 'source' : 'web'}
          size="sm"
        >
          <Tabs.List aria-label="Link type" css={{ '& [role="tab"]': tabText }}>
            {surahs && <Tabs.Trigger value="ayah">Ayah</Tabs.Trigger>}
            {onChooseSource && (
              <Tabs.Trigger value="source">Source</Tabs.Trigger>
            )}
            <Tabs.Trigger value="web">Web address</Tabs.Trigger>
          </Tabs.List>
          {surahs && (
            <Tabs.Content value="ayah" p="2">
              <AyahReferenceForm
                surahs={surahs}
                onSubmit={addAyahLink}
                disabled={
                  !linkSelection.current ||
                  linkSelection.current.from === linkSelection.current.to
                }
                renderActions={(valid) => (
                  <Flex alignSelf="start" pt="4" gap="1">
                    <Button size="xs" type="submit" disabled={!valid}>
                      Add link
                    </Button>
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => {
                        setEditingLink(false);
                        editor.commands.focus();
                      }}
                    >
                      Cancel
                    </Button>
                  </Flex>
                )}
              />
            </Tabs.Content>
          )}
          {onChooseSource && (
            <Tabs.Content value="source" p="2">
              <Flex gap="2" align="center">
                <Button
                  size="sm"
                  onClick={() => chooseSource('book')}
                  disabled={
                    !linkSelection.current ||
                    linkSelection.current.from === linkSelection.current.to
                  }
                >
                  Book
                </Button>
                <Button
                  size="sm"
                  disabled={
                    !linkSelection.current ||
                    linkSelection.current.from === linkSelection.current.to
                  }
                  onClick={() => chooseSource('document')}
                >
                  Document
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
        <DocumentCanvas
          canvas={canvas}
          rows={rows}
          activeLine={cursor.line}
          shading={shading}
        >
          <DocumentSourceLinkContext.Provider
            value={(address, trigger) => {
              if (!choosingSource)
                openCitation(address, trigger.getBoundingClientRect(), trigger);
            }}
          >
            <EditorContent
              editor={editor}
              data-document-content=""
              onPointerDown={(event) => {
                if (!citationFromControl(event.target))
                  editingCursor.current = editor.state.selection.to;
              }}
              onClick={(event) => {
                const address = citationFromControl(event.target);
                if (address && !choosingSource)
                  openCitation(
                    address,
                    citationControlRect(event.target),
                    event.target
                  );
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
                openCitation(
                  address,
                  citationControlRect(event.target),
                  event.target
                );
              }}
            />
          </DocumentSourceLinkContext.Provider>
        </DocumentCanvas>
      </Box>
      {repair && (
        <XModal
          isOpen
          title="Repair reference"
          onClose={() => setRepair(undefined)}
          footer={
            <Flex gap="2" wrap="wrap">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setRepair(undefined)}
              >
                Cancel
              </Button>
              <Button size="sm" onClick={() => startRepair('book')}>
                Choose book
              </Button>
              {!repair.target.quotation && (
                <Button size="sm" onClick={() => startRepair('document')}>
                  Choose Document
                </Button>
              )}
            </Flex>
          }
        >
          <Flex direction="column" gap="2">
            <Text>{repair.message}</Text>
            {repair.target.quotation && (
              <Text fontSize="sm">
                Choose a related passage. The original quotation and its edition
                will be preserved.
              </Text>
            )}
          </Flex>
        </XModal>
      )}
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

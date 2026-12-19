import {
  Box,
  Button,
  DownloadTrigger,
  Flex,
  Input,
  NativeSelect,
} from '@chakra-ui/react';
import type { DocumentNode } from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import UniqueID from '@tiptap/extension-unique-id';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useRef, useState } from 'react';
import type { SuhufPosition } from '../../types';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { documentText } from './documentText';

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
    horizontalRule: false,
    heading: { levels: [1, 2, 3] },
    link: {
      openOnClick: false,
      autolink: false,
      linkOnPaste: false,
      isAllowedUri: webUrl,
    },
  }),
  UniqueID.configure({ types: ['paragraph', 'heading'] }),
];

export function DocumentEditor({
  name,
  content,
  onChange,
  position,
  onPositionChange,
}: {
  name: string;
  content: DocumentNode;
  onChange: (content: DocumentNode) => void;
  position?: SuhufPosition;
  onPositionChange?: (position: SuhufPosition) => void;
}) {
  const { border, surface, text } = useSemanticColors();
  const inputAppearance = useWindowInputAppearance();
  const viewport = useRef<HTMLDivElement>(null);
  const initialPosition = useRef(position);
  const editorContent = useRef(content);
  const [editingLink, setEditingLink] = useState(false);
  const [url, setUrl] = useState('');
  const editor = useEditor({
    extensions,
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
  const marks = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      bulletList: editor.isActive('bulletList'),
      orderedList: editor.isActive('orderedList'),
      blockquote: editor.isActive('blockquote'),
      heading: Number(editor.getAttributes('heading').level ?? 0),
      direction: String(
        editor.getAttributes('paragraph').dir ??
          editor.getAttributes('heading').dir ??
          'auto'
      ),
      link: editor.isActive('link'),
      selected: !editor.state.selection.empty,
      undo: editor.can().undo(),
      redo: editor.can().redo(),
    }),
  });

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

  const toggle = (label: string, active: boolean, command: () => void) => (
    <Button
      size="xs"
      variant={active ? 'subtle' : 'ghost'}
      aria-pressed={active}
      onClick={command}
    >
      {label}
    </Button>
  );

  return (
    <Flex flex="1" minH="0" minW="0" direction="column" bg={surface.content}>
      <Flex
        role="group"
        aria-label="Document formatting"
        wrap="wrap"
        gap="1"
        p="2"
        borderBottomWidth="1px"
        borderColor={border.default}
      >
        <NativeSelect.Root size="xs" width="auto">
          <NativeSelect.Field
            {...inputAppearance}
            aria-label="Paragraph style"
            value={marks.heading}
            onChange={(event) => {
              const level = Number(event.target.value) as 0 | 1 | 2 | 3;
              const chain = editor.chain().focus();
              if (level) chain.setHeading({ level }).run();
              else chain.setParagraph().run();
            }}
          >
            <option value="0">Paragraph</option>
            <option value="1">Heading 1</option>
            <option value="2">Heading 2</option>
            <option value="3">Heading 3</option>
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
        {toggle('Bold', marks.bold, () =>
          editor.chain().focus().toggleBold().run()
        )}
        {toggle('Italic', marks.italic, () =>
          editor.chain().focus().toggleItalic().run()
        )}
        {toggle('Underline', marks.underline, () =>
          editor.chain().focus().toggleUnderline().run()
        )}
        {toggle('Bullets', marks.bulletList, () =>
          editor.chain().focus().toggleBulletList().run()
        )}
        {toggle('Numbered list', marks.orderedList, () =>
          editor.chain().focus().toggleOrderedList().run()
        )}
        {toggle('Quote', marks.blockquote, () =>
          editor.chain().focus().toggleBlockquote().run()
        )}
        <Button
          size="xs"
          variant="ghost"
          disabled={!marks.selected && !marks.link}
          aria-expanded={editingLink}
          onClick={() => {
            setUrl(String(editor.getAttributes('link').href ?? ''));
            setEditingLink(!editingLink);
          }}
        >
          Link
        </Button>
        <NativeSelect.Root size="xs" width="auto">
          <NativeSelect.Field
            {...inputAppearance}
            aria-label="Text direction"
            value={marks.direction}
            onChange={(event) => {
              editor
                .chain()
                .focus()
                .setTextDirection(event.target.value as 'auto' | 'ltr' | 'rtl')
                .run();
            }}
          >
            <option value="auto">Auto direction</option>
            <option value="ltr">Left to right</option>
            <option value="rtl">Right to left</option>
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
        <Button
          size="xs"
          variant="ghost"
          disabled={!marks.undo}
          onClick={() => editor.chain().focus().undo().run()}
        >
          Undo
        </Button>
        <Button
          size="xs"
          variant="ghost"
          disabled={!marks.redo}
          onClick={() => editor.chain().focus().redo().run()}
        >
          Redo
        </Button>
        <DownloadTrigger
          asChild
          fileName={`${name}.txt`}
          mimeType="text/plain"
          data={() => documentText(editor.getJSON() as DocumentNode)}
        >
          <Button size="xs" variant="ghost">
            Download as text
          </Button>
        </DownloadTrigger>
      </Flex>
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
          {marks.link && (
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
          h="full"
          color={text.primary}
          css={{
            '& > div': { minHeight: 'full' },
            '& .tiptap': {
              minHeight: 'full',
              padding: '4',
              outlineOffset: '-2px',
              overflowWrap: 'anywhere',
              whiteSpace: 'pre-wrap',
              lineHeight: '1.65',
            },
            '& p + p, & blockquote': { marginBlockStart: '2' },
            '& h1, & h2, & h3': {
              fontWeight: 'semibold',
              marginBlock: '2',
            },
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
            '& a': { textDecoration: 'underline' },
          }}
        >
          <EditorContent editor={editor} />
        </Box>
      </Box>
    </Flex>
  );
}

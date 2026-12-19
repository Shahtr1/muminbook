import { Button, Flex, IconButton, Input, Text } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { TextSelection } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { type Editor, useEditorState } from '@tiptap/react';
import { useEffect, useMemo, useState } from 'react';
import {
  CloseDocumentSearchIcon,
  NextMatchIcon,
  PreviousMatchIcon,
} from '../icons/DocumentEditorIcons';
import { documentMatches, documentSearchKey } from './documentSearch';
import { useWorkspaceActionStyles } from './hooks/useWorkspaceActionStyles';

export function DocumentSearchPanel({
  editor,
  mode,
  onClose,
}: {
  editor: Editor;
  mode: 'find' | 'replace';
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [index, setIndex] = useState(0);
  const { border, surface, text } = useSemanticColors();
  const inputStyle = useWindowInputAppearance();
  const { w: _width, h: _height, ...iconStyle } = useWorkspaceActionStyles();
  const doc = useEditorState({
    editor,
    selector: ({ editor }) => editor.state.doc,
    equalityFn: (first, second) => first === second,
  });
  const matches = useMemo(
    () => documentMatches(doc, query, matchCase),
    [doc, query, matchCase]
  );
  const active = Math.min(index, matches.length - 1);

  useEffect(() => {
    const decorations = matches.map(({ from, to }, i) =>
      Decoration.inline(from, to, {
        class: i === active ? 'suhuf-find-current' : 'suhuf-find-match',
      })
    );
    editor.view.dispatch(
      editor.state.tr.setMeta(
        documentSearchKey,
        DecorationSet.create(doc, decorations)
      )
    );
  }, [active, doc, editor, matches]);

  useEffect(
    () => () => {
      if (!editor.isDestroyed)
        editor.view.dispatch(
          editor.state.tr.setMeta(documentSearchKey, DecorationSet.empty)
        );
    },
    [editor]
  );

  function navigate(step: -1 | 1) {
    if (!matches.length) return;
    const next = (active + step + matches.length) % matches.length;
    const { from, to } = matches[next];
    setIndex(next);
    editor.view.dispatch(
      editor.state.tr
        .setSelection(TextSelection.create(editor.state.doc, from, to))
        .scrollIntoView()
    );
  }

  function replace(all: boolean) {
    if (!matches.length) return;
    const targets = all ? [...matches].reverse() : [matches[active]];
    const transaction = editor.state.tr;
    for (const { from, to } of targets)
      transaction.insertText(replacement, from, to);
    if (all) setIndex(0);
    editor.view.dispatch(transaction.scrollIntoView());
  }

  return (
    <Flex
      as="section"
      aria-label={mode === 'replace' ? 'Find and replace' : 'Find in document'}
      direction="column"
      gap="1"
      px="2"
      py="1"
      borderTopWidth="1px"
      borderColor={border.default}
      bg={surface.base}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <Flex align="center" wrap="wrap" gap="1">
        <Input
          {...inputStyle}
          autoFocus
          size="xs"
          w="auto"
          minW="20"
          maxW="full"
          flex="1 1 8rem"
          aria-label="Find text"
          placeholder="Find"
          maxLength={256}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIndex(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              navigate(event.shiftKey ? -1 : 1);
            }
          }}
        />
        <Tooltip content="Previous match" showArrow>
          <IconButton
            {...iconStyle}
            size="xs"
            variant="ghost"
            aria-label="Previous match"
            disabled={!matches.length}
            onClick={() => navigate(-1)}
          >
            <PreviousMatchIcon />
          </IconButton>
        </Tooltip>
        <Tooltip content="Next match" showArrow>
          <IconButton
            {...iconStyle}
            size="xs"
            variant="ghost"
            aria-label="Next match"
            disabled={!matches.length}
            onClick={() => navigate(1)}
          >
            <NextMatchIcon />
          </IconButton>
        </Tooltip>
        <Button
          size="xs"
          variant={matchCase ? 'subtle' : 'ghost'}
          aria-label="Match case"
          aria-pressed={matchCase}
          onClick={() => {
            setMatchCase(!matchCase);
            setIndex(0);
          }}
        >
          Aa
        </Button>
        <Text color={text.secondary} fontSize="xs" aria-live="polite">
          {query &&
            (matches.length
              ? `${active + 1} of ${matches.length}`
              : 'No matches')}
        </Text>
        <Tooltip content="Close search" showArrow>
          <IconButton
            {...iconStyle}
            size="xs"
            variant="ghost"
            aria-label="Close search"
            onClick={onClose}
          >
            <CloseDocumentSearchIcon />
          </IconButton>
        </Tooltip>
      </Flex>
      {mode === 'replace' && (
        <Flex align="center" wrap="wrap" gap="1">
          <Input
            {...inputStyle}
            size="xs"
            w="auto"
            minW="20"
            flex="1 1 8rem"
            aria-label="Replace with"
            placeholder="Replace with"
            value={replacement}
            onChange={(event) => setReplacement(event.target.value)}
          />
          <Button
            size="xs"
            variant="outline"
            disabled={!matches.length}
            onClick={() => replace(false)}
          >
            Replace
          </Button>
          <Button
            size="xs"
            variant="outline"
            disabled={!matches.length}
            onClick={() => replace(true)}
          >
            Replace all
          </Button>
        </Flex>
      )}
    </Flex>
  );
}

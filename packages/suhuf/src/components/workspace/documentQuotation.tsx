import { Box, Button, Flex, Text } from '@chakra-ui/react';
import type { BookPassageAddress, DocumentCitation } from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import {
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from '@tiptap/react';
import { Node } from '@tiptap/core';
import { useId, useState, type CSSProperties } from 'react';
import type { NodeViewProps } from '@tiptap/react';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';

export function quotationEdited(current: string, original: string) {
  return current !== original;
}

function QuotationView({ node, editor, getPos }: NodeViewProps) {
  const { border, surface, text } = useSemanticColors();
  const [comparing, setComparing] = useState(false);
  const [comparisonSplit, setComparisonSplit] = useState(50);
  const comparisonId = useId();
  const { original, address, label, replacement } =
    node.attrs as DocumentCitation & {
      address: BookPassageAddress;
      original: string;
      replacement?: DocumentCitation;
    };
  const edited = quotationEdited(node.textContent, original);

  function openSource(citation: DocumentCitation, rect: DOMRect) {
    editor.view.dom.dispatchEvent(
      new CustomEvent('document-quotation-open', {
        detail: { address: citation.address, rect, position: getPos() },
      })
    );
  }

  function restore() {
    const position = getPos();
    if (typeof position !== 'number') return;
    editor
      .chain()
      .insertContentAt(
        { from: position + 1, to: position + node.nodeSize - 1 },
        { type: 'paragraph', content: [{ type: 'text', text: original }] }
      )
      .focus(position + 1 + original.length)
      .run();
    setComparing(false);
  }

  return (
    <NodeViewWrapper
      as="blockquote"
      data-document-quotation=""
      style={{ marginInline: 0 }}
    >
      <NodeViewContent as="div" />
      <Flex contentEditable={false} gap="2" align="center" wrap="wrap" mt="1">
        <Button
          size="xs"
          variant="ghost"
          data-document-citation={JSON.stringify(address)}
          aria-label={`Open source: ${label}`}
          onClick={(event) => {
            event.stopPropagation();
            openSource(
              { address, label },
              event.currentTarget.getBoundingClientRect()
            );
          }}
        >
          {label}
        </Button>
        {replacement && (
          <Button
            size="xs"
            variant="ghost"
            data-document-citation={JSON.stringify(replacement.address)}
            aria-label={`Open replacement source: ${replacement.label}`}
            onClick={(event) => {
              event.stopPropagation();
              openSource(
                replacement,
                event.currentTarget.getBoundingClientRect()
              );
            }}
          >
            Related source · {replacement.label}
          </Button>
        )}
        {edited && (
          <Button size="xs" variant="ghost" onClick={() => setComparing(true)}>
            Edited quotation
          </Button>
        )}
      </Flex>
      {comparing && (
        <XModal
          isOpen
          title="Compare quotation"
          onClose={() => setComparing(false)}
          footer={
            <Flex gap="2">
              <Button size="sm" onClick={restore} disabled={!editor.isEditable}>
                Restore original
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setComparing(false)}
              >
                Close
              </Button>
            </Flex>
          }
        >
          <Flex id={comparisonId} width="100%" align="stretch" minH="120px">
            <Box
              flex="0 0 var(--suhuf-resize-preview, var(--comparison-split))"
              style={
                { '--comparison-split': `${comparisonSplit}%` } as CSSProperties
              }
              minW={0}
              overflow="auto"
              borderWidth="1px"
              borderColor={border.default}
              bg={surface.content}
              aria-label="Original wording"
            >
              <Text
                px="2"
                py="1"
                fontWeight="semibold"
                color={text.primary}
                bg={surface.base}
                borderBottomWidth="1px"
                borderColor={border.default}
              >
                Original wording
              </Text>
              <Text p="2" whiteSpace="pre-wrap" overflowWrap="anywhere">
                {original}
              </Text>
            </Box>
            <WorkspaceResizeHandle
              label="Resize quotation comparison"
              controls={comparisonId}
              vertical
              value={comparisonSplit}
              min={25}
              max={75}
              onCommit={setComparisonSplit}
            />
            <Box
              flex="1"
              minW={0}
              overflow="auto"
              borderWidth="1px"
              borderColor={border.default}
              bg={surface.content}
              aria-label="Current wording"
            >
              <Text
                px="2"
                py="1"
                fontWeight="semibold"
                color={text.primary}
                bg={surface.base}
                borderBottomWidth="1px"
                borderColor={border.default}
              >
                Current wording
              </Text>
              <Text p="2" whiteSpace="pre-wrap" overflowWrap="anywhere">
                {node.textContent}
              </Text>
            </Box>
          </Flex>
        </XModal>
      )}
    </NodeViewWrapper>
  );
}

export const DocumentQuotation = Node.create({
  name: 'quotation',
  group: 'block',
  content: 'paragraph',
  defining: true,
  isolating: true,
  addAttributes() {
    return {
      original: { default: '', rendered: false },
      address: { default: null, rendered: false },
      label: { default: '', rendered: false },
      replacement: { default: null, rendered: false },
    };
  },
  parseHTML() {
    return [
      {
        tag: 'blockquote[data-document-quotation]',
        getAttrs: (element) => {
          const original = element.getAttribute('data-original');
          const label = element.getAttribute('data-label');
          const encoded = element.getAttribute('data-document-citation');
          if (!original || !label || !encoded) return false;
          try {
            const replacement = element.getAttribute('data-replacement');
            return {
              original,
              label,
              address: JSON.parse(encoded),
              replacement: replacement ? JSON.parse(replacement) : null,
            };
          } catch {
            return false;
          }
        },
      },
    ];
  },
  renderHTML({ node }) {
    const { original, address, label, replacement } = node.attrs;
    return [
      'blockquote',
      {
        'data-document-quotation': '',
        'data-original': original,
        'data-document-citation': JSON.stringify(address),
        'data-label': label,
        ...(replacement && { 'data-replacement': JSON.stringify(replacement) }),
      },
      0,
    ];
  },
  addNodeView() {
    return ReactNodeViewRenderer(QuotationView);
  },
});

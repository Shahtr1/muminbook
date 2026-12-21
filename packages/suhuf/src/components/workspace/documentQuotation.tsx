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
import { useState } from 'react';
import type { NodeViewProps } from '@tiptap/react';

export function quotationEdited(current: string, original: string) {
  return current !== original;
}

function QuotationView({ node, editor, getPos }: NodeViewProps) {
  const { border, surface, text } = useSemanticColors();
  const [comparing, setComparing] = useState(false);
  const { original, address, label } = node.attrs as DocumentCitation & {
    address: BookPassageAddress;
    original: string;
  };
  const edited = quotationEdited(node.textContent, original);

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
          onClick={(event) =>
            editor.view.dom.dispatchEvent(
              new CustomEvent('document-quotation-open', {
                detail: {
                  address,
                  rect: event.currentTarget.getBoundingClientRect(),
                },
              })
            )
          }
        >
          {label}
        </Button>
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
          <Box
            p="2"
            borderWidth="1px"
            borderColor={border.default}
            bg={surface.base}
          >
            <Text fontWeight="semibold" color={text.primary}>
              Original · {label}
            </Text>
            <Text fontSize="xs">Edition: {address.edition}</Text>
            <Text whiteSpace="pre-wrap">{original}</Text>
          </Box>
          <Box p="2" borderWidth="1px" borderColor={border.default} mt="2">
            <Text fontWeight="semibold" color={text.primary}>
              Current wording
            </Text>
            <Text whiteSpace="pre-wrap">{node.textContent}</Text>
          </Box>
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
            return { original, label, address: JSON.parse(encoded) };
          } catch {
            return false;
          }
        },
      },
    ];
  },
  renderHTML({ node }) {
    const { original, address, label } = node.attrs;
    return [
      'blockquote',
      {
        'data-document-quotation': '',
        'data-original': original,
        'data-document-citation': JSON.stringify(address),
        'data-label': label,
      },
      0,
    ];
  },
  addNodeView() {
    return ReactNodeViewRenderer(QuotationView);
  },
});

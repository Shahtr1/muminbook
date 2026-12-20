import { Box, Button, Flex, Text } from '@chakra-ui/react';
import type { NativeDocument } from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useEffect, useId, useRef, useState } from 'react';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { DocumentReadOnlyContent } from './DocumentReadOnlyContent';

export function DocumentConflictReview({
  saved,
  onUseSaved,
  onKeepDraft,
}: {
  saved: NativeDocument;
  onUseSaved: () => Promise<boolean>;
  onKeepDraft: () => Promise<void> | void;
}) {
  const { surface, text, border } = useSemanticColors();
  const heading = useId();
  const [action, setAction] = useState<'saved' | 'draft'>();
  const busy = useRef(false);
  const mounted = useRef(true);
  const toast = useXToast();
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const choose = async (choice: 'saved' | 'draft') => {
    if (busy.current) return;
    busy.current = true;
    setAction(choice);
    try {
      if (choice === 'saved') {
        const accepted = await onUseSaved();
        if (!accepted && mounted.current)
          toast.info('Your draft changed. Review it before choosing again.');
      } else await onKeepDraft();
    } catch (error) {
      if (mounted.current) toast.error(error);
    } finally {
      busy.current = false;
      if (mounted.current) setAction(undefined);
    }
  };
  const actionStyle = {
    size: 'sm' as const,
    variant: 'outline' as const,
    minH: { base: '44px', md: '36px' },
    minW: 0,
    flex: { base: '1 1 auto', md: '0 1 auto' },
    px: 3,
    fontSize: 'sm',
    whiteSpace: 'normal' as const,
    borderColor: border.default,
    color: text.primary,
    _hover: { bg: surface.subtle },
  };
  return (
    <Flex
      as="section"
      role="region"
      aria-labelledby={heading}
      direction="column"
      h="clamp(180px, 44%, 360px)"
      maxH="65%"
      flex="0 1 auto"
      minH={0}
      minW={0}
      borderTopWidth="1px"
      borderColor={border.default}
      bg={surface.content}
      color={text.primary}
      overflow="hidden"
      data-document-conflict-review=""
    >
      <Flex
        as="header"
        px={3}
        py={2}
        align="center"
        gap={3}
        flexShrink={0}
        bg={surface.base}
        borderBottomWidth="1px"
        borderColor={border.default}
      >
        <Text as="h3" id={heading} fontSize="sm" fontWeight="semibold" flex={1}>
          Saved version
        </Text>
        <Text fontSize="xs" color={text.secondary}>
          Read-only
        </Text>
      </Flex>
      <Box
        role="region"
        aria-label="Saved version text"
        tabIndex={0}
        className={suhufScrollbarClassName}
        flex={1}
        minH={0}
        minW={0}
        overflow="auto"
        px={3}
        py={3}
        fontSize="sm"
        _focusVisible={{
          outline: '1px solid',
          outlineColor: text.secondary,
          outlineOffset: '-1px',
        }}
      >
        <DocumentReadOnlyContent content={saved.content} />
      </Box>
      <Flex
        as="footer"
        px={3}
        py={2}
        gap={2}
        justify="end"
        flexWrap="wrap"
        flexShrink={0}
        bg={surface.base}
        borderTopWidth="1px"
        borderColor={border.default}
      >
        <Button
          {...actionStyle}
          disabled={Boolean(action)}
          loading={action === 'saved'}
          loadingText="Loading…"
          onClick={() => void choose('saved')}
        >
          Use saved version
        </Button>
        <Button
          {...actionStyle}
          bg={surface.subtle}
          disabled={Boolean(action)}
          loading={action === 'draft'}
          loadingText="Saving…"
          onClick={() => void choose('draft')}
        >
          Keep my draft
        </Button>
      </Flex>
    </Flex>
  );
}

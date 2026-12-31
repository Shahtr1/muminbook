import { Box, chakra, Flex, IconButton, Stack, Text } from '@chakra-ui/react';
import {
  hadithGrades,
  type HadithEntry,
  type HadithLanguage,
} from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { LuLanguages } from 'react-icons/lu';

const pageOrnament = { base: '#86643f', _dark: '#ad926c' };

export function HadithPageHeader({
  entry,
  current,
  displayedLanguage,
  switchLanguageLabel,
  onSwitchLanguage,
  collectionNumber,
  headingFontSize,
}: {
  entry: HadithEntry;
  current: HadithEntry['ar'];
  displayedLanguage: HadithLanguage;
  switchLanguageLabel: string;
  onSwitchLanguage: () => void;
  collectionNumber?: string;
  headingFontSize: string;
}) {
  const { border, surface, text, icon } = useSemanticColors();
  return (
    <Stack as="header" gap="3" textAlign="center">
      <Flex
        position="relative"
        align="center"
        justify="center"
        px="10"
        minH="9"
      >
        {collectionNumber && (
          <Text
            color={pageOrnament}
            letterSpacing="0.06em"
            fontVariantNumeric="tabular-nums"
          >
            Hadith {collectionNumber}
          </Text>
        )}
        <Tooltip
          content={switchLanguageLabel}
          positioning={{ placement: 'left' }}
        >
          <IconButton
            aria-label={switchLanguageLabel}
            variant="outline"
            size="sm"
            boxSize="9"
            borderRadius="md"
            borderColor={border.default}
            bg={surface.base}
            position="absolute"
            insetInlineEnd="0"
            color={text.primary}
            _hover={{ bg: icon.hover }}
            css={{ '& svg': { boxSize: '18px' } }}
            onClick={onSwitchLanguage}
          >
            <LuLanguages aria-hidden="true" />
          </IconButton>
        </Tooltip>
      </Flex>
      <chakra.h2
        fontFamily="inherit"
        fontWeight="medium"
        fontSize={headingFontSize}
        lineHeight="1.35"
        textWrap="balance"
        lang={displayedLanguage}
        dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
      >
        {current.title}
      </chakra.h2>
      <Flex align="center" justify="center" gapX="3" gapY="1" wrap="wrap">
        <Text color={text.secondary}>
          {hadithGrades[entry.grade].en} ·{' '}
          <Box as="span" lang="ar">
            {entry.ar.grade || hadithGrades[entry.grade].ar}
          </Box>
        </Text>
      </Flex>
      <Flex
        aria-hidden="true"
        align="center"
        justify="center"
        gap="2.5"
        mt="1"
        color={pageOrnament}
      >
        <Box w="10" borderTopWidth="1px" borderColor="currentColor" />
        <Box
          boxSize="1.5"
          transform="rotate(45deg)"
          borderWidth="1px"
          borderColor="currentColor"
        />
        <Box w="10" borderTopWidth="1px" borderColor="currentColor" />
      </Flex>
    </Stack>
  );
}

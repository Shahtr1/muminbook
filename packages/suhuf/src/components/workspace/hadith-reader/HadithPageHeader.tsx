import { Box, chakra, Flex, Stack, Text } from '@chakra-ui/react';
import {
  hadithGrades,
  type HadithEntry,
  type HadithLanguage,
} from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

const pageOrnament = { base: '#86643f', _dark: '#ad926c' };

export function HadithPageHeader({
  entry,
  current,
  displayedLanguage,
  collectionNumber,
  headingFontSize,
}: {
  entry: HadithEntry;
  current: HadithEntry['ar'];
  displayedLanguage: HadithLanguage;
  collectionNumber?: string;
  headingFontSize: string;
}) {
  const { text } = useSemanticColors();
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

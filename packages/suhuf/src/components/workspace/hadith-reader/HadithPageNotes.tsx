import { Box, chakra, Flex, Stack, Text } from '@chakra-ui/react';
import {
  type HadithEntry,
  type HadithLanguage,
  type HadithSection,
} from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { ReactNode } from 'react';
import { LuChevronDown } from 'react-icons/lu';
import { englishHadithReferences } from '../../../hadithReferences';
import type { HadithReaderSettings } from '../../../types';
import type { HadithAnnotationAnchor } from './hadithReaderTypes';

function HadithPageSection({
  title,
  children,
  open,
  onOpenChange,
}: {
  title: string;
  children: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { border, icon } = useSemanticColors();
  return (
    <chakra.details
      open={open}
      borderTopWidth="1px"
      borderColor={border.default}
      css={{
        '&[open] [data-section-chevron]': { transform: 'rotate(180deg)' },
      }}
    >
      <Flex
        as="summary"
        align="center"
        justify="space-between"
        gap="3"
        py="3"
        cursor="pointer"
        listStyleType="none"
        fontSize="1.2em"
        lineHeight="1.35"
        fontWeight="semibold"
        onClick={(event) => {
          event.preventDefault();
          onOpenChange(!open);
        }}
        css={{ '&::-webkit-details-marker': { display: 'none' } }}
      >
        {title}
        <Box as="span" data-section-chevron="" color={icon.default}>
          <LuChevronDown size={16} aria-hidden="true" />
        </Box>
      </Flex>
      <Box pb="4">{children}</Box>
    </chakra.details>
  );
}

export function HadithPageNotes({
  entry,
  current,
  displayedLanguage,
  annotationAnchor,
  annotationCursor,
  sections,
  changeSection,
}: {
  entry: HadithEntry;
  current: HadithEntry['ar'];
  displayedLanguage: HadithLanguage;
  annotationAnchor: HadithAnnotationAnchor;
  annotationCursor?: string;
  sections: NonNullable<HadithReaderSettings['sections']>;
  changeSection: (section: HadithSection, open: boolean) => void;
}) {
  const { text } = useSemanticColors();
  const arabic = displayedLanguage === 'ar';
  const englishReferences = arabic
    ? []
    : englishHadithReferences(entry.reference);
  const hasExplanation = Boolean(
    current.explanation ||
    (!arabic && (entry.en?.explanation || entry.ar.explanation))
  );
  const hasBenefits = Boolean(
    current.lessons.length ||
    (!arabic && (entry.en?.lessons.length || entry.ar.lessons.length))
  );
  const untranslatedReferences =
    englishReferences.length <
    entry.reference.split('\n').filter((line) => line.trim()).length;

  return (
    <Stack gap="0">
      {hasExplanation && (
        <HadithPageSection
          title={arabic ? 'شرح الحديث' : 'Explanation'}
          open={sections.explanation ?? true}
          onOpenChange={(open) => changeSection('explanation', open)}
        >
          <Box
            position="relative"
            {...annotationAnchor}
            data-reading-hadith-section="explanation"
          >
            {current.explanation ? (
              <Text
                data-reading-text=""
                cursor={annotationCursor}
                whiteSpace="pre-wrap"
                lang={displayedLanguage}
                dir={arabic ? 'rtl' : 'ltr'}
              >
                {current.explanation}
              </Text>
            ) : (
              <Text color={text.secondary}>
                Explanation unavailable in English.
              </Text>
            )}
          </Box>
        </HadithPageSection>
      )}
      {hasBenefits && (
        <HadithPageSection
          title={arabic ? 'فوائد الحديث' : 'Benefits'}
          open={sections.benefits ?? false}
          onOpenChange={(open) => changeSection('benefits', open)}
        >
          {current.lessons.length > 0 ? (
            <Stack
              as="ul"
              position="relative"
              {...annotationAnchor}
              data-reading-hadith-section="benefits"
              cursor={annotationCursor}
              ps="6"
              gap="1"
              listStyleType="disc"
              lang={displayedLanguage}
              dir={arabic ? 'rtl' : 'ltr'}
            >
              {current.lessons.map((lesson, i) => (
                <li key={i} data-reading-text="">
                  {lesson}
                </li>
              ))}
            </Stack>
          ) : (
            <Text color={text.secondary}>Benefits unavailable in English.</Text>
          )}
        </HadithPageSection>
      )}
      {entry.reference && (
        <HadithPageSection
          title={arabic ? 'المراجع' : 'Source references'}
          open={sections.references ?? false}
          onOpenChange={(open) => changeSection('references', open)}
        >
          {arabic ? (
            <Box
              position="relative"
              {...annotationAnchor}
              data-reading-hadith-section="references"
            >
              <Text
                data-reading-text=""
                cursor={annotationCursor}
                whiteSpace="pre-wrap"
              >
                {entry.reference}
              </Text>
            </Box>
          ) : (
            <Stack gap="2">
              {englishReferences.length > 0 && (
                <Stack as="ul" gap="1" ps="6" listStyleType="disc" lang="en">
                  {englishReferences.map((reference, index) => (
                    <li key={index}>{reference}</li>
                  ))}
                </Stack>
              )}
              {untranslatedReferences && (
                <Text color={text.secondary}>
                  {englishReferences.length
                    ? 'Some source references are unavailable in English.'
                    : 'Source references unavailable in English.'}
                </Text>
              )}
            </Stack>
          )}
        </HadithPageSection>
      )}
    </Stack>
  );
}

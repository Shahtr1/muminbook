import { Box, chakra, Flex, Stack, Text } from '@chakra-ui/react';
import {
  type HadithEntry,
  type HadithLanguage,
  type HadithSection,
} from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useMemo, type ReactNode } from 'react';
import { LuChevronDown } from 'react-icons/lu';
import { englishHadithReferences } from '../../../hadithReferences';
import type { HadithReaderSettings } from '../../../types';
import type { HadithAnnotationAnchor } from './hadithReaderTypes';

function HadithPageSection({
  title,
  language,
  headingFontSize,
  children,
  open,
  onOpenChange,
}: {
  title: string;
  language?: HadithLanguage;
  headingFontSize: string;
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
        lang={language}
        dir={language === 'ar' ? 'rtl' : undefined}
        align="center"
        justify="space-between"
        gap="3"
        py="3"
        cursor="pointer"
        listStyleType="none"
        fontSize={headingFontSize}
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
  headingFontSize,
  annotationAnchor,
  annotationCursor,
  sections,
  changeSection,
  jumpSection,
}: {
  entry: HadithEntry;
  current: HadithEntry['ar'];
  displayedLanguage: HadithLanguage;
  headingFontSize: string;
  annotationAnchor: HadithAnnotationAnchor;
  annotationCursor?: string;
  sections: NonNullable<HadithReaderSettings['sections']>;
  changeSection: (section: HadithSection, open: boolean) => void;
  jumpSection?: HadithSection;
}) {
  const { text } = useSemanticColors();
  const englishReferences = useMemo(
    () =>
      displayedLanguage === 'en' && entry?.reference
        ? englishHadithReferences(entry.reference)
        : [],
    [displayedLanguage, entry?.reference]
  );

  function renderArabicReference(reference: string) {
    return (
      <Text
        data-reading-text=""
        cursor={annotationCursor}
        dir="rtl"
        lang="ar"
        whiteSpace="pre-wrap"
        lineHeight="1.75"
      >
        {reference}
      </Text>
    );
  }

  return (
    <Stack gap="0">
      {current.explanation && (
        <HadithPageSection
          title="Explanation"
          headingFontSize={headingFontSize}
          open={sections.explanation ?? true}
          onOpenChange={(open) => changeSection('explanation', open)}
        >
          <Box
            position="relative"
            {...annotationAnchor}
            data-reading-hadith-section="explanation"
          >
            <Text
              data-reading-text=""
              cursor={annotationCursor}
              whiteSpace="pre-wrap"
              lang={displayedLanguage}
              dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
            >
              {current.explanation}
            </Text>
          </Box>
        </HadithPageSection>
      )}
      {Boolean(current.lessons?.length) && (
        <HadithPageSection
          title="Benefits"
          headingFontSize={headingFontSize}
          open={sections.benefits ?? false}
          onOpenChange={(open) => changeSection('benefits', open)}
        >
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
            dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
          >
            {current.lessons.map((lesson, i) => (
              <li key={i} data-reading-text="">
                {lesson}
              </li>
            ))}
          </Stack>
        </HadithPageSection>
      )}
      {entry.reference && (
        <HadithPageSection
          title={displayedLanguage === 'ar' ? 'المراجع' : 'Source references'}
          language={displayedLanguage}
          headingFontSize={headingFontSize}
          open={sections.references ?? false}
          onOpenChange={(open) => changeSection('references', open)}
        >
          {englishReferences.length > 0 && (
            <Stack as="ul" gap="1" ps="6" listStyleType="disc" lang="en">
              {englishReferences.map((reference, index) => (
                <li key={index}>{reference}</li>
              ))}
            </Stack>
          )}
          <Box
            position="relative"
            {...annotationAnchor}
            data-reading-hadith-section="references"
          >
            {englishReferences.length === 0 && displayedLanguage === 'en' && (
              <Text color={text.secondary}>References available in Arabic</Text>
            )}
            {englishReferences.length > 0 ? (
              <chakra.details
                mt="3"
                open={jumpSection === 'references' || undefined}
              >
                <chakra.summary cursor="pointer">
                  Original Arabic references
                </chakra.summary>
                {renderArabicReference(entry.reference)}
              </chakra.details>
            ) : (
              renderArabicReference(entry.reference)
            )}
          </Box>
        </HadithPageSection>
      )}
    </Stack>
  );
}

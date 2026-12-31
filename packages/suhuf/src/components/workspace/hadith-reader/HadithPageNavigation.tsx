import { Box, Button, Flex, Stack, Text } from '@chakra-ui/react';
import { type HadithEntry, type HadithLanguage } from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { LuArrowLeft, LuArrowRight } from 'react-icons/lu';
import { tafsirReadingAppearance } from '../tafsirReadingAppearance';
import { hadithEnglishText } from './hadithPageText';
import type { useHadithNavigation } from './hooks/useHadithNavigation';

function HadithTurnButton({
  direction,
  destination,
  language,
  disabled,
  loading,
  retry,
  onClick,
}: {
  direction: 'previous' | 'next';
  destination?: HadithEntry;
  language: HadithLanguage;
  disabled?: boolean;
  loading?: boolean;
  retry?: boolean;
  onClick: () => void;
}) {
  const { text } = useSemanticColors();
  const previous = direction === 'previous';
  const arabic = language === 'ar';
  const labels = arabic
    ? {
        previous: 'الحديث السابق',
        next: 'الحديث التالي',
        retry: 'إعادة محاولة تحميل الحديث التالي',
      }
    : {
        previous: 'Previous hadith',
        next: 'Next hadith',
        retry: 'Retry next hadith',
      };
  const label = labels[retry ? 'retry' : direction];
  const title = arabic
    ? destination?.ar.title
    : hadithEnglishText(destination?.en?.title);
  return (
    <Button
      aria-label={label}
      lang={language}
      variant="ghost"
      size="sm"
      fontSize="inherit"
      disabled={disabled}
      loading={loading}
      onClick={onClick}
      flex="1"
      minW={0}
      h="full"
      px="2"
      py="2"
      flexDirection={previous ? 'row' : 'row-reverse'}
      justifyContent="flex-start"
      borderRadius="md"
    >
      <Box as="span" flexShrink={0} aria-hidden="true">
        {previous ? <LuArrowLeft /> : <LuArrowRight />}
      </Box>
      <Stack as="span" gap="0" minW={0} align={previous ? 'start' : 'end'}>
        <Text as="span" fontWeight="semibold">
          {label}
        </Text>
        {title && (
          <Text
            as="span"
            truncate
            maxW="full"
            fontWeight="normal"
            color={text.secondary}
            dir={arabic ? 'rtl' : 'ltr'}
          >
            {title}
          </Text>
        )}
      </Stack>
    </Button>
  );
}

export function HadithPageNavigation({
  navigation,
  language,
  pageScale,
}: {
  navigation: ReturnType<typeof useHadithNavigation>;
  language: HadithLanguage;
  pageScale: number;
}) {
  const { border } = useSemanticColors();
  const { index, previous, next, canFindCurrent, turning, turn, passages } =
    navigation;
  return (
    <Flex
      as="nav"
      aria-label="Hadith navigation"
      flexShrink={0}
      minW={0}
      w="full"
      h="14"
      gap="2"
      px={{ base: '3', md: '5' }}
      py="1"
      borderTopWidth="1px"
      borderColor={border.default}
      fontFamily={tafsirReadingAppearance.fontFamily}
      fontSize={`${pageScale * 0.75}rem`}
    >
      <HadithTurnButton
        direction="previous"
        destination={previous}
        language={language}
        disabled={
          Boolean(turning && turning !== 'previous') ||
          (!previous && !canFindCurrent)
        }
        loading={turning === 'previous'}
        onClick={() => void turn('previous')}
      />
      <HadithTurnButton
        direction="next"
        destination={next}
        language={language}
        disabled={
          Boolean(turning && turning !== 'next') ||
          (!canFindCurrent && (index < 0 || (!next && !passages.hasNextPage)))
        }
        retry={!next && passages.isFetchNextPageError}
        loading={turning === 'next'}
        onClick={() => void turn('next')}
      />
    </Flex>
  );
}

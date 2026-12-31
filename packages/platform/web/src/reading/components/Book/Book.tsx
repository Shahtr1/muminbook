import { Tooltip } from '../../../ui/tooltip';
import type { ListRootProps } from '@chakra-ui/react';
import { useColorMode } from '../../../ui/theme/appearance/hooks/useColorMode';
import type { CSSProperties, ReactNode } from 'react';
import React, { useMemo } from 'react';
import { Box, Flex, List, Text } from '@chakra-ui/react';
import { ProgressiveImage } from '../../../ui/ProgressiveImage';
import { tafsirParagraphs } from '../content/TafsirContent';
import { IBN_KATHIR_SOURCE } from '@muminbook/core';
import { bookPagePreview } from './bookPagePreview';
import './Book.css';
import { useColorShades } from '../../../ui/theme/useColorShades';
import { useSemanticColors } from '../../../ui/theme/hooks/useSemanticColors';

const Book = ({
  coverColor,
  ribbon,
  title,
  uuid,
  subtitle,
  captionTitle,
  author,
  description,
  imageSrc,
  pageText = '',
  pagesCount = 5,
  width = '100%',
  onOpen,
  actions,
  ...rest
}: ListRootProps & {
  coverColor?: string;
  ribbon?: string | false;
  title?: string;
  uuid: string;
  subtitle?: string;
  captionTitle?: string;
  author?: string;
  description?: string;
  imageSrc?: string;
  pageText?: string;
  pagesCount?: number;
  width?: string;
  onOpen?: () => void;
  actions?: { content: ReactNode; width: number };
}) => {
  const { colorMode } = useColorMode();
  const isDark = colorMode === 'dark';
  const shades = useColorShades(coverColor, isDark);
  const { brand, text } = useSemanticColors();

  const filledText = useMemo(() => {
    if (!pageText) return '';
    const text =
      uuid === IBN_KATHIR_SOURCE
        ? tafsirParagraphs(pageText).join(' ')
        : pageText;
    return bookPagePreview(text, uuid === 'indopak');
  }, [pageText, uuid]);

  const pages = useMemo(
    () => Array.from({ length: pagesCount }, () => filledText),
    [filledText, pagesCount]
  );

  return (
    <List.Root width={width} minW={0} {...rest} className="book-wrapper">
      <Flex direction="row" align="start" gap={{ base: 5, md: 8 }} minW={0}>
        {/* 3D Book ONLY */}
        <Box
          className="book-frame"
          flexShrink={0}
          onClick={onOpen}
          cursor={onOpen ? 'pointer' : undefined}
        >
          <Box
            className={`book ${isDark ? 'dark' : ''} ${uuid}`}
            style={
              {
                '--cover-light': shades?.light,
                '--cover-base': shades?.base,
                '--cover-dark': shades?.dark,
              } as CSSProperties
            }
          >
            <ul className="hardcover_front">
              <Box as="li">
                {imageSrc ? (
                  <ProgressiveImage
                    fit="cover"
                    src={imageSrc}
                    alt={captionTitle ?? ''}
                    bg="var(--cover-base, var(--chakra-colors-brand-700))"
                    width="100%"
                    height="100%"
                  />
                ) : (
                  <Box as="div" className="coverDesign">
                    {ribbon && (
                      <Box as="span" className="ribbon">
                        {ribbon}
                      </Box>
                    )}
                    <Box as="h1">{title ?? captionTitle}</Box>
                    <Box as="p">{subtitle ?? author}</Box>
                  </Box>
                )}
              </Box>
              <Box as="li" />
            </ul>

            <ul className="page">
              {pages.map((text, pageIndex) => (
                <Box as="li" key={pageIndex}>
                  <div className="page-content">
                    <p>{text}</p>
                  </div>
                </Box>
              ))}
            </ul>

            <ul className="hardcover_back">
              <Box as="li" />
              <Box as="li" />
            </ul>

            <ul className="book_spine">
              <Box as="li" />
              <Box as="li" />
            </ul>
          </Box>
        </Box>

        <Box
          className="book-caption"
          position="relative"
          textAlign="start"
          pt={1}
          flex={1}
          minW={0}
          h={{ base: '143px', sm: '187px', lg: '220px' }}
          display="flex"
          flexDir="column"
        >
          <Tooltip content={captionTitle}>
            <Text
              asChild={Boolean(onOpen)}
              fontFamily={{ base: 'serif', md: 'QuattrocentoRegular' }}
              fontSize={{
                base: 'clamp(1rem, 3vw, 1.4rem)',
                md: 'clamp(1.4rem, 1.8vw, 2rem)',
              }}
              whiteSpace="nowrap"
              overflow="hidden"
              textOverflow="ellipsis"
              flexShrink={0}
              minH={actions ? '32px' : undefined}
              alignContent={actions ? 'center' : undefined}
              me={actions ? `${actions.width + 6}px` : undefined}
              color={brand.dark}
            >
              {onOpen ? (
                <button
                  type="button"
                  onClick={onOpen}
                  aria-label={`Open ${captionTitle ?? title}`}
                  data-overlay-trigger=""
                  style={{ textAlign: 'start', cursor: 'pointer' }}
                >
                  {captionTitle}
                </button>
              ) : (
                captionTitle
              )}
            </Text>
          </Tooltip>
          {actions && (
            <Flex
              position="absolute"
              top={1}
              insetInlineEnd={0}
              w={`${actions.width}px`}
            >
              {actions.content}
            </Flex>
          )}

          <Box
            width="100%"
            height="1px"
            flexShrink={0}
            bgGradient="to-l"
            gradientFrom={isDark ? 'bg.dark' : 'bg.light'}
            gradientTo={brand.dark}
            mt={2}
            mb={3}
          />

          <Tooltip content={author}>
            <Text
              color={text.disabled}
              fontSize={{ base: 'xs', md: 'sm' }}
              mb={2}
              flexShrink={0}
              whiteSpace="nowrap"
              overflow="hidden"
              textOverflow="ellipsis"
            >
              {author}
            </Text>
          </Tooltip>

          <Box
            minH={0}
            flex={1}
            role="region"
            aria-label={`${captionTitle ?? title ?? 'Book'} description`}
            tabIndex={0}
            overflowY="auto"
            css={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              '&::-webkit-scrollbar': {
                display: 'none',
              },
            }}
          >
            <Text fontSize={{ base: 'xs', md: 'sm' }} lineHeight="1.7">
              {description}
            </Text>
          </Box>
        </Box>
      </Flex>
    </List.Root>
  );
};

export default Book;

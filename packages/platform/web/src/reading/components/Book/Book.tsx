import type { ListRootProps } from '@chakra-ui/react';
import { useColorMode } from '../../../ui/theme/ColorMode';
import type { CSSProperties } from 'react';
import React, { useMemo } from 'react';
import { Box, Flex, List, Text } from '@chakra-ui/react';
import { ProgressiveImage } from '../../../ui/ProgressiveImage';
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
  width = '500px',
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
}) => {
  const { colorMode } = useColorMode();
  const isDark = colorMode === 'dark';
  const shades = useColorShades(coverColor, isDark);
  const { brand, text } = useSemanticColors();

  const filledText = useMemo(() => {
    if (!pageText) return '';
    return Array(20).fill(pageText).join(' ');
  }, [pageText]);

  const pages = useMemo(
    () => Array.from({ length: pagesCount }, () => filledText),
    [filledText, pagesCount]
  );

  return (
    <List.Root
      width={{ base: '100%', md: 'auto' }}
      minW={{ base: 0, md: width }}
      {...rest}
      className="book-wrapper"
    >
      <Flex direction={{ base: 'column', md: 'row' }} align="center">
        {/* 3D Book ONLY */}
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
                  fit="fill"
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
                  <Box as="h1">{title}</Box>
                  <Box as="p">{subtitle}</Box>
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

        <Box
          className="book-caption"
          textAlign={{ base: 'center', md: 'unset' }}
          mt={{ base: 4, md: 0 }}
          ml={{ base: 0, md: 8 }}
          width={{ base: '100%', md: '310px' }}
        >
          <Text
            fontFamily={{ base: 'serif', md: 'QuattrocentoRegular' }}
            fontSize={{ base: 'clamp(1.375rem, 6vw, 1.75rem)', md: '35px' }}
            color={brand.dark}
          >
            {captionTitle}
          </Text>

          <Box
            display={{ base: 'none', md: 'block' }}
            width="100%"
            height="2px"
            bgGradient="to-l"
            gradientFrom={isDark ? 'bg.dark' : 'bg.light'}
            gradientTo={brand.dark}
            mb={2}
          />

          <Text color={text.disabled} fontSize="sm" mb={1}>
            {author}
          </Text>

          <Box
            display={{ base: 'none', md: 'block' }}
            maxH="120px"
            overflowY="auto"
            css={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              '&::-webkit-scrollbar': {
                display: 'none',
              },
            }}
          >
            <Text>{description}</Text>
          </Box>
        </Box>
      </Flex>
    </List.Root>
  );
};

export default Book;

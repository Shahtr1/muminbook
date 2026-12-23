import {
  Box,
  chakra,
  Flex,
  Icon,
  Stack,
  Text,
  useToken,
} from '@chakra-ui/react';
import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { AppsDashboardConfig } from '@muminbook/core';
import { LuArrowUpRight, LuCheck } from 'react-icons/lu';
import type { AppCatalogEntry } from './appsCatalog';

export function AppTile({
  app,
  view,
  onOpen,
}: {
  app: AppCatalogEntry;
  view: AppsDashboardConfig['view'];
  onOpen: () => void;
}) {
  const { colorMode } = useColorMode();
  const { surface, text, border } = useSemanticColors();
  const [accent] = useToken('colors', app.accent[colorMode]);
  const frame = app.frame[colorMode];
  const compact = view === 'compact';
  const list = view === 'list';
  const gradient = `radial-gradient(ellipse at 85% 5%, color-mix(in srgb, ${accent} 32%, transparent), transparent 70%), linear-gradient(135deg, color-mix(in srgb, ${accent} 17%, ${frame}), ${frame} 60%, color-mix(in srgb, ${accent} 24%, ${frame}))`;
  return (
    <chakra.button
      type="button"
      aria-label={`Open ${app.name}`}
      onClick={onOpen}
      textAlign="start"
      display="flex"
      flexDirection={list ? { base: 'column', md: 'row' } : 'column'}
      minW={0}
      w="full"
      h="full"
      border="1px solid"
      borderColor={border.subtle}
      borderRadius="2xl"
      overflow="hidden"
      bg={surface.content}
      cursor="pointer"
      boxShadow="sm"
      _hover={{
        borderColor: accent,
        boxShadow: 'lg',
        _motionSafe: { transform: 'translateY(-3px)' },
      }}
      _focusVisible={{ outline: `2px solid ${accent}`, outlineOffset: '3px' }}
      _motionSafe={{
        transition:
          'transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease',
      }}
    >
      <Flex
        as="span"
        flexShrink={0}
        w={list ? { base: 'full', md: '36%' } : 'full'}
        minH={
          compact
            ? '108px'
            : list
              ? { base: '130px', md: '200px' }
              : { base: '152px', md: '210px' }
        }
        bgImage={gradient}
        align="center"
        justify="center"
        position="relative"
        overflow="hidden"
      >
        <Box
          as="span"
          position="absolute"
          inset="0"
          pointerEvents="none"
          bgImage={`radial-gradient(circle at 50% 65%, color-mix(in srgb, ${accent} 16%, transparent), transparent 56%)`}
        />
        <Box
          as="span"
          position="relative"
          display="grid"
          placeItems="center"
          w="full"
          px={4}
        >
          <app.icon
            dimensions={
              compact ? '72px' : app.id === 'sada' ? '164px' : '104px'
            }
          />
        </Box>
      </Flex>
      <Stack
        as="span"
        flex="1"
        gap={compact ? 2 : 4}
        p={compact ? 3 : { base: 5, md: 7 }}
        minW={0}
      >
        <Flex as="span" align="center" justify="space-between" gap={3}>
          <Stack as="span" gap={0} minW={0}>
            <Text
              as="span"
              fontWeight="bold"
              fontSize={compact ? 'lg' : '2xl'}
              color={text.primary}
            >
              {app.name}
            </Text>
            <Text
              as="span"
              fontSize={compact ? 'xs' : 'sm'}
              color={accent}
              fontWeight="medium"
            >
              {app.category}
            </Text>
          </Stack>
          <Flex
            as="span"
            align="center"
            justify="center"
            boxSize={compact ? '8' : '10'}
            borderRadius="full"
            bg={`color-mix(in srgb, ${accent} 12%, transparent)`}
            flexShrink={0}
            color={accent}
          >
            <Icon as={LuArrowUpRight} boxSize={compact ? 4 : 5} />
          </Flex>
        </Flex>
        {!compact && (
          <>
            <Text
              as="span"
              color={text.primary}
              opacity={0.8}
              fontSize="sm"
              lineHeight="1.65"
            >
              {app.description}
            </Text>
            <Stack
              as="span"
              gap={2}
              mt={view === 'large' ? 'auto' : undefined}
              pt={2}
              borderTop="1px solid"
              borderColor={border.subtle}
            >
              {app.features.map((feature) => (
                <Flex as="span" key={feature} gap={2} align="center">
                  <Icon
                    as={LuCheck}
                    color={accent}
                    boxSize={4}
                    flexShrink={0}
                  />
                  <Text as="span" fontSize="sm" color={text.primary}>
                    {feature}
                  </Text>
                </Flex>
              ))}
            </Stack>
          </>
        )}
      </Stack>
    </chakra.button>
  );
}

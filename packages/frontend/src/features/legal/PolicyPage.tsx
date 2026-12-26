import {
  Box,
  Flex,
  Heading,
  Link as ChakraLink,
  Stack,
  Text,
} from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { DarkModeToggle } from '@/app/platform/DarkModeToggle';
import { MuminbookWordmark } from '@/app/icons/MuminbookWordmark';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

const policies = [
  { label: 'Terms & Acceptable Use', path: '/terms' },
  { label: 'Privacy Policy', path: '/privacy-policy' },
  { label: 'Cookies & Browser Storage', path: '/cookies' },
];

export function PolicyPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { surface, border, text } = useSemanticColors();
  return (
    <Stack
      as="main"
      aria-label={title}
      maxW="56rem"
      mx="auto"
      gap={5}
      px={{ base: 4, md: 6 }}
      py={{ base: 6, md: 10 }}
    >
      <Flex as="header" align="center" justify="space-between" gap={3}>
        <ChakraLink asChild textDecoration="none">
          <Link to="/">
            <MuminbookWordmark />
          </Link>
        </ChakraLink>
        <DarkModeToggle />
      </Flex>
      <Stack
        gap={5}
        p={{ base: 4, md: 8 }}
        bg={surface.elevated}
        borderWidth="1px"
        borderColor={border.subtle}
        borderRadius="xl"
      >
        <Heading as="h1" size="2xl">
          {title}
        </Heading>
        {children}
      </Stack>
      <Flex
        as="nav"
        aria-label="Policies"
        gap={3}
        wrap="wrap"
        color={text.secondary}
      >
        {policies.map(({ label, path }) =>
          label === title ? (
            <Text key={path} aria-current="page" fontWeight="semibold">
              {label}
            </Text>
          ) : (
            <ChakraLink asChild key={path}>
              <Link to={path}>{label}</Link>
            </ChakraLink>
          )
        )}
      </Flex>
    </Stack>
  );
}

export function PolicySection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Box as="section">
      <Heading as="h2" size="md" mb={2}>
        {title}
      </Heading>
      <Stack gap={2} lineHeight="tall">
        {children}
      </Stack>
    </Box>
  );
}

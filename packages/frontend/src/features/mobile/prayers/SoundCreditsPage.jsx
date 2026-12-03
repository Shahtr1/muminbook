import { Button, Heading, HStack, Link, Stack, Text } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import credits from './soundCredits.json';

export function SoundCreditsPage() {
  return (
    <Stack as="main" maxW="520px" mx="auto" px={4} py={4} spacing={4}>
      <Button
        as={RouterLink}
        to="/prayers"
        leftIcon={<FiArrowLeft />}
        variant="ghost"
        alignSelf="start"
        minH="44px"
      >
        Prayers
      </Button>
      <Heading as="h1" size="lg">
        Sound credits
      </Heading>
      <Stack as="ul" listStyleType="none" spacing={0}>
        {credits.map(
          ({ label, author, source, license, licenseUrl, changes }) => (
            <Stack
              key={label}
              as="li"
              spacing={1}
              py={3}
              borderBottomWidth="1px"
            >
              <Heading as="h2" size="sm">
                {label}
              </Heading>
              <Text fontSize="sm">{author}</Text>
              {changes && <Text fontSize="sm">{changes}</Text>}
              <HStack spacing={4} fontSize="sm">
                <Link href={source} isExternal textDecoration="underline">
                  Source
                </Link>
                <Link href={licenseUrl} isExternal textDecoration="underline">
                  {license}
                </Link>
              </HStack>
            </Stack>
          )
        )}
      </Stack>
    </Stack>
  );
}

import { Box, Button, Stack, Text } from '@chakra-ui/react';
import { createNameSearch } from '@muminbook/core';
import { useState } from 'react';
import type { FamilyTreeMember } from './types';
import { FamilyTreeArabicName } from './FamilyTreeArabicName';
import { FamilyTreeSearchField } from './FamilyTreeSearchField';
import { useFamilyTreeReferenceColors } from './FamilyTreeReferenceDialog';

export function FamilyTreeSearch({
  members,
  onSelect,
}: {
  members: readonly FamilyTreeMember[];
  onSelect: (member: FamilyTreeMember) => void;
}) {
  const [query, setQuery] = useState('');
  const { accentBorder, surface } = useFamilyTreeReferenceColors();
  const term = query.trim();
  const matches = term
    ? createNameSearch(term).filter(members, (member) => [
        member.islamicName,
        member.biblicalName,
        member.arabicName,
        member.label,
        member.uuid,
      ])
    : [];

  function select(member: FamilyTreeMember) {
    onSelect(member);
    setQuery('');
  }

  return (
    <Box
      css={{
        '& [id="dropdown"]': {
          position: 'absolute',
          top: '100%',
          insetInline: 0,
          borderColor: accentBorder,
          borderRadius: 'lg',
          overflow: 'hidden',
        },
        '& [id="dropdown"]:empty': { display: 'none' },
      }}
    >
      <FamilyTreeSearchField
        variant="dropdown"
        placeholder="Search Family Tree"
        inputAriaLabel="Search Family Tree"
        closeOnMobile
        value={query}
        onChange={(value) => setQuery(value.slice(0, 255))}
        onSubmit={(_, event) => {
          if (!matches[0]) return;
          select(matches[0]);
          if (window.matchMedia('(pointer: coarse)').matches)
            event.currentTarget.blur();
        }}
        dropdownContent={
          term ? (
            <Stack
              as="section"
              aria-label="Family Tree search results"
              gap="1"
              bg={surface.content}
              maxH="min(45dvh, 20rem)"
              overflowY="auto"
              p="1"
            >
              {matches.map((member) => {
                const name =
                  member.islamicName || member.label || member.biblicalName;
                return (
                  <Button
                    key={member._id}
                    variant="ghost"
                    size="sm"
                    justifyContent="space-between"
                    textAlign="start"
                    whiteSpace="normal"
                    height="auto"
                    py="2"
                    onClick={() => select(member)}
                  >
                    {(name || !member.arabicName) && (
                      <Text as="span">{name || member.uuid}</Text>
                    )}
                    {member.arabicName && (
                      <FamilyTreeArabicName>
                        {member.arabicName}
                      </FamilyTreeArabicName>
                    )}
                  </Button>
                );
              })}
              {!matches.length && (
                <Text role="status" fontSize="sm" p="2">
                  No results.
                </Text>
              )}
            </Stack>
          ) : (
            false
          )
        }
      />
    </Box>
  );
}

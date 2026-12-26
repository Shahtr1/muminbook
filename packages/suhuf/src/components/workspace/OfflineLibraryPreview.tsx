import { Flex, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { OfflineLibrary } from './OfflineLibrary';

const books = [
  { value: 'indopak', label: 'Arabic Quran' },
  { value: 'sahih', label: 'Saheeh International' },
  { value: 'ibn-kathir', label: 'Ibn Kathir — Abridged' },
];

export function OfflineLibraryPreview() {
  const [tabs, setTabs] = useState(books.slice(0, 2));
  const [selected, setSelected] = useState(books[0].value);
  return (
    <Flex minH="160px" w="full" maxW="500px">
      <OfflineLibrary
        books={books}
        tabs={tabs}
        selected={selected}
        onOpen={(source) => {
          const book = books.find(({ value }) => value === source);
          if (book && !tabs.includes(book)) setTabs([...tabs, book]);
          setSelected(source);
        }}
        onClose={
          selected === 'ibn-kathir'
            ? () => {
                const remaining = tabs.filter(
                  ({ value }) => value !== selected
                );
                setTabs(remaining);
                setSelected(remaining[0]?.value ?? '');
              }
            : undefined
        }
        empty={<Text p={4}>Open a saved book to start reading.</Text>}
      >
        <Text p={4}>
          {books.find(({ value }) => value === selected)?.label}
        </Text>
      </OfflineLibrary>
    </Flex>
  );
}

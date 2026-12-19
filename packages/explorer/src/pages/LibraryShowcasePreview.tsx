import { Box } from '@chakra-ui/react';
import { BookPreview } from './BookPreview';
import { LibraryScrollCue } from './LibraryScrollCue';

export function LibraryShowcasePreview() {
  return (
    <Box h="24rem" overflowY="auto" position="relative" px="6">
      <Box pt="4" pb="12">
        {[1, 2, 3].map((id) => (
          <Box key={id} mb="8">
            <BookPreview />
          </Box>
        ))}
      </Box>
      <LibraryScrollCue itemCount={3} />
    </Box>
  );
}

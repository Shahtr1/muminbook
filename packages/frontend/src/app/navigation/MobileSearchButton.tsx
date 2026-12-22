import { chakra, type HTMLChakraProps } from '@chakra-ui/react';
import { LuSearch } from 'react-icons/lu';

export function MobileSearchButton({
  iconSize = '20px',
  ...props
}: HTMLChakraProps<'button'> & { iconSize?: string }) {
  return (
    <chakra.button
      type="button"
      aria-label="Open search"
      cursor="pointer"
      display={{ base: 'grid', md: 'none' }}
      placeItems="center"
      {...props}
    >
      <LuSearch size={iconSize} strokeWidth={1.75} aria-hidden="true" />
    </chakra.button>
  );
}

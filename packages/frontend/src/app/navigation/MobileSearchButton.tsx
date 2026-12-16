import { chakra, type HTMLChakraProps } from '@chakra-ui/react';
import { Search2Icon } from '@muminbook/web/ui/icons/chakraIcons';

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
      <Search2Icon boxSize={iconSize} aria-hidden="true" />
    </chakra.button>
  );
}

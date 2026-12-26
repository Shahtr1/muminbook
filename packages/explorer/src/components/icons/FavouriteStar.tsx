import { Icon, type IconProps } from '@chakra-ui/react';
import { LuStar } from 'react-icons/lu';

export function FavouriteStar({
  filled,
  ...props
}: IconProps & { filled: boolean }) {
  return (
    <Icon
      asChild
      color="brand.500"
      fill={filled ? 'currentColor' : 'none'}
      {...props}
    >
      <LuStar />
    </Icon>
  );
}

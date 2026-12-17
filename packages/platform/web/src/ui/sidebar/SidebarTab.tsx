import { Flex, type FlexProps } from '@chakra-ui/react';
import { useSemanticColors } from '../theme/hooks/useSemanticColors';

export function SidebarTab({
  active,
  horizontal = true,
  ...props
}: FlexProps & { active: boolean; horizontal?: boolean }) {
  const { text } = useSemanticColors();
  return (
    <Flex
      align="center"
      cursor="pointer"
      {...(horizontal && {
        p: '10px',
        borderBottomWidth: '2px',
        borderBottomStyle: 'solid',
        borderBottomColor: active ? 'brand.500' : 'transparent',
        color: active ? 'brand.500' : text.primary,
        fontSize: 'text12',
        fontWeight: '500',
        whiteSpace: 'nowrap',
      })}
      {...props}
    />
  );
}

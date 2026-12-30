import { Text, type TextProps } from '@chakra-ui/react';

export const familyTreeArabicTypography = {
  fontFamily: 'ArabicFont, serif',
  lineHeight: 'normal',
};

export function FamilyTreeArabicName({
  children,
  color,
}: {
  children: string;
  color?: TextProps['color'];
}) {
  return (
    <Text
      as="span"
      lang="ar"
      dir="rtl"
      {...familyTreeArabicTypography}
      fontSize="1.75em"
      fontWeight="normal"
      color={color}
    >
      {children}
    </Text>
  );
}

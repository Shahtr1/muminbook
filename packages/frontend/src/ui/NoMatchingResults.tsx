import { Alert, Flex, Text, type FlexProps } from '@chakra-ui/react';

export const NoMatchingResults = ({
  title = 'No matching results',
  description,
  height = '100%',
  width = '100%',
  transparent = true,
  fontSize = 'lg',
  ...rest
}: FlexProps & {
  title?: string;
  description?: string;
  transparent?: boolean;
  fontSize?: string;
}) => {
  return (
    <Flex
      width={width}
      height={height}
      justify="center"
      align="center"
      {...rest}
    >
      <Alert.Root
        status="info"
        w="fit-content"
        flexDirection="column"
        alignItems="center"
        textAlign="center"
        p={6}
        bg={transparent ? 'transparent' : undefined}
      >
        <Alert.Title>
          <Text fontSize={fontSize}>{title}</Text>
        </Alert.Title>
        {description && (
          <Alert.Description>
            <Text>{description}</Text>
          </Alert.Description>
        )}
      </Alert.Root>
    </Flex>
  );
};

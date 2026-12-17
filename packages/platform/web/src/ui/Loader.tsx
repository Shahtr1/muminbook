import { Box, Flex, Spinner } from '@chakra-ui/react';
import { useContext } from 'react';
import {
  DefaultLoadingIconContext,
  WindowAppearanceContext,
} from './theme/WindowAppearanceContext';
export const Loader = ({ height = '100%', width = '100%', ...rest }) => {
  const appearance = useContext(WindowAppearanceContext);
  const defaultIcon = useContext(DefaultLoadingIconContext);
  const LoadingIcon = appearance?.loadingIcon ?? defaultIcon;
  return (
    <Flex
      w={width}
      h={height}
      justify="center"
      align="center"
      position="relative"
      {...rest}
    >
      <Spinner
        data-loading-ring=""
        size="xl"
        w="50px"
        h="50px"
        borderWidth="1px"
        animationDuration="0.6s"
        color={appearance?.loadingIndicatorColor ?? 'brand.500'}
      />

      <Box
        position="absolute"
        top="50%"
        left="50%"
        transform="translate(-50%, -50%)"
      >
        {LoadingIcon && <LoadingIcon dimensions="30px" />}
      </Box>
    </Flex>
  );
};
